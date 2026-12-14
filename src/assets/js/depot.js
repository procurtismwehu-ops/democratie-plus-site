// =====================================================================
// depot.js : parcours « Envoyer mes documents »
// Lien personnel et temporaire : …/depot/#jeton (le jeton reste après le #,
// il n'apparaît donc jamais dans les journaux des serveurs).
// Les photos sont réduites dans le téléphone avant l'envoi.
// =====================================================================
import { D, remplir, esc, ico, dateCourte, lienPage } from "./outils.js";
import { infoDepot, deposerDocument } from "./api.js";

const T = D.t.depot;
const racine = document.getElementById("depot");
const $ = (s, el = racine) => el.querySelector(s);
const etat = (nom) => racine.querySelectorAll("[data-etat]").forEach((e) => (e.hidden = e.dataset.etat !== nom));

const MIMES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif", pdf: "application/pdf" };
const ACCEPTES = new Set(Object.values(MIMES));
const MAX = D.depot.taille_max_mo * 1024 * 1024;

let jeton = location.hash.slice(1);
let dossier = null;
let envoyes = 0;

// ---------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------
async function demarrer() {
  if (!jeton) return etat("sans-lien");
  dossier = await infoDepot(jeton);
  if (!dossier) return etat("expire");
  // Ouvrir la page dans la langue de la personne (une seule fois)
  const choisie = sessionStorage.getItem("dp_langue_choisie") || sessionStorage.getItem("dp_depot_redirige");
  if (dossier.langue && dossier.langue !== D.langue && D.langues.some((l) => l.code === dossier.langue) && !choisie) {
    sessionStorage.setItem("dp_depot_redirige", "1");
    return location.replace(`${lienPage("depot", dossier.langue)}#${jeton}`);
  }
  envoyes = (dossier.documents || []).length;
  dessiner();
  etat("formulaire");
}
window.addEventListener("hashchange", () => { jeton = location.hash.slice(1); etat("chargement"); demarrer(); });

// ---------------------------------------------------------------------
// Liste des documents
// ---------------------------------------------------------------------
function dessiner() {
  const nomDemarche = D.demarches[dossier.demarche] || D.demarches.autre;
  $("[data-bonjour]").textContent = remplir(T.bonjour, { prenom: dossier.prenom, demarche: nomDemarche });
  $("[data-validite]").innerHTML = ico("horloge") + `<span>${esc(remplir(T.validite, { date: dateCourte(dossier.expire_le) }))}</span>`;
  const liste = [...D.docs.communs, ...(D.docs.par[dossier.demarche] || []), { id: "autre", label: T.autre_titre, aide: T.autre_texte }];
  const recus = {};
  for (const d of dossier.documents || []) recus[d.type] = (recus[d.type] || 0) + 1;
  $("[data-docs]").innerHTML = liste.map((d, i) => `
    <div class="doc${recus[d.id] ? " recu" : ""}" data-type="${esc(d.id)}">
      <div class="doc-tete">
        <div><div class="doc-nom" id="doc-${i}">${esc(d.label)}</div>${d.aide ? `<div class="apercu-etat">${esc(d.aide)}</div>` : ""}</div>
        <span class="badge-recu" ${recus[d.id] ? "" : "hidden"}>${ico("ok")}<span>${esc(T.recu)}</span><span data-nb>${recus[d.id] > 1 ? " ×" + recus[d.id] : ""}</span></span>
      </div>
      <div class="apercus" data-apercus></div>
      <p class="erreur" data-erreur aria-live="polite"></p>
      <div class="doc-boutons">
        <label class="btn btn-noir">${ico("photo")}<span>${esc(T.photo)}</span>
          <input type="file" accept="image/*" capture="environment" data-entree aria-describedby="doc-${i}"></label>
        <label class="btn btn-contour">${ico("fichier")}<span>${esc(T.fichier)}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif,application/pdf" multiple data-entree aria-describedby="doc-${i}"></label>
      </div>
    </div>`).join("");
  majCompteur();
}
function majCompteur() {
  $("[data-compteur]").textContent = envoyes ? remplir(T.compteur, { n: envoyes }) : "";
  const plein = envoyes >= D.depot.max_documents;
  racine.querySelectorAll("[data-entree]").forEach((i) => { i.disabled = plein; i.closest("label").toggleAttribute("disabled", plein); });
  if (plein) racine.querySelectorAll("[data-erreur]").forEach((p) => (p.textContent = T.err_trop_docs));
}

// ---------------------------------------------------------------------
// Choix d'un fichier : préparation, aperçu, puis envoi sur demande
// ---------------------------------------------------------------------
racine.addEventListener("change", async (e) => {
  const entree = e.target.closest("[data-entree]");
  if (!entree) return;
  const carte = entree.closest(".doc");
  const erreur = carte.querySelector("[data-erreur]");
  erreur.textContent = "";
  for (const brut of [...entree.files]) {
    const ligne = document.createElement("div");
    ligne.className = "apercu";
    ligne.innerHTML = `<span class="vignette-pdf">${ico("photo")}</span><div><div class="apercu-nom">${esc(brut.name)}</div><div class="apercu-etat">${esc(T.compression)}</div></div>`;
    carte.querySelector("[data-apercus]").append(ligne);
    try {
      const fichier = await preparer(brut);
      afficherApercu(ligne, carte, fichier);
    } catch (err) {
      ligne.remove();
      erreur.textContent = err.message === "TROP_GROS" ? remplir(T.trop_gros, { mo: D.depot.taille_max_mo }) : T.format;
    }
  }
  entree.value = "";
});

function afficherApercu(ligne, carte, fichier) {
  const image = fichier.type.startsWith("image/") && fichier.type !== "image/heic" && fichier.type !== "image/heif";
  const url = image ? URL.createObjectURL(fichier) : null;
  ligne.innerHTML = `
    ${image ? `<img src="${url}" alt="">` : `<span class="vignette-pdf">${ico(fichier.type === "application/pdf" ? "fichier" : "photo")}</span>`}
    <div><div class="apercu-nom">${esc(fichier.name)}</div><div class="apercu-etat">${fichier.size < 1048576 ? Math.max(1, Math.round(fichier.size / 1024)) + " Ko" : (fichier.size / 1048576).toFixed(1) + " Mo"}</div></div>
    <div class="apercu-actions">
      <button type="button" class="btn btn-principal" data-envoyer>${ico("envoi")}<span>${esc(T.envoyer)}</span></button>
      <button type="button" class="btn btn-doux" data-annuler>${ico("croix")}<span>${esc(T.ne_pas_envoyer)}</span></button>
    </div>`;
  ligne.querySelector("[data-annuler]").onclick = () => { if (url) URL.revokeObjectURL(url); ligne.remove(); };
  ligne.querySelector("[data-envoyer]").onclick = async (e) => {
    const b = e.currentTarget;
    const erreur = carte.querySelector("[data-erreur]");
    erreur.textContent = "";
    b.disabled = true; ligne.querySelector("[data-annuler]").disabled = true;
    b.querySelector("span").textContent = T.envoi_encours;
    try {
      await deposerDocument(jeton, carte.dataset.type, fichier);
      envoyes++;
      ligne.classList.add("envoye");
      ligne.querySelector(".apercu-etat").innerHTML = `${ico("ok")} ${esc(T.recu)}`;
      ligne.querySelector(".apercu-actions").remove();
      carte.classList.add("recu");
      const badge = carte.querySelector(".badge-recu");
      badge.hidden = false;
      const n = carte.querySelectorAll(".apercu.envoye").length + (Number((badge.querySelector("[data-nb]").textContent || "").replace(/\D/g, "")) || 0);
      majCompteur();
    } catch (err) {
      b.disabled = false; ligne.querySelector("[data-annuler]").disabled = false;
      b.querySelector("span").textContent = T.envoyer;
      erreur.textContent = err.code === "LIEN_INVALIDE_OU_EXPIRE" ? T.expire_titre
        : err.code === "TROP_DE_DOCUMENTS" ? T.err_trop_docs
        : err.code === "FORMAT" ? T.format : T.erreur_envoi;
      if (err.code === "LIEN_INVALIDE_OU_EXPIRE") etat("expire");
    }
  };
}

/** Vérifie le format et réduit les photos (connexions lentes, forfaits limités) */
async function preparer(f) {
  const ext = (f.name.split(".").pop() || "").toLowerCase();
  let type = ACCEPTES.has(f.type) ? f.type : MIMES[ext];
  if (!type) throw new Error("FORMAT");
  let resultat = f.type === type ? f : new File([f], f.name, { type });
  if (type.startsWith("image/")) {
    try {
      const img = await createImageBitmap(f);
      const max = D.depot.photo_largeur_max_px;
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      img.close?.();
      const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", D.depot.photo_qualite));
      if (blob && (blob.size < f.size || type === "image/heic" || type === "image/heif" || r < 1)) {
        resultat = new File([blob], f.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
      }
    } catch { /* format que le navigateur ne sait pas lire (HEIC hors Safari) : envoyé tel quel */ }
  }
  if (resultat.size > MAX) throw new Error("TROP_GROS");
  return resultat;
}

// ---------------------------------------------------------------------
// Fin
// ---------------------------------------------------------------------
$("[data-terminer]").addEventListener("click", () => { etat("merci"); $('[data-etat="merci"]').focus(); window.scrollTo({ top: 0 }); });
$("[data-rajouter]").addEventListener("click", () => etat("formulaire"));

demarrer();
