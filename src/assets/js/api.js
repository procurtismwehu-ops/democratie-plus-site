// =====================================================================
// api.js : SEUL fichier qui envoie ou reçoit des données.
//
//   mode_demo = true  -> tout est simulé dans le navigateur (localStorage),
//                        rien ne quitte l'appareil.
//   mode_demo = false -> appels à la base de l'asbl (Supabase, Francfort)
//                        avec la clé PUBLIQUE uniquement, via 4 fonctions :
//                        creneaux_disponibles, reserver_rdv, info_depot,
//                        enregistrer_document (+ dépôt dans l'espace « depots »).
//
// Les pages n'appellent que les 4 fonctions exportées ci-dessous :
// elles n'ont pas à savoir si on est en démo ou non.
// Aucune donnée personnelle n'est écrite dans la console.
// =====================================================================
import { D, bruxellesVersUTC, jourBruxelles } from "./outils.js";

const DEMO = D.mode_demo;
const CODES_ERREUR = ["CRENEAU_INDISPONIBLE", "TROP_DE_RDV", "CONSENTEMENT_REQUIS", "LIEN_INVALIDE_OU_EXPIRE", "FICHIER_INTROUVABLE", "TROP_DE_DOCUMENTS", "CHEMIN_INVALIDE", "REPONSES_INVALIDES", "REPONSES_TROP_LONGUES"];

/** Erreur avec un code connu (ou "INCONNUE") */
export class ErreurApi extends Error {
  constructor(code) { super(code); this.code = code; }
}
const versErreur = (err) => {
  const texte = `${err?.message || ""} ${err?.details || ""} ${err?.hint || ""}`;
  return new ErreurApi(CODES_ERREUR.find((c) => texte.includes(c)) || "INCONNUE");
};

// ---------------------------------------------------------------------
// Connexion à la base (chargée seulement si on en a besoin)
// ---------------------------------------------------------------------
let client = null;
async function base() {
  if (client) return client;
  if (!window.supabase) {
    await new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = `${D.racine}assets/vendor/supabase.js`;
      s.onload = ok; s.onerror = () => ko(new ErreurApi("INCONNUE"));
      document.head.append(s);
    });
  }
  client = window.supabase.createClient(D.supabase.url, D.supabase.cle_publique, { auth: { persistSession: false } });
  return client;
}

// ---------------------------------------------------------------------
// Règle d'urgence (même règle que la base, pour prévenir tout de suite)
// ---------------------------------------------------------------------
export function estUrgent({ courrier_delai, courrier_anciennete, courrier_recu_le }) {
  if (courrier_delai !== "oui") return false;
  if (courrier_recu_le) {
    const jours = (Date.now() - new Date(courrier_recu_le + "T12:00:00").getTime()) / 864e5;
    return jours < D.rdv.urgence_jours;
  }
  return ["moins_1_semaine", "1_2_semaines", "2_4_semaines"].includes(courrier_anciennete);
}

// =====================================================================
// 1. Créneaux libres : renvoie une liste d'instants ISO (UTC)
// =====================================================================
export async function creneauxDisponibles(du, au) {
  if (DEMO) { await pause(350); return demo.creneaux(du, au); }
  const sb = await base();
  const { data, error } = await sb.rpc("creneaux_disponibles", { p_du: du, p_au: au });
  if (error) throw versErreur(error);
  // Le site fait foi pour les jours fermés (config.yaml) : on retire ceux que la base proposerait encore
  return (data || []).map((x) => x.creneau).filter((c) => !jourFerme(jourDe(c)));
}

// =====================================================================
// 2. Réserver : renvoie { numero, jeton, expire_le, urgent }
// =====================================================================
export async function reserverRdv(r) {
  const params = {
    p_creneau: r.creneau,
    p_demarche: r.demarche,
    p_courrier_delai: r.courrier_delai,
    p_courrier_anciennete: r.courrier_delai === "oui" ? (r.courrier_anciennete || null) : null,
    p_courrier_recu_le: r.courrier_delai === "oui" ? (r.courrier_recu_le || null) : null,
    p_demarche_en_cours: r.demarche_en_cours,
    p_prenom: r.prenom,
    p_telephone: r.telephone,
    p_whatsapp: !!r.whatsapp,
    p_email: r.email || null,
    p_langue: r.langue,
    p_consentement: !!r.consentement,
    p_demo: !!D.marquer_comme_test,
  };
  if (DEMO) { await pause(700); return demo.reserver(params); }
  const sb = await base();
  const { data, error } = await sb.rpc("reserver_rdv", params);
  if (error) throw versErreur(error);
  const ligne = Array.isArray(data) ? data[0] : data;
  if (!ligne) throw new ErreurApi("INCONNUE");
  return ligne;
}

// =====================================================================
// 3. Infos d'un lien de dépôt : { prenom, demarche, langue, expire_le, documents } ou null
// =====================================================================
export async function infoDepot(jeton) {
  if (!jeton) return null;
  if (DEMO) { await pause(300); return demo.info(jeton); }
  const sb = await base();
  const { data, error } = await sb.rpc("info_depot", { p_jeton: jeton });
  if (error) return null;
  const ligne = Array.isArray(data) ? data[0] : data;
  return ligne || null;
}

// =====================================================================
// 4. Déposer un fichier puis l'enregistrer : renvoie l'identifiant du document
// =====================================================================
const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif", "application/pdf": "pdf" };
export async function deposerDocument(jeton, type, fichier) {
  const ext = EXTENSIONS[fichier.type];
  if (!ext) throw new ErreurApi("FORMAT");
  if (DEMO) { await pause(500 + Math.min(2500, fichier.size / 800)); return demo.deposer(jeton, type, fichier); }
  const sb = await base();
  const chemin = `${jeton}/${crypto.randomUUID()}.${ext}`; // le 1er dossier DOIT être le jeton
  const envoi = await sb.storage.from("depots").upload(chemin, fichier, { contentType: fichier.type, upsert: false });
  if (envoi.error) throw versErreur(envoi.error);
  const { data, error } = await sb.rpc("enregistrer_document", {
    p_jeton: jeton, p_type: type, p_chemin: chemin, p_nom: fichier.name, p_taille: fichier.size, p_mime: fichier.type,
  });
  if (error) throw versErreur(error);
  return data;
}

// =====================================================================
// 5. Questionnaire envoyé par l'équipe : lien …/questions/#jeton
//    { prenom, langue, questions:[{fr, traduit}], reponses, repondu_le, expire_le, fichiers } ou null
// =====================================================================
export async function infoFormulaire(jeton) {
  if (!jeton) return null;
  if (DEMO) { await pause(300); return demo.infoForm(jeton); }
  const sb = await base();
  const { data, error } = await sb.rpc("info_formulaire", { p_jeton: jeton });
  if (error) return null;
  const ligne = Array.isArray(data) ? data[0] : data;
  return ligne || null;
}

/** Enregistre les réponses (une chaîne par question, dans l'ordre) */
export async function repondreFormulaire(jeton, reponses) {
  if (DEMO) { await pause(600); return demo.repondre(jeton, reponses); }
  const sb = await base();
  const { data, error } = await sb.rpc("repondre_formulaire", { p_jeton: jeton, p_reponses: reponses });
  if (error) throw versErreur(error);
  return data;
}

/** Ajoute une photo ou un document au questionnaire */
export async function deposerFichierFormulaire(jeton, fichier) {
  const ext = EXTENSIONS[fichier.type];
  if (!ext) throw new ErreurApi("FORMAT");
  if (DEMO) { await pause(500 + Math.min(2500, fichier.size / 800)); return demo.fichierForm(jeton, fichier); }
  const sb = await base();
  const chemin = `${jeton}/${crypto.randomUUID()}.${ext}`; // le 1er dossier DOIT être le jeton
  const envoi = await sb.storage.from("questionnaires").upload(chemin, fichier, { contentType: fichier.type, upsert: false });
  if (envoi.error) throw versErreur(envoi.error);
  const { data, error } = await sb.rpc("enregistrer_fichier_formulaire", {
    p_jeton: jeton, p_chemin: chemin, p_nom: fichier.name, p_taille: fichier.size, p_mime: fichier.type,
  });
  if (error) throw versErreur(error);
  return data;
}

// =====================================================================
// Simulation locale (mode démonstration)
// =====================================================================
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const CLE = "dp_demo";
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || { dossiers: {}, pris: [] }; } catch { return { dossiers: {}, pris: [] }; } };
const ecrire = (x) => { try { localStorage.setItem(CLE, JSON.stringify(x)); } catch {} };
const jetonAleatoire = () => {
  const o = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
// Un « hasard » stable : le même créneau est toujours pris ou libre
const hasard = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

function jourFerme(jour) {
  if ((D.jours_fermes || []).includes(jour)) return true;
  return (D.periodes_fermees || []).some((p) => jour >= p.du && jour <= p.au);
}
// Jour (AAAA-MM-JJ) à Bruxelles d'un instant ISO
const jourDe = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

const demo = {
  ferme(jour) { return jourFerme(jour); },
  creneaux(du, au) {
    const st = lire();
    const debut = new Date(du + "T00:00:00Z"), fin = new Date(au + "T00:00:00Z");
    const [hD, mD] = D.horaires.sur_rendez_vous.debut.split(":").map(Number);
    const [hF, mF] = D.horaires.sur_rendez_vous.fin.split(":").map(Number);
    const limite = Date.now() + D.rdv.delai_minimum_heures * 3600e3;
    const out = [];
    for (let d = debut; d <= fin; d = new Date(d.getTime() + 864e5)) {
      const jour = d.toISOString().slice(0, 10);
      const js = d.getUTCDay() || 7;
      if (!D.horaires.jours_ouverts.includes(js) || this.ferme(jour)) continue;
      for (let m = hD * 60 + mD; m + D.rdv.duree_creneau_minutes <= hF * 60 + mF; m += D.rdv.duree_creneau_minutes) {
        const hhmm = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
        const iso = bruxellesVersUTC(jour, hhmm);
        if (new Date(iso).getTime() < limite) continue;
        if (hasard(iso) < 0.3 || st.pris.includes(iso)) continue; // déjà pris (simulé)
        out.push(iso);
      }
    }
    return out;
  },
  reserver(p) {
    if (!p.p_consentement) throw new ErreurApi("CONSENTEMENT_REQUIS");
    const st = lire();
    const jour = jourBruxelles(p.p_creneau);
    if (!this.creneaux(jour, jour).includes(p.p_creneau)) throw new ErreurApi("CRENEAU_INDISPONIBLE");
    const futurs = Object.values(st.dossiers).filter((x) => x.tel === p.p_telephone && new Date(x.creneau) > new Date());
    if (futurs.length >= 3) throw new ErreurApi("TROP_DE_RDV");
    const jeton = jetonAleatoire();
    const expire_le = new Date(Date.now() + D.depot.validite_lien_jours * 864e5).toISOString();
    const urgent = estUrgent({ courrier_delai: p.p_courrier_delai, courrier_anciennete: p.p_courrier_anciennete, courrier_recu_le: p.p_courrier_recu_le });
    const numero = "DP-" + String(1000 + Math.floor(Math.random() * 9000));
    st.pris.push(p.p_creneau);
    st.dossiers[jeton] = { prenom: p.p_prenom, demarche: p.p_demarche, langue: p.p_langue === "autre" ? D.langue : p.p_langue, expire_le, documents: [], tel: p.p_telephone, creneau: p.p_creneau };
    ecrire(st);
    return { numero, jeton, expire_le, urgent };
  },
  info(jeton) {
    const st = lire();
    // Liens de démonstration prêts à l'emploi (personnes fictives)
    const exemples = {
      "demo-nationalite-7Qx2Lm9VbT4kWc8RzN3pYa": { prenom: "Amina", demarche: "nationalite", jours: 12 },
      "demo-regularisation-K4vB9nE2sXq7Hd1MtLw6Zc": { prenom: "Yusuf", demarche: "regularisation", jours: 9 },
      "demo-expire-P8cN3rT6yJm1Ws5Gb9QeVd": { prenom: "Test", demarche: "autre", jours: -1 },
    };
    if (exemples[jeton] && !st.dossiers[jeton]) {
      const e = exemples[jeton];
      st.dossiers[jeton] = { prenom: e.prenom, demarche: e.demarche, langue: D.langue, expire_le: new Date(Date.now() + e.jours * 864e5).toISOString(), documents: [] };
      ecrire(st);
    }
    const d = st.dossiers[jeton];
    if (!d || new Date(d.expire_le) < new Date()) return null;
    return { prenom: d.prenom, demarche: d.demarche, langue: d.langue, expire_le: d.expire_le, documents: d.documents };
  },
  deposer(jeton, type, fichier) {
    const st = lire();
    const d = st.dossiers[jeton];
    if (!d || new Date(d.expire_le) < new Date()) throw new ErreurApi("LIEN_INVALIDE_OU_EXPIRE");
    if (d.documents.length >= D.depot.max_documents) throw new ErreurApi("TROP_DE_DOCUMENTS");
    const id = crypto.randomUUID();
    d.documents.push({ id, type, nom: fichier.name, depose_le: new Date().toISOString() }); // le fichier lui-même n'est PAS gardé
    ecrire(st);
    return id;
  },
  // --- Questionnaires fictifs -------------------------------------------
  infoForm(jeton) {
    const st = lire();
    st.formulaires ||= {};
    const exemples = {
      "demo-questions-Hn4Qw8LzR2vT6kYp9XbM3c": { prenom: "Amina", langue: "en", jours: 20, questions: [
        { fr: "Depuis quand vivez-vous en Belgique ?", traduit: "Since when have you been living in Belgium?" },
        { fr: "Avez-vous déjà introduit une demande de séjour ? Si oui, laquelle et quand ?", traduit: "Have you already applied for a residence permit? If so, which one and when?" },
        { fr: "Avez-vous un travail ou une promesse d'embauche ?", traduit: "Do you have a job or a job offer?" },
        { fr: "Vos enfants vont-ils à l'école en Belgique ?", traduit: "Do your children go to school in Belgium?" },
      ] },
      "demo-questions-expire-Vb7Kd2Mq9Lx4Rt8Wn1Pz": { prenom: "Test", langue: "fr", jours: -1, questions: [] },
    };
    if (exemples[jeton] && !st.formulaires[jeton]) {
      const e = exemples[jeton];
      st.formulaires[jeton] = { prenom: e.prenom, langue: e.langue, questions: e.questions, reponses: null, repondu_le: null, expire_le: new Date(Date.now() + e.jours * 864e5).toISOString(), fichiers: [] };
      ecrire(st);
    }
    const f = st.formulaires[jeton];
    if (!f || new Date(f.expire_le) < new Date()) return null;
    return { ...f };
  },
  repondre(jeton, reponses) {
    const st = lire();
    const f = st.formulaires?.[jeton];
    if (!f || new Date(f.expire_le) < new Date()) throw new ErreurApi("LIEN_INVALIDE_OU_EXPIRE");
    f.reponses = reponses; f.repondu_le = new Date().toISOString();
    ecrire(st);
    return f.repondu_le;
  },
  fichierForm(jeton, fichier) {
    const st = lire();
    const f = st.formulaires?.[jeton];
    if (!f || new Date(f.expire_le) < new Date()) throw new ErreurApi("LIEN_INVALIDE_OU_EXPIRE");
    if (f.fichiers.length >= D.questions.max_fichiers) throw new ErreurApi("TROP_DE_DOCUMENTS");
    f.fichiers.push({ nom: fichier.name, depose_le: new Date().toISOString() }); // le fichier lui-même n'est PAS gardé
    ecrire(st);
    return crypto.randomUUID();
  },
};
