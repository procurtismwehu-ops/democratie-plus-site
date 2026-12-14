// Charge les traductions (contenu/traductions/*.yaml).
// Un texte absent d'une langue est remplacé par le texte français.
const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const dossier = path.join(__dirname, "../../contenu/traductions");

function fusion(base, langue) {
  if (typeof base !== "object" || base === null) return langue ?? base;
  const out = Array.isArray(base) ? [] : {};
  for (const k of Object.keys(base)) out[k] = fusion(base[k], langue ? langue[k] : undefined);
  if (langue && typeof langue === "object") for (const k of Object.keys(langue)) if (!(k in out)) out[k] = langue[k];
  return out;
}

module.exports = () => {
  const fr = yaml.load(fs.readFileSync(path.join(dossier, "fr.yaml"), "utf8"));
  const T = {};
  for (const f of fs.readdirSync(dossier)) {
    if (!f.endsWith(".yaml")) continue;
    const code = f.replace(".yaml", "");
    T[code] = fusion(fr, yaml.load(fs.readFileSync(path.join(dossier, f), "utf8")));
  }
  return T;
};
