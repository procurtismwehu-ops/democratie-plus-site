# De la maquette au vrai système

Ce qui est fait, et ce qui reste pour que les rendez-vous et les documents arrivent vraiment dans le logiciel interne de l'asbl.

## Déjà fait

- Le site complet en 4 langues, les 2 parcours cliquables de bout en bout.
- `src/assets/js/api.js` contient déjà le **branchement Supabase** décrit par Curtis : `creneaux_disponibles`, `reserver_rdv` (avec `p_demo`), `info_depot`, dépôt dans l'espace privé `depots` puis `enregistrer_document`. Codes de démarche et de documents alignés sur la base.
- Interrupteur `mode_demo` dans `contenu/config.yaml`.
- Copie de test `/essai/` reliée à la base, rendez-vous marqués « test ».

## Reste à faire, dans l'ordre

1. **Tester la copie `/essai/` avec la vraie base** (données inventées uniquement) : créneaux affichés, réservation, numéro DP, lien de dépôt, envoi d'une image de test et d'un PDF vide, puis vérifier que tout apparaît dans la page « Rendez-vous » du logiciel interne.
2. **Aligner les réglages** du site et de la base : jours fermés, congés, délai minimum (12 h), durée de validité des liens (14 jours affichés par le site en mode démo ; c'est la base qui fait foi en mode réel).
3. **Faire valider le contenu par l'asbl** (`A_VALIDER_PAR_ASBL.md`) et compléter les `[À compléter]`.
4. **Faire relire les traductions** (au moins l'arabe) et passer `relu: true`.
5. **E-mails de confirmation** (Brevo, offre gratuite, entreprise européenne) : à brancher côté base ou logiciel interne, jamais depuis le site (aucune clé secrète dans le site). Contenu : numéro, date, adresse, documents à apporter, lien de dépôt. Prévoir l'adresse d'expédition et le domaine.
6. **Ouverture officielle** (feu vert de Curtis après accord de l'asbl) :
   - `mode_demo: false` et `marquer_comme_test: false` dans `contenu/config.yaml` ;
   - supprimer l'étape « Copie de test » dans `.github/workflows/publier.yml` ;
   - retirer `noindex` (fichier `src/_includes/base.njk`) et `src/robots.njk` pour être trouvé sur Google ;
   - mettre à jour la page « Protection de vos données » avec les durées réelles.
7. **Nom de domaine** : le site actuel `democratie-plus.be` n'a pas été touché. Le jour venu, faire pointer le domaine vers GitHub Pages (réglage DNS chez le registraire + fichier `CNAME`). À décider avec l'asbl.

## Points de vigilance

- **Rien d'autre que la clé publique** dans le dépôt (il est public).
- Le site ne lit aucune table : il appelle seulement les 4 fonctions. Un document envoyé ne peut pas être retiré depuis le site (c'est voulu) ; la page le dit.
- La bibliothèque `supabase.js` (57 Ko compressés) n'est chargée que sur les pages de rendez-vous et de dépôt, et seulement en mode réel.
- Les photos HEIC des iPhone sont converties en JPEG par Safari ; sur un ordinateur sans Safari, un fichier HEIC est envoyé tel quel (accepté par la base).
