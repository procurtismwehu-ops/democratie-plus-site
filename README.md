# Site de l'asbl Démocratie Plus

Nouveau site de l'asbl Démocratie Plus (Saint-Josse-ten-Noode, Bruxelles), avec :

- la **prise de rendez-vous** en ligne (6 questions courtes, moins de 2 minutes) ;
- le **dépôt de documents** par un lien personnel et temporaire ;
- 4 langues : français, néerlandais, anglais, arabe (de droite à gauche).

> État : **maquette**. Le site publié est en mode démonstration : rien n'est enregistré.

## Les adresses

| Version | Adresse | Ce qu'elle fait |
|---|---|---|
| Maquette | `https://procurtismwehu-ops.github.io/democratie-plus-site/` | Tout est simulé dans le téléphone. Bandeau jaune « Mode démonstration ». |
| Copie de test | `https://procurtismwehu-ops.github.io/democratie-plus-site/essai/` | Reliée à la vraie base. Chaque rendez-vous est marqué « test ». Bandeau bleu. Uniquement des données inventées. |

Liens de démonstration pour la page de dépôt (maquette uniquement), visibles sur la page « Envoyer mes documents » ouverte sans lien.

---

## Modifier le site sans être développeur

**Tout ce qui se modifie est dans le dossier `contenu/`.** On ne touche à rien d'autre.

Méthode, directement sur github.com :

1. Ouvrir le fichier (par exemple `contenu/config.yaml`).
2. Cliquer sur le **crayon** (« Edit this file ») en haut à droite.
3. Modifier **uniquement le texte après les deux-points**, en gardant les guillemets.
4. Cliquer sur **Commit changes**.
5. Attendre 2 minutes : le site se reconstruit et se met à jour tout seul (onglet « Actions » pour suivre).

Si une erreur s'affiche dans « Actions » (croix rouge), c'est presque toujours un guillemet oublié ou une indentation (espaces au début de la ligne) qui a bougé. Annuler la dernière modification avec le bouton « Revert » ou la corriger.

### Les fichiers

| Fichier | Ce qu'on y change |
|---|---|
| `contenu/config.yaml` | Adresse, téléphones, e-mail, horaires, durée des créneaux, jours fermés, congés, durée de validité des liens de dépôt, taille maximale des fichiers, langues, mode démonstration. |
| `contenu/documents.yaml` | Les listes de documents par démarche (avec les 4 langues côte à côte). |
| `contenu/traductions/fr.yaml` | Tous les textes du site en français (la référence). |
| `contenu/traductions/nl.yaml`, `en.yaml`, `ar.yaml` | Les mêmes textes dans les autres langues. |
| `contenu/evenements.yaml` | Les prochains évènements (vide = « Pas d'évènement prévu »). |

### Changer un texte

Ouvrir `contenu/traductions/fr.yaml`, chercher la phrase (touche Ctrl+F ou Cmd+F), la modifier. Faire de même dans les autres langues. Un texte qui manque dans une langue s'affiche en français.

Les mots entre accolades, comme `{prenom}` ou `{demarche}`, sont remplacés automatiquement : il faut les garder.

### Changer les horaires ou les créneaux

Dans `contenu/config.yaml`, rubriques `horaires` et `rendez_vous`.
Attention : quand le site est relié à la base, c'est **la base** qui décide des créneaux libres. Il faut alors changer le réglage aux deux endroits (demander à Curtis pour la base).

### Fermer des jours (fériés, congés)

Dans `contenu/config.yaml` : ajouter une ligne `- "AAAA-MM-JJ"` sous `jours_fermes`, ou une période `- { du: "2027-07-20", au: "2027-08-16" }` sous `periodes_fermees`.

### Modifier une liste de documents

Dans `contenu/documents.yaml`. Chaque document a un code (`id`) envoyé au logiciel interne : **ne pas changer un code existant**. Pour en ajouter un, copier un bloc de 5 lignes, donner un nouveau code (minuscules et `_`), puis écrire le texte dans chaque langue.

### Ajouter une langue (turc, espagnol, roumain, dari, pachto, tigrinya…)

1. Copier `contenu/traductions/fr.yaml` sous le nouveau code, par exemple `tr.yaml`.
2. Traduire les textes et mettre `relu: false` tant qu'un humain ne l'a pas relu.
3. Dans `contenu/config.yaml`, rubrique `langues`, ajouter une ligne :
   `- { code: tr, nom: "Türkçe", sens: ltr, voix: "tr-TR" }`
   Pour une langue qui s'écrit de droite à gauche (persan, pachto) : `sens: rtl`.
4. Dans `contenu/documents.yaml`, ajouter la ligne de la langue à chaque document (sinon le français s'affiche).

### Passer du mode démonstration au vrai site

Dans `contenu/config.yaml` : `mode_demo: false`. Ne le faire **qu'avec le feu vert de Curtis**, après validation par l'asbl.
`marquer_comme_test: true` marque encore les rendez-vous « test » ; le passer à `false` le jour de l'ouverture officielle.

---

## Pour les développeurs

- Générateur : [Eleventy 3](https://www.11ty.dev/), une page HTML par langue (`/fr/`, `/ar/`…). Pas de framework côté navigateur.
- `npm ci` puis `npm run apercu` (aperçu local) ou `npm run construire`.
- Variables : `DP_PREFIXE` (chemin de publication), `DP_MODE=reel` (variante reliée à la base, rendez-vous marqués test).
- Publication : `.github/workflows/publier.yml` (GitHub Pages, source « GitHub Actions »).

| Dossier | Contenu |
|---|---|
| `src/pages/` | Les 9 pages (une fois par langue). |
| `src/_includes/` | Gabarit commun, pictogrammes, illustration. |
| `src/assets/js/api.js` | **Seul fichier qui envoie ou reçoit des données.** Mode démo (simulation locale) ou base Supabase (4 fonctions : `creneaux_disponibles`, `reserver_rdv`, `info_depot`, `enregistrer_document`). |
| `src/assets/js/rdv.js`, `depot.js` | Les deux parcours. |
| `src/assets/js/outils.js` | Dates en heure de Bruxelles, synthèse vocale « Écouter ». |
| `src/assets/vendor/supabase.js` | Bibliothèque supabase-js v2 (licence MIT), chargée seulement en mode réel. |

Règles :
- Seule la clé **publique** Supabase figure dans `contenu/config.yaml`. Aucune autre clé ne doit jamais entrer dans ce dépôt.
- Aucune donnée personnelle dans les adresses (le jeton de dépôt est après le `#`), dans le code, dans le dépôt ou dans la console.
- Aucun cookie, aucun outil de suivi, aucune police ou script chargé depuis un autre serveur. La carte OpenStreetMap ne se charge qu'au clic.
- Données d'exemple uniquement fictives (« Amina Test », « 0470 00 00 00 »).

Voir aussi `A_VALIDER_PAR_ASBL.md` et `SUITE.md`.
