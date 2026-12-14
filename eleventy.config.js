// Configuration d'Eleventy (le générateur qui fabrique le site).
// Pas besoin d'y toucher pour modifier les textes : tout est dans « contenu/ ».
const yaml = require("js-yaml");
const { HtmlBasePlugin } = require("@11ty/eleventy");

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addWatchTarget("contenu/");

  // Remplace {prenom}, {email}... dans un texte
  eleventyConfig.addFilter("remplir", (texte, valeurs) =>
    String(texte || "").replace(/\{(\w+)\}/g, (m, k) => (valeurs && k in valeurs ? valeurs[k] : m))
  );
  // Met en évidence les [À compléter] pour qu'ils sautent aux yeux
  eleventyConfig.addFilter("marquer", (texte) =>
    String(texte || "").replace(/\[([^\]]+)\]/g, '<mark class="a-completer">[$1]</mark>')
  );
  // Écrit une heure "14:00" à la façon de chaque langue
  eleventyConfig.addFilter("heure", (hhmm, langue) => {
    const [h, m] = String(hhmm).split(":").map(Number);
    if (langue === "fr") return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
    if (langue === "nl") return m ? `${h}.${String(m).padStart(2, "0")} u` : `${h} u`;
    return `${h}:${String(m).padStart(2, "0")}`;
  });
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    pathPrefix: process.env.DP_PREFIXE || "/",
    templateFormats: ["njk", "html"],
    htmlTemplateEngine: "njk",
  };
};
