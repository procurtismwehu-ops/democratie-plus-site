// =====================================================================
// questions.js : questions envoyées par l'équipe à une personne
// Lien personnel : …/questions/#jeton (le jeton reste après le #).
// Une seule page : on lit, on écrit, on ajoute une photo si on veut,
// on envoie. Rien n'est obligatoire.
// =====================================================================
import { D, remplir, esc, ico, dateCourte, lienPage, preparer } from "./outils.js";
import { infoFormulaire, repondreFormulaire, deposerFichierFormulaire } from "./api.js";

const T = D.t.questions;
const racine = document.getElementById("questions");
const $ = (s, el = racine) => el.querySelector(s);
const etat = (nom) => racine.querySelectorAll("[data-etat]").forEach((e) => (e.hidden = e.dataset.etat !== nom));
const form = $('[data-etat="formulaire"]');

let jeton = location.hash.slice(1);
let fiche = null;
let nbFichiers = 0;

// ---------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------
async function demarrer() {
  if (!jeton) return etat("sans-lien");
  fiche = await infoFormulaire(jeton);
  if (!fiche) return etat("expire");
  // Ouvrir la page dans la langue de la personne (une seule fois)
  const choisie = sessionStorage.getItem("dp_langue_choisie") || sessionStorage.getItem("dp_questions_redirige");
  if (fiche.langue && fiche.langue !== D.langue && D.langues.some((l) => l.code === fiche.langue) && !choisie) {
    sessionStorage.setItem("dp_questions_redirige", "1");
    return location.replace(`${lienPage("questions", fiche.langue)}#${jeton}`);
  }
  dessiner();
  etat("formulaire");
}
addEventListener("hashchange", () => { jeton = location.hash.slice(1); etat("chargement"); demarrer(); });

// ---------------------------------------------------------------------
// Affichage
// ---------------------------------------------------------------------
const langueFiche = () => fiche.langue || D.langue;
const sensFiche = () => (["ar", "fa", "ps", "ur", "he"].includes(langueFiche().slice(0, 2)) ? "rtl" : "ltr");

function dessiner() {
  $("[data-bonjour]").textContent = remplir(T.bonjour, { prenom: fiche.prenom || "" });
  $("[data-validite]").innerHTML = ico("horloge") + `<span>${esc(remplir(T.validite, { date: dateCourte(fiche.expire_le) }))}</span>`;
  const deja = $("[data-deja]");
  deja.hidden = !fiche.repondu_le;
  if (fiche.repondu_le) deja.innerHTML = ico("ok") + `<span>${esc(remplir(T.deja_repondu, { date: dateCourte(fiche.repondu_le) }))}</span>`;

  const questions = fiche.questions || [];
  const reponses = Array.isArray(fiche.reponses) ? fiche.reponses : [];
  const lg = langueFiche(), sens = sensFiche();
  $("[data-questions]").innerHTML = questions.map((q, i) => {
    const texte = q.traduit || q.fr || "";
    const autre = q.fr && q.traduit && q.fr !== q.traduit;
    return `
    <li class="ecran question-carte">
      <p class="question-num">${esc(remplir(T.question_n, { n: i + 1, total: questions.length }))}</p>
      <div class="question-tete">
        <label for="rep-${i}" class="question-texte" lang="${esc(lg)}" dir="${sens}">${esc(texte)}</label>
        <button type="button" class="btn-ecouter" data-lire="${i}" aria-pressed="false" hidden>${ico("ecouter")}<span>${esc(T.ecouter)}</span></button>
      </div>
      ${autre ? `<button type="button" class="lien-fr" data-voir-fr aria-expanded="false">${esc(T.voir_fr)}</button>
        <p class="question-fr" lang="fr" dir="ltr" hidden>${esc(q.fr)}</p>` : ""}
      <textarea id="rep-${i}" rows="4" dir="auto" placeholder="${esc(T.placeholder)}" data-reponse>${esc(reponses[i] || "")}</textarea>
    </li>`;
  }).join("");
  racine.querySelectorAll("[data-reponse]").forEach(ajuster);

  nbFichiers = (fiche.fichiers || []).length;
  $("[data-fichiers]").innerHTML = (fiche.fichiers || []).map((f) => ligneFichier(f.nom)).join("");
  majFichiers();
  preparerLecture();
}

const ligneFichier = (nom, image = null) => `
  <li class="apercu envoye">
    ${image ? `<img src="${image}" alt="">` : `<span class="vignette-pdf">${ico("fichier")}</span>`}
    <div><div class="apercu-nom">${esc(nom)}</div><div class="apercu-etat">${ico("ok")} ${esc(T.recu)}</div></div>
  </li>`;

function majFichiers() {
  const plein = nbFichiers >= D.questions.max_fichiers;
  racine.querySelectorAll("[data-entree]").forEach((i) => { i.disabled = plein; i.closest("label").toggleAttribute("disabled", plein); });
  $("[data-erreur-fichier]").textContent = plein ? T.trop_fichiers : "";
}

// La zone de texte grandit avec la réponse
function ajuster(zone) { zone.style.height = "auto"; zone.style.height = Math.max(zone.scrollHeight + 4, 120) + "px"; }
racine.addEventListener("input", (e) => { if (e.target.matches("[data-reponse]")) ajuster(e.target); });

// « Voir en français »
racine.addEventListener("click", (e) => {
  const b = e.target.closest("[data-voir-fr]");
  if (!b) return;
  const p = b.nextElementSibling;
  p.hidden = !p.hidden;
  b.setAttribute("aria-expanded", String(!p.hidden));
  b.textContent = p.hidden ? T.voir_fr : T.cacher_fr;
});

// « Écouter » : lit la question avec la voix du téléphone, dans la langue de la personne
function preparerLecture() {
  if (!("speechSynthesis" in window)) return;
  const prefixe = langueFiche().slice(0, 2).toLowerCase();
  const montrer = () => {
    const voix = speechSynthesis.getVoices();
    const ok = voix.length === 0 || voix.some((v) => v.lang.toLowerCase().startsWith(prefixe));
    racine.querySelectorAll("[data-lire]").forEach((b) => (b.hidden = !ok));
  };
  montrer();
  speechSynthesis.addEventListener?.("voiceschanged", montrer);
}
racine.addEventListener("click", (e) => {
  const b = e.target.closest("[data-lire]");
  if (!b) return;
  const enCours = b.getAttribute("aria-pressed") === "true";
  speechSynthesis.cancel();
  racine.querySelectorAll("[data-lire]").forEach((x) => { x.setAttribute("aria-pressed", "false"); x.querySelector("span").textContent = T.ecouter; });
  if (enCours) return;
  const q = fiche.questions[Number(b.dataset.lire)];
  const u = new SpeechSynthesisUtterance(q.traduit || q.fr);
  const prefixe = langueFiche().slice(0, 2).toLowerCase();
  u.lang = langueFiche();
  const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(prefixe));
  if (v) u.voice = v;
  u.rate = 0.9;
  u.onend = u.onerror = () => { b.setAttribute("aria-pressed", "false"); b.querySelector("span").textContent = T.ecouter; };
  b.setAttribute("aria-pressed", "true");
  b.querySelector("span").textContent = T.arreter;
  speechSynthesis.speak(u);
});

// ---------------------------------------------------------------------
// Fichiers : envoyés tout de suite, un par un
// ---------------------------------------------------------------------
racine.addEventListener("change", async (e) => {
  const entree = e.target.closest("[data-entree]");
  if (!entree) return;
  const erreur = $("[data-erreur-fichier]");
  erreur.textContent = "";
  const liste = $("[data-fichiers]");
  for (const brut of [...entree.files]) {
    if (nbFichiers >= D.questions.max_fichiers) { erreur.textContent = T.trop_fichiers; break; }
    const li = document.createElement("li");
    li.className = "apercu";
    li.innerHTML = `<span class="vignette-pdf">${ico("photo")}</span><div><div class="apercu-nom">${esc(brut.name)}</div><div class="apercu-etat"><span class="chargement" style="padding:0">${esc(T.compression)}</span></div></div>`;
    liste.append(li);
    try {
      const fichier = await preparer(brut);
      li.querySelector(".apercu-etat").innerHTML = `<span class="chargement" style="padding:0">${esc(T.envoi_encours)}</span>`;
      await deposerFichierFormulaire(jeton, fichier);
      nbFichiers++;
      (fiche.fichiers ||= []).push({ nom: fichier.name, depose_le: new Date().toISOString() });
      const image = fichier.type.startsWith("image/") && !/hei[cf]/.test(fichier.type) ? URL.createObjectURL(fichier) : null;
      li.outerHTML = ligneFichier(fichier.name, image);
    } catch (err) {
      li.remove();
      erreur.textContent = err.message === "TROP_GROS" ? remplir(T.trop_gros, { mo: D.depot.taille_max_mo })
        : err.message === "FORMAT" || err.code === "FORMAT" ? T.format
        : err.code === "TROP_DE_DOCUMENTS" ? T.trop_fichiers
        : err.code === "LIEN_INVALIDE_OU_EXPIRE" ? T.expire_titre : T.erreur_envoi;
      if (err.code === "LIEN_INVALIDE_OU_EXPIRE") return etat("expire");
    }
    majFichiers();
  }
  entree.value = "";
});

// ---------------------------------------------------------------------
// Envoi des réponses
// ---------------------------------------------------------------------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const bouton = $("[data-envoyer]");
  const erreur = $("[data-erreur]");
  erreur.textContent = "";
  const reponses = [...racine.querySelectorAll("[data-reponse]")].map((z) => z.value.trim());
  bouton.disabled = true;
  bouton.querySelector("span").textContent = T.envoi_reponses;
  try {
    const le = await repondreFormulaire(jeton, reponses);
    fiche.reponses = reponses;
    fiche.repondu_le = le || new Date().toISOString();
    etat("merci");
    $('[data-etat="merci"]').focus();
    scrollTo({ top: 0 });
  } catch (err) {
    erreur.textContent = err.code === "REPONSES_TROP_LONGUES" ? T.trop_long
      : err.code === "LIEN_INVALIDE_OU_EXPIRE" ? T.expire_titre : T.erreur_envoi;
    if (err.code === "LIEN_INVALIDE_OU_EXPIRE") etat("expire");
  } finally {
    bouton.disabled = false;
    bouton.querySelector("span").textContent = T.envoyer;
  }
});

$("[data-modifier]").addEventListener("click", () => { dessiner(); etat("formulaire"); scrollTo({ top: 0 }); });

demarrer();
