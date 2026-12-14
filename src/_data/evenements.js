const fs = require("fs"), path = require("path"), yaml = require("js-yaml");
module.exports = () => (yaml.load(fs.readFileSync(path.join(__dirname, "../../contenu/evenements.yaml"), "utf8")) || {}).evenements || [];
