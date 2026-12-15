// =====================================================================
// site.js : petits comportements communs à toutes les pages
// (panneaux langue et menu, mémoire de la langue, carte au clic)
// =====================================================================

const html = document.documentElement;

// --- Mémoriser la langue de la page (sur l'appareil uniquement) -------
try { localStorage.setItem("dp_langue", html.lang); } catch (e) { /* navigation privée */ }

// Sur la page de dépôt, changer de langue doit garder le lien personnel (#jeton)
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-langue]");
  if (!a || e.defaultPrevented) return;
  try { localStorage.setItem("dp_langue", a.dataset.langue); sessionStorage.setItem("dp_langue_choisie", "1"); } catch (x) {}
  if (location.hash && /\/(depot|rendez-vous|questions)\/?$/.test(a.pathname)) {
    e.preventDefault();
    location.href = a.href.split("#")[0] + location.hash;
  }
});

// --- Panneaux (langue, menu) --------------------------------------------
let dernierBouton = null;
function ouvrir(panneau, bouton) {
  dernierBouton = bouton;
  panneau.hidden = false;
  bouton?.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
  (panneau.querySelector("[aria-current]") || panneau.querySelector("a, button"))?.focus();
}
function fermer(panneau) {
  panneau.hidden = true;
  document.body.style.overflow = "";
  document.querySelectorAll(`[aria-controls="${panneau.id}"]`).forEach((b) => b.setAttribute("aria-expanded", "false"));
  dernierBouton?.focus();
}
document.querySelectorAll("[data-ouvre]").forEach((b) =>
  b.addEventListener("click", () => ouvrir(document.getElementById(b.dataset.ouvre), b))
);
document.querySelectorAll(".panneau").forEach((p) => {
  p.addEventListener("click", (e) => { if (e.target === p || e.target.closest("[data-ferme]")) fermer(p); });
  p.addEventListener("keydown", (e) => {
    if (e.key === "Escape") fermer(p);
    if (e.key === "Tab") { // garder le clavier dans le panneau
      const f = [...p.querySelectorAll("a, button")];
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  });
});

// --- Carte : chargée seulement au clic (vitesse et vie privée) --------
document.querySelectorAll("[data-carte]").forEach((bloc) => {
  bloc.querySelector("button")?.addEventListener("click", () => {
    const iframe = document.createElement("iframe");
    iframe.src = bloc.dataset.carte;
    iframe.title = "OpenStreetMap";
    iframe.loading = "lazy";
    iframe.referrerPolicy = "no-referrer";
    bloc.replaceChildren(iframe);
  });
});

// =====================================================================
// Animations douces (désactivées si l'appareil demande moins de mouvement)
// =====================================================================
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

// --- Apparition des blocs au défilement --------------------------------
const aReveler = document.querySelectorAll(".reveler, .reveler-groupe");
if (calme || !("IntersectionObserver" in window)) {
  aReveler.forEach((el) => el.classList.add("visible"));
} else {
  const obs = new IntersectionObserver((entrees) => {
    entrees.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("visible");
      obs.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  aReveler.forEach((el) => obs.observe(el));
}

// --- En-tête : ombre légère dès qu'on descend --------------------------
const entete = document.querySelector(".entete");
if (entete) {
  const maj = () => entete.classList.toggle("defile", scrollY > 8);
  addEventListener("scroll", maj, { passive: true });
  maj();
}

// --- « Bonjour » dans toutes les langues, à tour de rôle ---------------
const mots = [...document.querySelectorAll(".mots > span")];
if (mots.length) {
  let i = 0;
  mots[0].classList.add("actif");
  if (!calme) setInterval(() => {
    mots[i].classList.remove("actif");
    i = (i + 1) % mots.length;
    mots[i].classList.add("actif");
  }, 2200);
}

// --- Chiffres qui défilent jusqu'à leur valeur -------------------------
const compteurs = document.querySelectorAll("[data-compteur]");
if (compteurs.length && !calme && "IntersectionObserver" in window) {
  const fmt = new Intl.NumberFormat(document.documentElement.lang);
  const animer = (el) => {
    const fin = Number(el.dataset.compteur), debut = performance.now(), duree = 1400;
    const pas = (t) => {
      const p = Math.min(1, (t - debut) / duree);
      el.textContent = fmt.format(Math.round(fin * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  };
  const obsC = new IntersectionObserver((entrees) => {
    entrees.forEach((e) => { if (e.isIntersecting) { animer(e.target); obsC.unobserve(e.target); } });
  }, { threshold: 0.6 });
  compteurs.forEach((el) => { el.textContent = "0"; obsC.observe(el); });
}

// --- Nos services : ouvrir la démarche demandée dans l'adresse (#asile...) ---
function ouvrirService() {
  const id = decodeURIComponent(location.hash.slice(1));
  const art = id ? document.getElementById(id) : null;
  const det = art?.querySelector("details.service-details");
  if (det) det.open = true;
}
ouvrirService();
addEventListener("hashchange", ouvrirService);
