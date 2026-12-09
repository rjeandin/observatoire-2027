/* ==========================================================================
   Observatoire Présidentielle 2027 — Configuration du site
   Version : v1.5 (2026-12-08)

   Ce fichier ne contient AUCUNE donnée électorale : uniquement les réglages
   techniques et les valeurs d'affichage par défaut (couleur, position dans
   l'hémicycle) utilisées tant que la spreadsheet ne les fournit pas.
   Dès que les colonnes `couleur`, `nuance` et `spectre` sont remplies dans
   l'onglet Candidats, ce sont elles qui priment.
   ========================================================================== */

const APP_CONFIG = {
  VERSION: "v2.10",
  BUILD_DATE: "2026-12-08",

  // Web App Apps Script (déploiement public). Renvoie le JSON à jour avec ?format=json
  WEBAPP_URL: "https://script.google.com/macros/s/AKfycbw3sFGlK-jzK7BztFXPl8QtmJ2Pm_rDwo7bF6XdTRw3swlLSs2hVqCh9pZyX3WB_oj8Dw/exec",

  // Instantané versionné dans GitHub (rafraîchi automatiquement par .github/workflows/refresh-data.yml)
  SNAPSHOT_URL: "data/Export_Public.json",
  QUESTIONS_URL: "data/questions.json",

  // Délai maximal d'attente de la Web App (ms) avant de rester sur l'instantané
  WEBAPP_TIMEOUT_MS: 25000,

  // Paramètres de l'onglet Configuration qui ne doivent jamais être affichés publiquement
  PRIVATE_CONFIG_KEYS: ["admin_email"],

  // Sélection par défaut au premier chargement : tous les candidats déclarés (neutralité)
  DEFAULT_SELECTION: "declared",
  STORAGE_KEY: "obs2027.selection.v1"
};

/* --------------------------------------------------------------------------
   Grille des nuances politiques (codes utilisés par le ministère de l'Intérieur
   pour l'enregistrement des candidatures et la publication des résultats).
   L'ordre de cette liste fixe l'ordre gauche → droite de l'hémicycle.
   -------------------------------------------------------------------------- */
const NUANCES = [
  { code: "EXG", label: "Extrême gauche",          color: "#991b1b" },
  { code: "COM", label: "Parti communiste",        color: "#b91c1c" },
  { code: "FI",  label: "La France insoumise",     color: "#dc2626" },
  { code: "SOC", label: "Socialistes & apparentés", color: "#e11d48" },
  { code: "VEC", label: "Les Écologistes",         color: "#16a34a" },
  { code: "ECO", label: "Écologistes divers",      color: "#059669" },
  { code: "DVG", label: "Divers gauche",           color: "#9f1239" },
  { code: "DIV", label: "Divers / sans étiquette", color: "#7c3aed" },
  { code: "ENS", label: "Ensemble (Renaissance)",  color: "#f59e0b" },
  { code: "HOR", label: "Horizons",                color: "#0284c7" },
  { code: "LR",  label: "Les Républicains",        color: "#1d4ed8" },
  { code: "DVD", label: "Divers droite",           color: "#2563eb" },
  { code: "DSV", label: "Droite souverainiste",    color: "#4338ca" },
  { code: "REC", label: "Reconquête",              color: "#312e81" },
  { code: "RN",  label: "Rassemblement national",  color: "#1e3a8a" }
];

/* --------------------------------------------------------------------------
   Valeurs d'affichage PROVISOIRES par candidat (à reporter puis valider dans
   l'onglet Candidats : colonnes `couleur`, `nuance`, `spectre` 0 → 100).
   - couleur : reprise de la v1.4
   - nuance  : rattachement à la grille ci-dessus, déduit du parti déclaré
   - spectre : position dans l'hémicycle ; par défaut, ordre de la grille.
   -------------------------------------------------------------------------- */
const CANDIDATE_DEFAULTS = {
  cand_01: { color: "#1e3a8a", nuance: "RN"  },
  cand_02: { color: "#dc2626", nuance: "FI"  },
  cand_03: { color: "#0284c7", nuance: "HOR" },
  cand_04: { color: "#e11d48", nuance: "SOC" },
  cand_05: { color: "#2563eb", nuance: "DVD" },
  cand_06: { color: "#f59e0b", nuance: "ENS" },
  cand_07: { color: "#1d4ed8", nuance: "LR"  },
  cand_08: { color: "#312e81", nuance: "REC" },
  cand_09: { color: "#b91c1c", nuance: "COM" },
  cand_10: { color: "#0f766e", nuance: "DIV" },
  cand_11: { color: "#7c3aed", nuance: "DIV" },
  cand_12: { color: "#16a34a", nuance: "VEC" },
  cand_13: { color: "#64748b", nuance: "LR"  },
  cand_14: { color: "#9f1239", nuance: "DVG" },
  cand_15: { color: "#0369a1", nuance: "DVD" },
  cand_16: { color: "#4338ca", nuance: "DSV" },
  cand_17: { color: "#991b1b", nuance: "EXG" },
  cand_18: { color: "#b45309", nuance: "DSV" },
  cand_19: { color: "#059669", nuance: "ECO" },
  cand_20: { color: "#1e40af", nuance: "DSV" },
  cand_21: { color: "#0e7490", nuance: "DSV" }
};

const AXES_9_KEYS = ["Economie", "Ecologie", "Securite", "Europe", "Immigration", "Social", "Retraites", "Institutions", "Sante_Education"];
const AXES_9_LABELS = {
  Economie: "Économie (Intervention ← → Libéral)",
  Ecologie: "Écologie (Productivisme ← → Décroissance)",
  Securite: "Sécurité (Prévention ← → Fermeté)",
  Europe: "Europe (Souverainisme ← → Fédéralisme)",
  Immigration: "Immigration (Accueil ← → Restriction)",
  Social: "Social (Redistribution ← → Mérite/Travail)",
  Retraites: "Retraites (60 ans ← → 64+ ans)",
  Institutions: "Institutions (VIe Rép./RIC ← → Ve Rép.)",
  Sante_Education: "Santé & Éducation (Public ← → Autonomie)"
};
