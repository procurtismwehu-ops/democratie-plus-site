# À valider par l'asbl

Tout ce que l'équipe (et en particulier le père de Loucas) doit confirmer, corriger ou compléter avant la mise en ligne. Chaque point indique **le fichier où faire la correction** (voir le README pour la méthode).

Rien n'a été inventé sur l'asbl : là où une information manquait, le site affiche `[À compléter par l'asbl]` surligné en jaune.

## 1. Informations à fournir

| Point | Où ça s'affiche | Fichier |
|---|---|---|
| Numéro d'entreprise (BCE) | Mentions légales, page « Protection de vos données » | `contenu/traductions/*.yaml` (`mentions.editeur_texte`, `donnees.s1_texte`) |
| Siège social de l'asbl (si différent de la rue des Deux Églises) | Mentions légales | idem |
| Durée de conservation des demandes en ligne (en jours) | Page « Protection de vos données » | `donnees.s5_texte` |
| Durée de conservation des dossiers d'accompagnement | Page « Protection de vos données » | `donnees.s5_texte` |
| Rapports d'activités (le site actuel en propose 2022 à 2025) : les reprendre ? | Qui sommes-nous | `qui.rapports_texte` |
| Liens des réseaux sociaux (vides sur le site actuel, donc cachés) | Pied de page | `contenu/config.yaml` (`reseaux`) |
| Logos des 3 partenaires du site actuel : noms et accord pour les afficher | Non repris pour l'instant | à décider |
| Congés de fin d'année : la fermeture du 24 décembre au 3 janvier est un **exemple** | Créneaux de rendez-vous | `contenu/config.yaml` (`periodes_fermees`) et la base |
| Fête de l'Iris (8 mai, Région bruxelloise) : fermé ce jour-là ? | Créneaux | idem |

## 2. Faits à confirmer

- **Ancienneté** : le site actuel dit « plus de 20 ans » sur l'accueil et « plus de 30 ans » sur « Qui sommes-nous ». Le nouveau site dit partout **« plus de 30 ans »**.
- **Adresse e-mail** affichée : `democratie-plus@hotmail.com` (celle du site actuel). Est-ce bien l'adresse à afficher ?
- **Langues parlées** par l'équipe : la FAQ dit seulement « plusieurs langues ». Donner la liste permettrait d'être plus précis (et d'ajouter ces langues au site).
- **Logo** : redessiné en vectoriel (net sur tous les écrans) à partir du fichier du site actuel, en noir. Le logo actuel n'a pas d'accent vert : le vert du site (`#76b82a`, repris de l'ancien menu) sert seulement de couleur d'action.
- Le **numéro de téléphone principal** utilisé pour le bouton « Appeler » est le 02 350 45 80.

## 3. Le parcours de rendez-vous (questions posées)

Le père de Loucas peut lire cette liste et dire « oui » ou « je change ça ».

1. **Langue** (seulement si la personne n'en a pas encore choisi une).
2. **Pour quelle démarche venez-vous ?** Nationalité belge / Régularisation de séjour / Visa ou regroupement familial / Asile ou protection internationale / Autre demande ou je ne sais pas.
3. **Avez-vous reçu une lettre avec un délai ?** (refus, ordre de quitter le territoire, convocation) Oui / Non / Je ne sais pas.
   Si oui : **quand ?** Moins d'une semaine / 1 à 2 semaines / 2 à 4 semaines / Plus d'un mois / Je ne sais pas, ou une date.
   Si la lettre date de **moins de 4 semaines** : message « Votre situation peut être urgente. Appelez-nous ou venez dès demain matin à la permanence » + bouton Appeler. La réservation reste possible et la demande est marquée **urgente**.
4. **Avez-vous déjà une démarche en cours ?** Oui / Non / Je ne sais pas.
5. **Comment vous joindre ?** Prénom (obligatoire, pas de nom de famille), téléphone (obligatoire) + case WhatsApp, e-mail (facultatif), langue préférée pour le rendez-vous.
6. **Choix du jour et de l'heure** : du lundi au vendredi, 14 h, 14 h 30, 15 h.
7. **Vérification + case de consentement** (non cochée au départ).
8. **Confirmation** : numéro de rendez-vous (ex. DP-4827), date, heure, adresse, itinéraire, documents à apporter, ajout à l'agenda, lien personnel pour envoyer les documents.

Jamais demandé avant le rendez-vous : nationalité, numéro national, adresse, santé, religion.

À trancher :
- Le message d'urgence dit « un délai de 30 jours, parfois moins ». Formulation juste pour l'équipe ?
- Combien de rendez-vous en même temps par créneau (1 aujourd'hui) ?
- Faut-il un SMS ou un e-mail de rappel la veille ? (pas prévu : coût)

## 4. Listes de documents (indicatives)

Fichier : `contenu/documents.yaml`. Affichées sur la page de dépôt, les fiches services et la confirmation, avec la mention « Liste indicative, à valider par l'asbl ».

- **Toutes les démarches** : passeport ou document d'identité ; titre de séjour ou carte actuelle s'il y en a un ; toutes les lettres de l'Office des étrangers, de la commune ou du CCE.
- **Nationalité** : acte de naissance ; preuves de résidence légale ; preuves d'intégration (diplôme, formation, travail, cours de langue) ; preuves de participation économique.
- **Régularisation** : preuves de présence en Belgique dans le temps ; preuves d'intégration (attestations, cours, bénévolat, témoignages) ; documents médicaux si la demande est liée à la santé ; décisions et lettres reçues.
- **Visa ou regroupement familial** : acte de mariage ou de naissance prouvant le lien familial ; preuves de revenus de la personne en Belgique ; bail ou preuve de logement ; assurance maladie.
- **Asile ou protection internationale** : annexe ou attestation de demande ; convocations et décisions du CGRA ; tout document qui appuie le récit.
- **Autre** : tout document lié à la demande.

## 5. Textes réécrits à relire

Les textes du site actuel ont été raccourcis et simplifiés, sans rien ajouter sur l'asbl. À relire en priorité :

- Accueil : titre « Nous vous aidons dans vos démarches en Belgique » et les 3 engagements (gratuit, plusieurs langues, confidentiel).
- Nos services : le « Pour qui ? » de chaque démarche (nouveau, déduit du site actuel).
- Qui sommes-nous : histoire, vision, 4 axes, engagements (version courte de la page actuelle).
- Évènements : les 4 types d'évènements (repris du site actuel).
- FAQ : 4 questions reprises + 4 nouvelles (lettre avec délai, venir accompagné, garantie de résultat, annulation).
- Protection de vos données : toute la page.
- Mentions légales : toute la page.

## 6. Traductions à faire relire

Toutes les traductions ont été faites une fois pour toutes (pas de traduction automatique dans la page). Elles sont marquées `relu: false` en haut de chaque fichier jusqu'à relecture par une personne de la langue.

| Langue | Fichier | Points d'attention |
|---|---|---|
| Néerlandais | `nl.yaml` | Termes officiels : « Dienst Vreemdelingenzaken », « RVV », « CGVS », « rijksregisternummer ». |
| Anglais | `en.yaml` | Peu de risque. |
| Arabe | `ar.yaml` | Arabe standard moderne simple. ⚠ À vérifier par un arabophone : le vocabulaire administratif (« مسطرة اللجوء » pour la procédure d'asile, « لمّ الشمل العائلي », « بطاقة الإقامة »). |

## 7. Pour plus tard

- Langues suivantes conseillées selon le public : turc, espagnol, portugais, russe, roumain, dari ou persan, pachto, tigrinya, peul, lingala, swahili (voir README pour en ajouter une).
- Photos : aucune photo de personne réelle n'est utilisée. Si l'asbl souhaite montrer ses locaux ou son équipe, fournir des photos avec l'accord des personnes.
