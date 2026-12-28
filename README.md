# Observatoire Présidentielle 2027

Site de suivi **factuel** de l'élection présidentielle française de 2027 : candidats, programmes, sondages publiés, parrainages, situation judiciaire, sources. Chaque donnée provient de la base `BDD_Candidats_2027` et renvoie à sa source.

Site public : https://rjeandin.github.io/observatoire-2027/

## Architecture (v2.28 — site et Apps Script)

```
Google Sheets  BDD_Candidats_2027  (base de données, saisie manuelle + scripts)
      │
      ▼
Apps Script  apps-script/Code.gs  (v2.28)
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
  assets/js/questions.js   « Mon choix » : questionnaire (rapide / complet) et classement
  assets/js/revue.js       « Mon choix » : départager fiche par fiche
  assets/js/alliances.js   alliances, ralliements et retraits (v2.17)
  assets/js/outils.js      recherche globale, nouveautés, lien de partage (v2.16)
  assets/js/fiche-avis.js  fiche candidat : « Mon avis & mes votes » (v2.14)
  assets/js/indicateurs.js « Positions en bref » (marqueurs, mini-fiches, grille)
  assets/js/axes.js        « Grands axes » (carte, radar, ★ vous)
  assets/js/parrainages.js parrainages validés + promesses annoncées
  assets/js/patrimoine.js  patrimoine déclaré (graphique)
  assets/js/kpis.js, ux.js, mobile.js, calendrier.js, propositions.js  chiffres clés, infobulles, smartphone, calendrier, propositions
  data/questions.json      instantané de secours de la banque de questions
  data/parrainages_declares.json  repli des promesses de parrainage
  data/patrimoine_declares.json   repli du patrimoine déclaré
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
| Site (index.html + assets) | v2.28 | 2026-12-28 |
| Apps Script (Code.gs) | v2.28 | 2026-12-28 |

**Un seul numéro de version** depuis v2.13 : le site (`assets/js/config.js` → `APP_CONFIG.VERSION`, `index.html`, paramètres `?v=` des scripts) et l'Apps Script (`APP_CONFIG.VERSION` dans `Code.gs`, renvoyé par la Web App dans `meta.version` et affiché dans le menu de la feuille) portent le même numéro. Toute livraison de l'un ou de l'autre prend le numéro suivant, commun aux deux. Utiliser ce numéro comme description lors de « Gérer les déploiements → Nouvelle version ».

### v2.28 (2026-12-28)
- Nouveau statut `Candidature annoncée` (colonne `statut_candidature` de l'onglet Candidats) : la personne a dit qu'elle serait candidate sans s'être déclarée officiellement. Elle reste comparée partout, porte une pastille « candidature annoncée, non officialisée », et n'est pas comptée parmi les déclarés.
- Xavier Bertrand passe à ce statut : « Je le serai », le 27/08/2026, mais « le moment n'est pas venu » ; en décembre la presse le dit « pas encore officiellement candidat ». La base compte donc 37 déclarés, comme franceinfo.
- Site de Teddy Riner nommé (« La France qu'on veut »).

### v2.27 (2026-12-28)
- Sites des partis et des candidats affichés avec un nom lisible (« Rassemblement national », « Campagne de G. Attal »…) et signalés « source partisane » (pastille ◆ orangée), liste `PARTY_SOURCES` dans `assets/js/icons.js`. Les domaines dont le propriétaire n'est pas établi restent affichés tels quels.
- Noms ajoutés pour les instituts, institutions et médias manquants (Commission des sondages, Odoxa, CNCCFP, Commission européenne…).
- Légende dans la charte de neutralité (page Méthode).

### v2.26 (2026-12-28)
- Logo original (urne et bulletin tricolore, `assets/img/logo.svg`), aussi utilisé comme icône d'onglet du navigateur.
- Icônes Lucide (licence ISC) intégrées en sprite dans `index.html` ; `assets/js/icons.js` remplace les émojis en tête des onglets, titres et boutons par l'icône équivalente (même rendu sur iPhone, Android et Windows). Les émojis d'avis restent.
- Icône de thème sur chaque question (Économie, Retraites, Social…).
- Nom du média ou de l'institution affiché à côté de chaque lien « source » (franceinfo, iFRAP, LCP…), sans image ni service tiers.

### v2.25 (2026-12-28)
- Mon choix : mode **🎯 Express (5 questions)** — Smic (Q04), regroupement familial (Q22), Ukraine (Q27), nucléaire (Q12), nombre de fonctionnaires (Q50).
  Choisies par recherche exhaustive sur les positions sourcées : chacun des 10 principaux candidats est positionné sur au moins 3 des 5 (seuil du calcul), et 40 des 45 duels entre eux sont départagés. Liste dans `EXPRESS_IDS` (`assets/js/questions.js`), complétée par le mode rapide si une question manque.

### v2.24 (2026-12-26)
- Questions remaniées après analyse (couverture et différenciation) :
  - nouvelles : Q49 réponse pénale (fusion de Q16 peines planchers et Q17 prisons), Q50 nombre de fonctionnaires, Q51 salaire net (cotisations ou salaires bruts), Q52 encadrement des loyers, Q53 quotas SRU, Q54 service national ;
  - retirées (`actif = non`) : Q16, Q17, Q34 tenue unique, Q35 salaires des enseignants, Q36 autoroutes, Q46-Q48 condition animale (passées dans Autres_Propositions).
- 44 positions sourcées sur les nouvelles questions (comparateur iFRAP et sources déjà saisies).
- Axes : Q49 dans « Justice pénale », Q50 dans « Rôle de l'État » ; marqueurs « Fonctionnaires » et « Réponse pénale ».
- Tendances devenues positions exactes retirées (Le Pen, Mélenchon, Glucksmann, Attal, Zemmour sur la justice ; Retailleau sur l'État).

### v2.23 (2026-12-26) — Tendances et propositions hors questionnaire
- 9 nouvelles questions, une notion chacune, pour des positions sourcées qui n'entraient dans aucune question : Q40 pouvoirs des collectivités, Q41 voile dans l'espace public, Q42 article 49.3, Q43 nombre de parlementaires, Q44 licenciements économiques, Q45 gratuité des transports, Q46 élevage intensif, Q47 chasse, Q48 corrida. Q42 rejoint l'axe Institutions, Q44 l'axe Rôle de l'État.
- Onglet « Tendances » : un sens sur un grand axe sans option précise (ex. « plus de démocratie directe » → Institutions : Changer). Affichée sur la fiche et sous l'axe concerné (jamais placée sur l'échelle) ; compte pour moitié dans le % de « Mon choix », uniquement sans position précise du candidat sur cet axe, avec le détail du calcul.
- Onglet « Autres_Propositions » : mesures sourcées hors questionnaire (ex. « CDI universel »), affichées sur la fiche et comptées sur les cartes, hors calcul.
- Repli : data/tendances.json et data/autres_propositions.json tant que l'Apps Script v2.24 n'est pas redéployé.

### v2.22 (2026-12-26) — Navigation et mise en page
- Smartphone : les deux tableaux trop larges (« Positions en bref », 5 600 px ; détail des Grands axes, ~3 500 px) deviennent une liste par question, candidats regroupés par position. La recherche de la page Programmes, réduite à un carré vide sur mobile, retrouve sa largeur. Grilles de cartes sans largeur minimale fixe (iPhone SE).
- Menu : libellés courts (Candidats, Programmes, Sondages, Transparence, Presse, Calendrier, Méthode), toutes les rubriques visibles dès 1 280 px, infobulle sur chaque rubrique, « Candidats » avant « Programmes », compteurs retirés.
- Bouton « Retour » du navigateur : revient à la rubrique précédente ; changer de rubrique ramène en haut de la page.
- En-tête non collé (seul le menu reste en haut) ; statut sur une ligne. Le contenu commence ~130 px plus haut.
- Barre de sélection repliée par défaut (une ligne) et masquée sur Accueil, Calendrier et Méthode, qu'elle ne filtre pas.
- Chiffres clés Sondages : « Collecte non ouverte » au lieu de « 0 parrainage validé ».

### v2.21 (2026-12-26) — Audit critique du site
**Contenu**
- Dates du scrutin avancées par l'Élysée le 23/12/2026 : 1er tour le 11 avril, 2nd tour le 25 avril 2027 (LCP). Configuration `date_tour_1` / `date_tour_2` mises à jour (compte à rebours, silence électoral) ; calendrier recalculé : décret au plus tard le 31/01, inscription et fin des parrainages le 05/03, liste officielle au plus tard le 19/03, campagne officielle le 29/03, outre-mer les 10 et 24/04, fin de mandat le 13/05. Retrait de Marine Tondelier ajouté ; Jean Lassalle retiré des « pressentis » (il est candidat).
- Fausse alerte « ralliement possible » sur Gabriel Attal (titre d'analyse « ralliement ou désistement ») rejetée ; la détection ignore désormais les titres hypothétiques (Apps Script).
- Parrainages : « 0 validés » remplacé par « Collecte non ouverte » ou le nombre annoncé tant que la collecte n'a pas commencé.
- Programme absent : mention explicite au lieu d'un encadré vide.
**Fond**
- 20 candidats déclarés sur 38 n'ont encore aucune position sourcée : avertissement dans « Mon choix » (ils ne peuvent pas être classés) et nombre de positions sur chaque carte candidat.
**UX**
- Fil « Déclarations & presse » : 30 entrées à la fois, groupées par jour, compteur ; la phrase répétée « recueillie automatiquement » est retirée (la page faisait 90 000 px).
- Débordements horizontaux sur mobile corrigés (sélecteurs, formulaire, cartes de méthode) : les pages Sondages, Presse et Méthode se dézoomaient.
- Photos : les initiales s'affichent pendant le chargement ou si la photo est indisponible (plus de rond gris vide).
- Vocabulaire interne retiré (noms d'onglets de la feuille dans les titres et textes) ; paramètres techniques repliés.
- Tableaux repliés : résumé par colonne (min–max avec unité, répartition des valeurs, période couverte) au lieu de la liste des en-têtes.
- Apps Script : filtre des titres hypothétiques (à redéployer).

### v2.20 (2026-12-20) — Candidats : liste complétée
- France 2 / franceinfo recensent 37 candidats déclarés (« 37 candidats au 18/12/2026 »). Comparaison nom par nom : 9 manquaient dans la base et ont été ajoutés (cand_33 à cand_41) : Augustin Billetdoux, Juan Branco, Joël Chevé, Christian Collovati, Clara Egger, Jean Lassalle, Jean-François Legendre, Philippe Petit, Serge Tinland. Seules les informations de la fiche franceinfo sont saisies (parti, âge, métier, mandats).
- Xavier Bertrand reste « Déclaré » dans la base mais n'apparaît pas dans la liste franceinfo (ni candidat ni retiré) : à vérifier.
- Onglet Configuration : `candidats_recenses_presse` (+ `_source`, `_url`, `_date`). La carte « Candidats suivis » de l'accueil affiche ce décompte de référence à côté du nombre suivi par la base, avec l'explication de l'écart au survol.
- « Depuis votre dernière visite » signale les nouveaux candidats suivis, avec un bouton « Les ajouter à ma sélection » (une sélection mémorisée ne s'étend pas d'elle-même).
- Apps Script : numéro seulement.

### v2.19 (2026-12-16) — Apps Script (site : numéro seulement)
- `detecterChangementsStatut` : le sujet du verbe (« retire sa candidature »…) est cherché parmi tous les candidats, retirés compris ; un candidat déjà retiré est écarté seulement ensuite. Corrige la fausse alerte de la 1re exécution : « … soutenir Jean-Luc Mélenchon ; Marine Tondelier retire sa candidature » avait été attribué à Jean-Luc Mélenchon (alerte rejetée dans la feuille).

### v2.18 (2026-12-16) — site et Apps Script
- **Pourquoi le retrait de Marine Tondelier n'était pas affiché** : le statut d'un candidat (`Candidats.statut_candidature`) n'était modifié qu'à la main. La veille presse avait bien récupéré « Marine Tondelier se rallie à Jean-Luc Mélenchon pour la présidentielle » (13/12/2026), mais aucune règle ne transformait un article en alerte ; et `toutMettreAJour` n'avait pas de déclencheur automatique.
- Apps Script `detecterChangementsStatut` (étape de `toutMettreAJour`, et menu n° 9) : analyse les titres de la veille presse des 60 derniers jours ; « X se rallie / retire sa candidature / renonce à… / ne sera pas candidat / ralliement de X » crée une ligne « À vérifier » dans l'onglet `Alertes_Statut` et un courriel à `admin_email`. Formulations négatives ou hypothétiques ignorées (« ne renonce pas », « va-t-il », « pourrait », « envisage », « ? »). Sur la revue de presse actuelle : 3 alertes, toutes sur Marine Tondelier, aucune fausse alerte.
- Décision dans la colonne `decision` : « Confirmer le retrait » → statut « Retiré » appliqué automatiquement ; « Confirmer (ralliement saisi dans Alliances) » ; « Rejeter » → l'alerte disparaît du site.
- Site : l'alerte est visible aussitôt, comme « signalé par la presse — à vérifier » (fiche, mini-fiche, cartes, accueil), jamais comme un fait.
- Menu « ⏰ Activer la mise à jour automatique (toutes les 3 h) » : installe le déclencheur de `toutMettreAJour`.

### v2.17 (2026-12-16) — site et Apps Script
- Nouvel onglet `Alliances` dans la feuille : `alliance_id, type (Retrait au profit de / Ralliement / Accord de coalition / Soutien / Retrait sans soutien / Rupture), candidat_id, partenaire_id, partis, date_annonce, date_validation, statut (Annoncé / Validé / Effectif / Rompu), description, citation_exacte, source_url, date_source, citation_2, source_url_2, date_saisie`. Une ligne n'est exportée que si elle a un `source_url`.
- Site (`assets/js/alliances.js`) : bloc « 🤝 Alliances, ralliements et retraits » en haut de la fiche des deux candidats concernés, ligne dans la mini-fiche au survol et sur les cartes « Fiches candidats », chronologie sur l'accueil. Repli `data/alliances.json` tant que le script n'est pas redéployé.
- Données : Marine Tondelier passe en « Retiré » (retrait au profit de Jean-Luc Mélenchon, accord validé par 67 % des militants écologistes le 13/12/2026, franceinfo) ; retrait de François Ruffin sans consigne (21/11/2026) tracé.

### v2.16 (2026-12-16) — site et Apps Script
- 🔍 Recherche globale (bouton dans l'en-tête ou touche « / ») : candidats, positions sourcées avec citation, questions, programmes, revue de presse (`assets/js/outils.js`).
- 🆕 « Depuis votre dernière visite » sur l'accueil : nouvelles positions sourcées, nouveaux sondages, nouveaux articles depuis votre dernier passage (mémorisé dans le navigateur ; bouton « Marquer comme vu »).
- 🔗 « Lien de partage » dans Mon choix : un lien qui contient vos réponses et avis (rien n'est envoyé à un serveur) ; à l'ouverture, confirmation avant de remplacer les choix de la personne.
- Apps Script : `synchroniserProgrammesEtStressTest` ne recopie plus le résumé judiciaire du candidat dans `analyse_juridique`.
- Données : colonne `analyse_juridique` du StressTest nettoyée pour les 21 candidats ; mentions HATVP non sourcées retirées pour Attal et Retailleau.

### v2.15 (2026-12-11) — site (Apps Script : numéro seulement)
- Fiche candidat : le lien « Référence ↗ » de la situation judiciaire n'est plus affiché quand la ligne n'a pas de source.
- Données (feuille) : fiche David Lisnard corrigée (programme : retraite à 65 ans et 80 Md€ / 200 Md€ d'économies, comme dans les sources ; lien du programme ; mention HATVP non sourcée retirée ; onglets Propositions et StressTest_Juridique alignés).

### v2.14 (2026-12-09) — site (Apps Script : numéro seulement)
- Fiche candidat : nouvel onglet « ❤️ Mon avis & mes votes » (`assets/js/fiche-avis.js`). Avis sur le candidat (choisi ou calculé), vote sur chaque question où il a une position sourcée (sa position 📍, votre vote ✔, accord / désaccord), avis 😠…😍 sur chacune de ses positions et sur les points clés de son programme. Mêmes données que « Mon choix » (localStorage), synchronisées dans les deux sens.
- Bandeau « ❤️ Mon avis » en haut de chaque onglet de la fiche ; avis affiché sur les cartes de « Fiches candidats ».
- Tableaux repliés : le bouton « Afficher le tableau / Réduire » est au-dessus du tableau.
- Apps Script : aucun changement fonctionnel, `VERSION` passe à v2.14 (alignement).

### v2.13 (2026-12-09) — site et Apps Script
- Numéro de version commun au site et à l'Apps Script (l'Apps Script passe de v1.92 à v2.13).
- Bouton candidat unique partout (même forme que la légende de l'hémicycle, à la couleur du candidat) ; survol = même mini-fiche partout (enrichie : âge, métier, mandats, alerte judiciaire, parrainages annoncés, patrimoine, positions en bref) ; clic = fiche complète.
- Fiches candidats : survol = mini-fiche ; « Positions en bref » placé au-dessus des fiches, en-têtes en boutons candidats.
- Tableaux repliés : cartes de résumé (et non plus les premières lignes).
- Situation judiciaire : condamnation ou procédure en cours signalée en rouge (fiches, tableau, comparateur, mini-fiche).
- Patrimoine déclaré : graphique (onglet Équipes & transparence) et rubrique de la fiche. Apps Script : colonnes `patrimoine_montant_eur`, `patrimoine_nature`, `patrimoine_date`, `patrimoine_contexte`, `patrimoine_citation`, `patrimoine_source_url` de l'onglet `Candidats`, exportées dans `patrimoine` ; repli `data/patrimoine_declares.json`.
- Mon choix : sauvegarder / restaurer / tout effacer toujours visibles ; podium aussi dans « Candidats les plus proches ».

### Apps Script v1.92 (2026-12-09)
- Veille presse : les directs (« DIRECT », « EN DIRECT », « LIVE ») dont le titre ne nomme pas le candidat sont écartés (ils traitent de plusieurs candidats et étaient rattachés au mauvais).
- Numéro de version affiché partout (menu, rapport de mise à jour) à partir de `APP_CONFIG.VERSION`.

### Apps Script v1.91 (2026-12-09)
- Onglet `Parrainages` : colonnes `promesses_annoncees`, `promesses_qui`, `promesses_citation`, `promesses_source_url`, `promesses_date` (chiffres annoncés par les candidats ou leurs équipes, avec citation exacte et source).
- JSON : champ `parrainagesAnnonce` par candidat (`null` si aucun chiffre sourcé).
- Onglet `Configuration` : `parrainages_total_elus` (+ `_citation`, `_source_url`, `_date`, `_note`), publiés dans le JSON.
- `url_parrainages_datagouv` et `url_arcom_datagouv` vidées : les anciennes adresses renvoyaient 404 et aucun jeu 2027 n'existe encore sur data.gouv.fr (vérifié le 09/12/2026). À remplir dès la publication du jeu des parrainages 2027 par le Conseil constitutionnel (février 2027).

### Apps Script v1.9 (2026-12-08)
- Sécurité du formulaire « Signaler une erreur » : textes jamais interprétés comme formules, longueurs limitées, limite d'envois, `update_feature_status` protégé par jeton.

### Site v2.12 (2026-12-09)
- Promesses de parrainage lues dans la feuille (champ `parrainagesAnnonce`), total des élus dans `Configuration` ; `data/parrainages_declares.json` sert de repli.

### Site v2.3 à v2.11 (2026-12-08 / 09)
- v2.11 : page d'accueil (« Par où commencer » + hémicycle) ; parcours « Mon choix » (trouver + départager) ; « Grands axes » calculés à partir des positions sourcées (axes explicités, radar pour tous les candidats, ★ vous) ; chiffres clés par page, repliables ; parrainages annoncés sourcés ; infobulles explicatives ; tableaux repliables ; page « Équipes & transparence ».
- v2.10 : positions inconnues affichées (fiche, revue, grille, mode éclairé).
- v2.9 : sens des propositions (ex. retraite : plus tôt / 64 ans / plus tard).
- v2.8 : « Positions en bref » (13 marqueurs, mini-fiches, grille comparative) ; questions Q06/Q14/Q35 séparées (Q36–Q39).
- v2.7 : parcours en étapes, export des choix horodaté.
- v2.4 à v2.6 : revue fiche par fiche (avis candidat / positions / programme, podium, classement modifiable), questionnaire rapide ou complet, export/import des choix, avis gradués.
- v2.3 : sondages réels par institut, 2nd tour, 11 candidats ajoutés, onglet « Calendrier & voter ».
- v2.2 : « Mon match » (vote perso ou mode éclairé), onglet « Fiches candidats », chiffrages recalculés ; v2.2.2 politique CSP.
- v2.1 : affichage smartphone.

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
