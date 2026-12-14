// =====================================================================
// outils.js : fonctions partagées par les parcours (rendez-vous, dépôt)
// =====================================================================

export const D = JSON.parse(document.getElementById("dp-donnees").textContent);
export const FUSEAU = "Europe/Brussels";

/** Remplace {prenom}, {n}... dans un texte traduit */
export const remplir = (texte, valeurs = {}) =>
  String(texte ?? "").replace(/\{(\w+)\}/g, (m, k) => (k in valeurs ? valeurs[k] : m));

/** Protège un texte avant de l'insérer dans la page */
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const ico = (nom, classe = "") => `<svg class="ico ${classe}" aria-hidden="true"><use href="#i-${nom}"/></svg>`;

// --- Dates et heures, toujours à l'heure de Bruxelles --------------------
const fmt = (opts) => new Intl.DateTimeFormat(D.langue === "ar" ? "ar-u-nu-latn" : D.langue, { timeZone: FUSEAU, ...opts });
export const dateLongue = (iso) => fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
export const dateCourte = (iso) => fmt({ day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
export const heure = (iso) => fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
export const partiesJour = (iso) => ({
  nom: fmt({ weekday: "short" }).format(new Date(iso)),
  num: fmt({ day: "numeric" }).format(new Date(iso)),
  mois: fmt({ month: "short" }).format(new Date(iso)),
});
/** "2026-12-14" pour une date ISO, vue de Bruxelles */
export const jourBruxelles = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU }).format(new Date(iso));

/** Convertit une heure de Bruxelles ("2026-12-14", "14:00") en instant UTC ISO */
export function bruxellesVersUTC(jour, hhmm) {
  const [a, m, j] = jour.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  let essai = Date.UTC(a, m - 1, j, h, mi);
  for (let i = 0; i < 2; i++) { // corrige le décalage (heure d'hiver / d'été)
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: FUSEAU, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(essai)).map((x) => [x.type, x.value]));
    const vu = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
    essai += Date.UTC(a, m - 1, j, h, mi) - vu;
  }
  return new Date(essai).toISOString().replace(".000Z", "+00:00");
}

// --- « Écouter » : synthèse vocale du navigateur (gratuite, locale) ----
export function preparerEcoute(racine = document) {
  if (!("speechSynthesis" in window)) return;
  const prefixe = D.voix.slice(0, 2).toLowerCase();
  const montrer = () => {
    const voix = speechSynthesis.getVoices();
    // Si le téléphone n'a aucune voix pour cette langue, on cache le bouton
    const ok = voix.length === 0 || voix.some((v) => v.lang.toLowerCase().startsWith(prefixe));
    racine.querySelectorAll("[data-ecouter]").forEach((b) => (b.hidden = !ok));
  };
  montrer();
  speechSynthesis.addEventListener?.("voiceschanged", montrer);
  racine.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ecouter]");
    if (!b) return;
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); b.setAttribute("aria-pressed", "false"); return; }
    const ecran = b.closest(".ecran");
    const morceaux = [ecran.querySelector("h1, h2")?.textContent, ecran.querySelector(".aide")?.textContent,
      ...[...ecran.querySelectorAll(".option .opt-txt, label")].filter((x) => x.offsetParent).map((x) => x.textContent)];
    const u = new SpeechSynthesisUtterance(morceaux.filter(Boolean).join(". "));
    u.lang = D.voix;
    const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(prefixe));
    if (v) u.voice = v;
    u.rate = 0.9;
    u.onend = u.onerror = () => b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-pressed", "true");
    speechSynthesis.speak(u);
  });
}
export const stopEcoute = () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); };

/** Lien vers une page du site dans une langue donnée */
export const lienPage = (page, langue = D.langue) => `${location.origin}${D.racine}${langue}/${page}/`;
