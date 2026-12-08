# Observatoire Présidentielle 2027

Site de suivi **factuel** de l'élection présidentielle française de 2027 : candidats, programmes, sondages publiés, parrainages, situation judiciaire, sources. Chaque donnée provient de la base `BDD_Candidats_2027` et renvoie à sa source.

Site public : https://rjeandin.github.io/observatoire-2027/

## Architecture (v2.0)

```
Google Sheets  BDD_Candidats_2027  (base de données, saisie manuelle + scripts)
      │
      ▼
Apps Script  apps-script/Code.gs  (v1.8)
  • menu « Observatoire 2027 » : synchronisations + génération du JSON
  • Web App  …/exec?format=json   → données à jour (JSON ou JSONP)
      │
      ├──► GitHub Actions (toutes les heures) → data/Export_Public.json
      │
      ▼
GitHub Pages  (ce dépôt)
  index.html               structure de la page, sans données (≈ 22 Ko au lieu de 281 Ko)
  assets/css/app.css       styles
  assets/js/config.js      réglages : URL Web App, grille des nuances, couleurs par défaut
  assets/js/utils.js       fonctions communes (échappement HTML, dates en heure de Paris…)
  assets/js/data.js        chargement : instantané puis Web App, barre de progression
  assets/js/selection.js   barre de sélection globale + mini-fiche
  assets/js/hemicycle.js   hémicycle 5 arcs
  assets/js/app.js         rendu des onglets
  data/Export_Public.json  instantané des données
```

Au chargement, le site affiche immédiatement `data/Export_Public.json`, puis interroge la Web App ; si elle répond avec des données plus récentes, la page se met à jour. Le bouton **↻ Actualiser** relance l'interrogation de la Web App.

## Mettre à jour les données

1. Modifier la spreadsheet `BDD_Candidats_2027`.
2. Menu **🗳️ Observatoire 2027 → Tout mettre à jour + Générer JSON** (ou attendre le déclencheur).
3. Le site lit la Web App en direct ; l'instantané GitHub est rafraîchi dans l'heure (ou tout de suite : onglet *Actions* → *Rafraîchir les données* → *Run workflow*).

## Colonnes d'affichage (onglet Candidats)

| Colonne   | Rôle | Si vide |
|-----------|------|---------|
| `nuance`  | code de la grille des nuances (EXG, COM, FI, SOC, VEC, ECO, DVG, DIV, ENS, HOR, LR, DVD, DSV, REC, RN) | valeur provisoire de `assets/js/config.js` |
| `couleur` | couleur `#rrggbb` du candidat | valeur provisoire de `assets/js/config.js` |
| `spectre` | position gauche → droite dans l'hémicycle (0 à 100) | ordre de la grille des nuances |

Le menu **🎨 Ajouter les colonnes d'affichage** crée ces colonnes et pré-remplit `nuance` / `couleur` avec les valeurs provisoires, à vérifier.

## Versions

| Composant | Version | Date |
|-----------|---------|------|
| Site (index.html + assets) | v2.0 | 2026-12-08 |
| Apps Script (Code.gs) | v1.8 | 2026-12-08 |

### Site v2.0 — Questions & Mon match
- Nouvel onglet **Questions & Mon match** : 35 questions sur 9 thèmes (onglet `Questions`), options ordonnées, rappel neutre de l'enjeu, « sans avis », importance 1 à 3 ; réponses gardées dans le navigateur uniquement.
- Classement de proximité calculé sur les seules **positions sourcées** (onglet `Positions`, `source_url` obligatoire) ; couverture affichée ; pas de score sous 3 questions comparables ; détail « pourquoi » question par question avec citation et lien.
- Matrice questions × candidats sélectionnés (teinte unique), questions les plus clivantes (dispersion), tableau des mesures (onglet `Mesures`) avec statut de vérification.
- `data/questions.json` : instantané de secours de la banque tant que la Web App n'exporte pas encore les questions.
- Réglage de la taille du texte (A− / A / A+, 87,5 % à 140 %), mémorisé dans le navigateur.
- Hémicycle plus contrasté : fond et arcs pleins, pastilles hors sélection à 55 % avec contour gris, pastilles plus grandes, initiales sur toutes les pastilles.

### Site v1.6 — neutralité
- Charte de neutralité publiée (onglet Méthodologie).
- Suppression des notes internes : score éco /10, verdict d'audit, risque de censure, étiquette « Polémique » automatique, projection de 2nd tour.
- Ordre des candidats tiré au sort par défaut ; sélection par défaut = tous les déclarés.
- « Non renseigné » au lieu de 0 (assiduité, temps de parole).
- Tableau de complétude des sources par candidat ; indicateur « sources précises ».
- Formulaire « Signaler une erreur » (enregistré dans Demandes_Features).
- Radar 9 axes et boussole signalés comme cotations d'analystes.

### Apps Script v1.8
- Lit les nouveaux onglets `Questions`, `Positions`, `Mesures`, `Evaluations` et les ajoute au JSON (`questions`, `positions`, `mesures`, `evaluations`).
- Une position n'est publiée que si elle a une `source_url` et un `position_index` dans l'échelle de la question ; la colonne `saisi_par` n'est jamais publiée.
- Menu « ❓ Vérifier la banque de questions » : liste les lignes de `Positions` qui ne seraient pas publiées.

### Apps Script v1.7
- Veille presse : type « Veille presse » (plus de classement par mots-clés) ; StressTest sans niveau de risque calculé ; statut de candidature jamais déduit ; notes internes retirées du JSON public.

### Site v1.5.1
- Photos Wikimedia chargées en miniatures (les originaux sont refusés, HTTP 429).

### Site v1.5
- Code séparé des données (la page ne contient plus la base intégrée).
- Menu : barre de défilement visible, flèches ‹ ›, molette de la souris.
- Barre de sélection globale (Top 8 / Tous / Aucun, tri, tiroir dépliable), appliquée à tous les onglets et au comparateur, mémorisée dans le navigateur.
- Hémicycle 5 arcs avec mini-fiche au survol, ouverture de la fiche au clic, filtre par nuance.
- Barre de progression et indication de la source des données affichées.
- Sécurité : échappement HTML des textes externes (titres RSS…), liens limités à http(s).
- Dates affichées en heure de Paris (fin du décalage d'un jour).
