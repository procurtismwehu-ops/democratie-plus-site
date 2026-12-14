// =====================================================================
// rdv.js : parcours « Prendre rendez-vous »
// Une question par écran, gros boutons, barre de progression, retour.
// Les textes viennent de la page (traductions) ; les envois passent
// uniquement par api.js.
// =====================================================================
import { D, remplir, esc, ico, dateLongue, heure, partiesJour, jourBruxelles, preparerEcoute, stopEcoute, lienPage } from "./outils.js";
import { creneauxDisponibles, reserverRdv, estUrgent } from "./api.js";

const T = D.t.rdv, C = D.t.commun;
const racine = document.getElementById("rdv");
const $ = (s, el = racine) => el.querySelector(s);
const $$ = (s, el = racine) => [...el.querySelectorAll(s)];

// Ordre des écrans. « langue » n'est proposé que si aucune langue n'a encore été choisie.
let langueDejaChoisie = false;
try { langueDejaChoisie = !!localStorage.getItem("dp_langue"); } catch {}
const ORDRE = [...(langueDejaChoisie ? [] : ["langue"]), "demarche", "lettre", "en_cours", "contact", "creneau", "confirmer", "fin"];
const COMPTEES = ["demarche", "lettre", "en_cours", "contact", "creneau", "confirmer"];

// Réponses de la personne (gardées en mémoire dans la page seulement)
const R = { langue: D.langue };
let ecranActuel = null;
let termine = false;

// ---------------------------------------------------------------------
// Navigation entre écrans
// ---------------------------------------------------------------------
function montrer(nom, { historique = true } = {}) {
  stopEcoute();
  $$("[data-ecran]").forEach((e) => (e.hidden = e.dataset.ecran !== nom));
  ecranActuel = nom;
  const i = COMPTEES.indexOf(nom);
  const barre = $(".barre");
  const pct = nom === "fin" ? 100 : i < 0 ? 0 : Math.round((i / COMPTEES.length) * 100);
  barre.firstElementChild.style.width = pct + "%";
  barre.setAttribute("aria-valuenow", pct);
  $("[data-etape-num]").textContent = i >= 0 ? remplir(T.etape, { n: i + 1, total: COMPTEES.length }) : "";
  $("[data-retour]").hidden = ORDRE.indexOf(nom) <= 0 || nom === "fin";
  if (historique) history.pushState({ ecran: nom }, "");
  const ecran = $(`[data-ecran="${nom}"]`);
  ecran.focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
  if (nom === "creneau") chargerCreneaux();
  if (nom === "confirmer") remplirRecap();
}
const suivant = () => montrer(ORDRE[ORDRE.indexOf(ecranActuel) + 1]);
const precedent = () => history.back();

window.addEventListener("popstate", (e) => {
  if (termine) { history.pushState({ ecran: "fin" }, ""); return; } // pas de retour après la réservation
  const nom = e.state?.ecran || ORDRE[0];
  montrer(nom, { historique: false });
});
$("[data-retour]").addEventListener("click", precedent);

// ---------------------------------------------------------------------
// Boutons de choix (une réponse par question)
// ---------------------------------------------------------------------
racine.addEventListener("click", (e) => {
  const b = e.target.closest(".option[data-champ]");
  if (!b) return;
  const champ = b.dataset.champ, valeur = b.dataset.valeur;
  R[champ] = valeur;
  $$(`.option[data-champ="${champ}"]`).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));

  if (champ === "demarche" || champ === "demarche_en_cours") return setTimeout(suivant, 180);
  if (champ === "courrier_delai") {
    const sous = $('[data-sous="quand"]');
    if (valeur === "oui") { sous.hidden = false; majUrgence(); sous.scrollIntoView({ behavior: "smooth", block: "start" }); }
    else { sous.hidden = true; delete R.courrier_anciennete; delete R.courrier_recu_le; setTimeout(suivant, 180); }
  }
  if (champ === "courrier_anciennete") majUrgence();
});
$("[data-champ-date]").addEventListener("change", (e) => {
  const v = e.target.value;
  const aujourdhui = jourBruxelles(new Date().toISOString());
  R.courrier_recu_le = v && v <= aujourdhui ? v : undefined;
  if (R.courrier_recu_le) { // on en déduit aussi l'ancienneté
    const j = (Date.now() - new Date(v + "T12:00:00").getTime()) / 864e5;
    R.courrier_anciennete = j < 7 ? "moins_1_semaine" : j < 14 ? "1_2_semaines" : j < 28 ? "2_4_semaines" : "plus_1_mois";
    $$('.option[data-champ="courrier_anciennete"]').forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.valeur === R.courrier_anciennete)));
  }
  majUrgence();
});
function majUrgence() { $("[data-urgent]").hidden = !estUrgent(R); }
$('[data-ecran="lettre"] [data-suivant]').addEventListener("click", () => {
  if (!R.courrier_anciennete && !R.courrier_recu_le) R.courrier_anciennete = "ne_sait_pas";
  suivant();
});

// ---------------------------------------------------------------------
// Coordonnées
// ---------------------------------------------------------------------
const form = $("[data-form-contact]");
function erreurChamp(id, message) {
  const champ = $("#" + id);
  $("#err-" + id).innerHTML = message ? ico("alerte") + esc(message) : "";
  champ.setAttribute("aria-invalid", message ? "true" : "false");
  return !message;
}
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const prenom = form.prenom.value.trim();
  const tel = form.tel.value.trim();
  const chiffres = tel.replace(/[^\d]/g, "");
  const email = form.email.value.trim();
  const ok = [
    erreurChamp("prenom", prenom.length >= 1 ? "" : T.erreur_prenom),
    erreurChamp("tel", chiffres.length >= 8 && chiffres.length <= 15 && /^[+\d][\d\s./-]*$/.test(tel) ? "" : T.erreur_tel),
    erreurChamp("email", !email || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "" : T.erreur_email),
  ];
  if (ok.includes(false)) { form.querySelector('[aria-invalid="true"]')?.focus(); return; }
  Object.assign(R, { prenom, telephone: tel, whatsapp: form.whatsapp.checked, email, langue: form.langue.value === "autre" ? D.langue : form.langue.value, langue_autre: form.langue.value === "autre" });
  suivant();
});

// ---------------------------------------------------------------------
// Créneaux
// ---------------------------------------------------------------------
let creneaux = null, jourChoisi = null;
const isoJour = (d) => d.toISOString().slice(0, 10);
async function chargerCreneaux(forcer = false) {
  const zoneJ = $("[data-jours]"), zoneH = $("[data-heures]");
  if (creneaux && !forcer) return dessinerJours();
  zoneJ.innerHTML = ""; zoneH.innerHTML = `<p class="chargement">${esc(T.charge)}</p>`;
  try {
    const du = new Date(), au = new Date(Date.now() + 30 * 864e5);
    creneaux = await creneauxDisponibles(isoJour(du), isoJour(au));
  } catch {
    zoneH.innerHTML = `<p class="erreur">${ico("alerte")}${esc(remplir(T.err_general, { tel: D.asbl.telephones[0].affiche }))}</p>`;
    return;
  }
  dessinerJours();
}
function dessinerJours() {
  const parJour = new Map();
  for (const c of creneaux) { const j = jourBruxelles(c); if (!parJour.has(j)) parJour.set(j, []); parJour.get(j).push(c); }
  const jours = [...parJour.keys()].sort().slice(0, D.rdv.jours_proposes);
  const zoneJ = $("[data-jours]");
  if (!jours.length) { zoneJ.innerHTML = ""; $("[data-heures]").innerHTML = `<p class="erreur">${esc(remplir(T.err_general, { tel: D.asbl.telephones[0].affiche }))}</p>`; return; }
  if (!jourChoisi || !parJour.has(jourChoisi)) jourChoisi = jours[0];
  zoneJ.innerHTML = jours.map((j) => {
    const p = partiesJour(parJour.get(j)[0]);
    return `<button type="button" class="jour" data-jour="${j}" aria-pressed="${j === jourChoisi}" aria-label="${esc(dateLongue(parJour.get(j)[0]))}"><span class="j-nom">${esc(p.nom)}</span><span class="j-num">${esc(p.num)}</span><span class="j-mois">${esc(p.mois)}</span></button>`;
  }).join("");
  dessinerHeures(parJour.get(jourChoisi));
  zoneJ.onclick = (e) => {
    const b = e.target.closest("[data-jour]"); if (!b) return;
    jourChoisi = b.dataset.jour;
    $$("[data-jour]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    dessinerHeures(parJour.get(jourChoisi));
  };
}
function dessinerHeures(liste) {
  const zoneH = $("[data-heures]");
  zoneH.innerHTML = liste.map((c) => `<button type="button" class="heure-btn" data-creneau="${c}" aria-pressed="${c === R.creneau}" dir="ltr"><span class="sr">${esc(dateLongue(c))}, </span>${esc(heure(c))}</button>`).join("");
  zoneH.onclick = (e) => {
    const b = e.target.closest("[data-creneau]"); if (!b) return;
    R.creneau = b.dataset.creneau;
    $("[data-erreur-creneau]").textContent = "";
    $$("[data-creneau]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    setTimeout(suivant, 220);
  };
}

// ---------------------------------------------------------------------
// Vérification et envoi
// ---------------------------------------------------------------------
function remplirRecap() {
  const urgent = estUrgent(R);
  $("[data-recap]").innerHTML = `
    <li>${ico(D.demarches[R.demarche] ? "fichier" : "fichier")}<span><small>${esc(T.recap_demarche)}</small>${esc(D.demarches[R.demarche])}</span></li>
    <li>${ico("calendrier")}<span><small>${esc(T.recap_quand)}</small>${esc(dateLongue(R.creneau))}, <span dir="ltr">${esc(heure(R.creneau))}</span></span></li>
    <li>${ico("telephone")}<span><small>${esc(T.recap_contact)}</small>${esc(R.prenom)} · <span dir="ltr">${esc(R.telephone)}</span>${R.email ? " · " + esc(R.email) : ""}</span></li>
    ${urgent ? `<li class="urgent">${ico("alerte")}<span>${esc(T.recap_urgent)}</span></li>` : ""}`;
}
const consent = $("[data-consent]");
consent.addEventListener("change", () => { if (consent.checked) $("#err-consent").textContent = ""; });
$("[data-confirmer]").addEventListener("click", async (e) => {
  const bouton = e.currentTarget;
  $("[data-erreur-envoi]").textContent = "";
  if (!consent.checked) { $("#err-consent").innerHTML = ico("alerte") + esc(T.erreur_consent); consent.focus(); return; }
  bouton.disabled = true; const texte = bouton.innerHTML; bouton.textContent = T.envoi;
  try {
    const rep = await reserverRdv({ ...R, consentement: true });
    termine = true;
    confirmation(rep);
  } catch (err) {
    const code = err.code;
    if (code === "CRENEAU_INDISPONIBLE") {
      creneaux = null; R.creneau = null;
      montrer("creneau");
      $("[data-erreur-creneau]").innerHTML = ico("alerte") + esc(T.err_creneau_pris);
    } else if (code === "CONSENTEMENT_REQUIS") {
      $("#err-consent").innerHTML = ico("alerte") + esc(T.erreur_consent);
    } else if (code === "TROP_DE_RDV") {
      $("[data-erreur-envoi]").innerHTML = ico("alerte") + esc(T.err_trop_rdv);
    } else {
      $("[data-erreur-envoi]").innerHTML = ico("alerte") + esc(remplir(T.err_general, { tel: D.asbl.telephones[0].affiche }));
    }
  } finally { bouton.disabled = false; bouton.innerHTML = texte; }
});

// ---------------------------------------------------------------------
// Écran de confirmation
// ---------------------------------------------------------------------
function listeDocs() {
  return [...D.docs.communs, ...(D.docs.par[R.demarche] || [])];
}
function confirmation({ numero, jeton, expire_le, urgent }) {
  const langueLien = D.langues.some((l) => l.code === R.langue) ? R.langue : D.langue;
  const lienDepot = `${lienPage("depot", langueLien)}#${jeton}`;
  const a = D.asbl;
  const itin = `https://www.google.com/maps/dir/?api=1&destination=${a.latitude},${a.longitude}`;
  const jours = Math.max(1, Math.round((new Date(expire_le) - Date.now()) / 864e5));
  const ecran = $('[data-ecran="fin"]');
  ecran.innerHTML = `
    <span class="gros-ok">${ico("ok")}</span>
    <h1>${esc(remplir(T.conf_titre, { prenom: R.prenom }))}</h1>
    <div class="numero"><small>${esc(T.conf_numero)}</small><strong>${esc(numero)}</strong><small>${esc(T.conf_montrer)}</small></div>
    ${urgent ? `<div class="alerte-urgent" role="alert" style="text-align:start">${ico("alerte")}<div><strong>${esc(T.urgent_titre)}</strong><p>${esc(T.urgent_texte)}</p><p style="margin:0"><a class="btn btn-noir" href="tel:${a.telephones[0].lien}">${ico("telephone")}${esc(C.appeler)} <span dir="ltr">${esc(a.telephones[0].affiche)}</span></a></p></div></div>` : ""}
    <div class="infos-rdv">
      <div class="info-rdv">${ico("calendrier")}<div><small>${esc(T.conf_quand)}</small><strong>${esc(dateLongue(R.creneau))}</strong><strong dir="ltr" style="text-align:start">${esc(heure(R.creneau))}</strong><small>${esc(T.conf_retard)}</small></div></div>
      <div class="info-rdv">${ico("lieu")}<div><small>${esc(T.conf_ou)}</small><strong><bdi>${esc(a.adresse_ligne1)}</bdi></strong><bdi>${esc(a.adresse_ligne2)}</bdi><br><a href="${itin}" target="_blank" rel="noopener">${esc(C.itineraire)}</a></div></div>
      <div class="info-rdv">${ico("fichier")}<div><small>${esc(T.conf_apporter)}</small><ul class="liste-docs" style="margin-top:.4rem">${listeDocs().map((d) => `<li>${ico("ok")}<span>${esc(d.label)}</span></li>`).join("")}</ul></div></div>
    </div>
    <button type="button" class="btn btn-contour btn-large" data-ics>${ico("calendrier")}${esc(T.conf_agenda)}</button>
    <div class="bloc-depot">
      <h2>${esc(T.conf_depot)}</h2>
      <p>${esc(T.conf_depot_texte)}</p>
      <a class="btn btn-principal btn-large" href="${esc(lienDepot)}">${ico("envoi")}${esc(T.conf_depot)}</a>
      <p class="rappel">${ico("info")}<span>${esc(T.conf_garder)}</span></p>
      <p class="rappel" style="margin-top:.8rem;margin-bottom:.4rem">${esc(remplir(T.conf_lien_note, { jours }))}</p>
      <div class="lien-perso">
        <code>${esc(lienDepot)}</code>
        <button type="button" class="btn btn-doux" data-copier>${ico("copier")}<span>${esc(T.conf_copier)}</span></button>
        ${navigator.share ? `<button type="button" class="btn btn-doux" data-partager>${ico("partager")}<span>${esc(T.conf_partager)}</span></button>` : ""}
      </div>
    </div>
    <p class="rappel" style="justify-content:center;margin-top:1.2rem">${ico("telephone")}<span>${esc(T.conf_annuler)} <a href="tel:${a.telephones[0].lien}" dir="ltr">${esc(a.telephones[0].affiche)}</a></span></p>`;
  montrer("fin");
  ecran.querySelector("[data-ics]").addEventListener("click", () => telechargerIcs(numero));
  ecran.querySelector("[data-copier]").addEventListener("click", async (e) => {
    try { await navigator.clipboard.writeText(lienDepot); } catch { const r = document.createRange(); r.selectNodeContents(ecran.querySelector("code")); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand("copy"); }
    e.currentTarget.querySelector("span").textContent = T.conf_copie;
  });
  ecran.querySelector("[data-partager]")?.addEventListener("click", () => {
    navigator.share({ title: D.t.nav.depot, text: `${numero} · ${D.t.nav.depot}`, url: lienDepot }).catch(() => {});
  });
}

// Fichier agenda .ics (reste sur l'appareil ; le lien personnel n'y est pas mis)
function telechargerIcs(numero) {
  const z = (iso) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const fin = new Date(new Date(R.creneau).getTime() + D.rdv.duree_creneau_minutes * 6e4).toISOString();
  const e = (s) => String(s).replace(/[\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const a = D.asbl;
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Democratie Plus//Rendez-vous//FR", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${numero}-${z(R.creneau)}@democratie-plus`, `DTSTAMP:${z(new Date().toISOString())}`, `DTSTART:${z(R.creneau)}`, `DTEND:${z(fin)}`,
    `SUMMARY:${e(T.ics_titre + " (" + numero + ")")}`, `LOCATION:${e(a.adresse_ligne1 + ", " + a.adresse_ligne2)}`,
    `DESCRIPTION:${e(T.conf_numero + " : " + numero + "\n" + T.conf_apporter + " :\n" + listeDocs().map((d) => "- " + d.label).join("\n"))}`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", `DESCRIPTION:${e(T.ics_titre)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const lien = Object.assign(document.createElement("a"), { href: url, download: `rendez-vous-${numero}.ics` });
  document.body.append(lien); lien.click(); lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------
preparerEcoute(racine);
const prerempli = new URLSearchParams(location.hash.slice(1)).get("demarche");
let depart = ORDRE[0];
if (prerempli && D.demarches[prerempli]) {
  R.demarche = prerempli;
  $(`.option[data-champ="demarche"][data-valeur="${prerempli}"]`)?.setAttribute("aria-pressed", "true");
  if (depart === "demarche") {
    history.replaceState({ ecran: "demarche" }, "", location.pathname);
    montrer("lettre");
  } else {
    history.replaceState({ ecran: depart }, "");
    montrer(depart, { historique: false });
  }
} else {
  history.replaceState({ ecran: depart }, "");
  montrer(depart, { historique: false });
}
$$('[data-ecran="langue"] [data-langue]').forEach((a) => a.addEventListener("click", (e) => {
  try { localStorage.setItem("dp_langue", a.dataset.langue); } catch {}
  if (a.dataset.langue === D.langue) { e.preventDefault(); suivant(); }
}));
