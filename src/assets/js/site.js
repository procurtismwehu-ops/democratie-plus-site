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
  if (location.hash && /\/(depot|rendez-vous)\/?$/.test(a.pathname)) {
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
