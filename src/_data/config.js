// Lit les réglages et les listes de documents dans « contenu/ ».
const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const lire = (f) => yaml.load(fs.readFileSync(path.join(__dirname, "../../contenu", f), "utf8"));

module.exports = () => {
  const config = lire("config.yaml");
  config.documents = lire("documents.yaml");
  // Variante « test » : copie non référencée branchée sur la vraie base,
  // rendez-vous toujours marqués « test » (p_demo = true).
  if (process.env.DP_MODE === "reel") {
    config.mode_demo = false;
    config.marquer_comme_test = true;
    config.variante_test = true;
  }
  config.reseaux_actifs = Object.entries(config.asbl.reseaux || {})
    .filter(([, url]) => url)
    .map(([nom, url]) => ({ nom, url }));
  config.construit_le = new Date().toISOString();
  return config;
};
