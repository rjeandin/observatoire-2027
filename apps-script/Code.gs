/**
 * OBSERVATOIRE PRÉSIDENTIELLE 2027 — ORCHESTRATEUR COMPLET v2.28
 * Synchronisation des 23 onglets (BDD_Candidats_2027) + Export_Public.json + Web App (JSON / JSONP / POST)
 *
 * Numérotation : depuis v2.13, le script porte le même numéro de version que le site
 * (index.html, assets/js/config.js, README.md). Un changement de l'un ou de l'autre = nouveau numéro commun.
 *
 * Historique :
*  v2.28 (2026-12-28) — numéro aligné sur le site (statut « Candidature annoncée » accepté tel quel ; code inchangé).
*  v2.27 (2026-12-28) — numéro aligné sur le site (noms des sources partisanes ; code inchangé).
*  v2.26 (2026-12-28) — numéro aligné sur le site (logo et icônes ; code inchangé).
*  v2.25 (2026-12-28) — numéro aligné sur le site (mode Express du questionnaire ; code inchangé).
*  v2.24 (2026-12-26) — numéro aligné sur le site (questions remaniées dans la feuille ; code inchangé).
 *  v2.23 (2026-12-26) — export des onglets Tendances et Autres_Propositions (citation exacte et source obligatoires).
 *  v2.22 (2026-12-26) — numéro seulement (site : navigation et mise en page).
 *  v2.21 (2026-12-26) — detecterChangementsStatut : titres hypothétiques ou d'analyse ignorés (« DÉCRYPTAGE … ralliement ou désistement de X »).
 *  v2.20 (2026-12-20) — numéro seulement (site : 9 candidats ajoutés, décompte de référence presse).
 *  v2.19 (2026-12-16) — detecterChangementsStatut : le sujet du verbe est cherché parmi tous les candidats, retirés compris (corrige une fausse alerte sur Jean-Luc Mélenchon)
 *  v2.18 (2026-12-16) — detecterChangementsStatut : retraits / ralliements détectés dans la veille presse → onglet Alertes_Statut (« À vérifier », courriel à admin_email), décisions appliquées automatiquement (Confirmer le retrait → statut Retiré) ; export alertesStatut ; installerMiseAJourAuto (toutes les 3 h)
 *  v2.17 (2026-12-16) — export de l'onglet Alliances (alliances, ralliements, retraits ; citation exacte et source obligatoires)
 *  v2.16 (2026-12-16) — StressTest_Juridique : la colonne analyse_juridique ne recopie plus le résumé judiciaire du candidat (sans rapport avec la mesure)
 *  v2.15 (2026-12-11) — aucun changement fonctionnel (numéro aligné sur le site v2.15)
 *  v2.14 (2026-12-09) — aucun changement fonctionnel (numéro aligné sur le site v2.14 : avis et votes dans la fiche candidat)
 *  v2.13 (2026-12-09) — patrimoine déclaré (accompagne le site v2.13 ; numéro aligné sur le site)
 *    - onglet Candidats : colonnes patrimoine_montant_eur, patrimoine_nature, patrimoine_date,
 *      patrimoine_contexte, patrimoine_citation, patrimoine_source_url (déclaration publique HATVP / JO)
 *    - JSON : champ patrimoine par candidat (null si aucun montant sourcé)
 *  v1.92 (2026-12-09) — veille presse (accompagne le site v2.12)
 *    - les directs (« DIRECT », « EN DIRECT », « LIVE ») dont le titre ne nomme pas le candidat sont
 *      écartés : ils traitent de plusieurs candidats et étaient rattachés au mauvais
 *    - numéro de version affiché partout (menu, rapport de mise à jour) à partir de APP_CONFIG.VERSION
 *  v1.91 (2026-12-09) — promesses de parrainage (accompagne le site v2.12)
 *    - onglet Parrainages : colonnes promesses_annoncees, promesses_qui, promesses_citation,
 *      promesses_source_url, promesses_date (chiffres annoncés par les candidats, avec citation et source)
 *    - JSON : champ parrainagesAnnonce par candidat (null si aucun chiffre sourcé)
 *    - onglet Configuration : parrainages_total_elus (+ _citation, _source_url, _date, _note), publiés
 *    - url_parrainages_datagouv et url_arcom_datagouv vidées : les anciennes adresses renvoyaient 404 et
 *      aucun jeu 2027 n'existe encore sur data.gouv.fr (étapes sautées tant que la case est vide)
 *  v1.9 (2026-12-08) — sécurité du formulaire « Signaler une erreur » (doPost)
 *    - textes neutralisés : un texte commençant par = + - @ est enregistré comme texte, jamais comme formule
 *    - longueurs limitées, caractères de contrôle retirés
 *    - limite d'envois : 5 par 10 min par contenu identique, 30 par heure au total (CacheService)
 *    - « update_feature_status » exige le jeton ADMIN_TOKEN (Propriétés du script) ; sans jeton : refusé
 *    - plus de régénération de l'export à chaque envoi (l'export planifié s'en charge)
 *    - JSON public : seules les demandes modérées (statut différent de « En attente ») sont publiées
 *  v1.8 (2026-12-08) — banque de questions (accompagne le site v2.0)
 *    - nouveaux onglets lus : Questions, Positions, Mesures, Evaluations
 *    - JSON : questions (actives), positions (sourcées uniquement), mesures, evaluations
 *    - JSON public : colonne saisi_par jamais publiée
 *    - menu : « Vérifier la banque de questions » (positions sans source, index hors échelle)
 *  v1.7 (2026-12-08) — neutralité (accompagne le site v1.6)
 *    - veille presse : type « Veille presse » au lieu d'un classement Polémique/Déclaration par mots-clés
 *    - StressTest : plus de niveau de risque calculé par mots-clés (colonne laissée vide = non évalué)
 *    - Candidats : plus de statut « Déclaré » inscrit par défaut dans une cellule vide
 *    - JSON public : retrait des notes internes (score éco, verdict d'audit, risque de censure)
 *  v1.6 (2026-12-08) — accompagne le site v1.5 (GitHub Pages, fichiers séparés)
 *    - JSON : ajout des champs color / nuance (colonnes `couleur`, `nuance` de l'onglet Candidats)
 *    - JSON : dates converties en jj Paris (yyyy-MM-dd) au lieu d'UTC (fin du décalage d'un jour)
 *    - JSON public : retrait des données personnelles (admin_email, auteur_email des demandes)
 *    - parseFirstNumber_ : une cellule convertie en date par Sheets (ex. « 2.1 ») n'est plus lue comme un nombre
 *    - doGet sans paramètre : renvoie vers le site GitHub Pages (la page n'est plus servie par Apps Script)
 *    - menu : « Ajouter les colonnes d'affichage (nuance, couleur, spectre) »
 *  v1.5 — orchestrateur des 19 onglets + Export_Public.json
 */

const APP_CONFIG = {
  SPREADSHEET_NAME: 'BDD_Candidats_2027',
  FOLDER_NAME: 'Observatoire_Presidentielle_2027',
  JSON_FILENAME: 'Export_Public.json',
  PROJECT_NAME: 'Observatoire Présidentielle 2027',
  VERSION: 'v2.28',
  SITE_URL: 'https://rjeandin.github.io/observatoire-2027/',
  // Paramètres de l'onglet Configuration jamais publiés dans le JSON public
  PRIVATE_CONFIG_KEYS: ['admin_email'],
  // Colonnes jamais publiées (données personnelles)
  PRIVATE_FIELDS: ['auteur_email', 'saisi_par'],
  // v1.9 : limites du formulaire public
  POST_MAX_PER_HOUR: 30,
  POST_MAX_LEN: { categorie: 60, titre: 140, description: 2000, auteur_email: 120 },
  // Statut d'une demande non encore relue : jamais publiée
  FEATURE_PENDING: 'En attente'
};

/**
 * Ajoute un menu d'administration directement dans Google Sheets
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🗳️ Observatoire 2027 (' + APP_CONFIG.VERSION + ')')
    .addItem('🔄 Tout mettre à jour + Générer JSON', 'toutMettreAJour')
    .addSeparator()
    .addItem('1. Synchroniser Candidats & Arcom', 'synchroniserCandidats')
    .addItem('2. Synchroniser Sondages (T1 & T2)', 'synchroniserSondages')
    .addItem('3. Synchroniser Parrainages (CC)', 'synchroniserParrainages')
    .addItem('4. Synchroniser Actus & Polémiques (RSS)', 'synchroniserActus')
    .addItem('5. Recalculer Axes Étendus (depuis Marqueurs)', 'recalculerAxesEtendus')
    .addItem('6. Recalculer Audit Budgétaire & Qualité Éco', 'recalculerAuditEtQualiteEco')
    .addItem('7. Synchroniser Programmes & StressTest Juridique', 'synchroniserProgrammesEtStressTest')
    .addItem('8. Vérifier Judiciaire, Équipes & Référentiels', 'verifierReferentielsEtChangelog')
    .addItem('9. Détecter retraits & ralliements (+ appliquer les décisions)', 'detecterChangementsStatut')
    .addSeparator()
    .addItem('⏰ Activer la mise à jour automatique (toutes les 3 h)', 'installerMiseAJourAuto')
    .addSeparator()
    .addItem('📦 Générer uniquement Export_Public.json', 'genererExportJSON')
    .addSeparator()
    .addItem('🎨 Ajouter les colonnes d\'affichage (nuance, couleur, spectre)', 'ajouterColonnesAffichage')
    .addItem('❓ Vérifier la banque de questions', 'verifierBanqueQuestions')
    .addToUi();
}

/**
 * Alias de compatibilité avec les déclencheurs existants et appels frontend
 */
function syncTout() {
  return toutMettreAJour();
}

function getObservatoireData() {
  const ss = getSpreadsheet_();
  return buildObservatoirePayload_(ss);
}

function exportAllObservatoireData() {
  return genererExportJSON();
}

/**
 * FONCTION MAÎTRE : Exécute la mise à jour complète des 19 onglets et régénère Export_Public.json
 */
function toutMettreAJour() {
  const ss = getSpreadsheet_();
  const rapport = [];
  const startTime = new Date();

  const etapes = [
    { nom: 'Candidats & Arcom', fn: () => synchroniserCandidats(ss) },
    { nom: 'Sondages T1 & T2', fn: () => synchroniserSondages(ss) },
    { nom: 'Parrainages CC', fn: () => synchroniserParrainages(ss) },
    { nom: 'Actus & Polémiques RSS', fn: () => synchroniserActus(ss) },
    { nom: 'Statuts : retraits & ralliements', fn: () => detecterChangementsStatut(ss) },
    { nom: 'Axes Étendus', fn: () => recalculerAxesEtendus(ss) },
    { nom: 'Audit Budgétaire & Qualité Éco', fn: () => recalculerAuditEtQualiteEco(ss) },
    { nom: 'Programmes & StressTest Juridique', fn: () => synchroniserProgrammesEtStressTest(ss) },
    { nom: 'Judiciaire, Équipes & Référentiels', fn: () => verifierReferentielsEtChangelog(ss) },
    { nom: 'Silence Électoral', fn: () => verifierSilenceElectoral(ss) }
  ];

  etapes.forEach(etape => {
    try {
      const res = etape.fn();
      rapport.push(`✅ ${etape.nom} : ${res || 'OK'}`);
    } catch (err) {
      Logger.log(`Erreur [${etape.nom}] : ${err.message}`);
      rapport.push(`⚠️ ${etape.nom} : ${err.message}`);
    }
  });

  // Horodatage dans l'onglet Configuration
  const nowStr = Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM/yyyy HH:mm:ss');
  updateConfig_(ss, 'derniere_maj', nowStr);

  // Génération obligatoire du nouveau Export_Public.json
  const jsonInfo = genererExportJSON(ss);
  rapport.push(`📦 JSON généré : ${jsonInfo.fileName} (${jsonInfo.candidatesCount} candidats)`);

  const dureeSec = ((new Date() - startTime) / 1000).toFixed(1);
  const resume = `Mise à jour ${APP_CONFIG.VERSION} terminée en ${dureeSec}s :\n` + rapport.join('\n');
  Logger.log(resume);

  try {
    SpreadsheetApp.getUi().alert('Observatoire 2027 (' + APP_CONFIG.VERSION + ') — Synchronisation complète', resume, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    // Exécution via déclencheur automatique (sans UI active)
  }

  return { ok: true, dureeSec, rapport, json: jsonInfo };
}

/**
 * 1. ONGLET CANDIDATS : Synchronise les temps de parole Arcom et vérifie les champs clés
 */
function synchroniserCandidats(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const cfg = getConfigMap_(ss);
  const sheet = ss.getSheetByName('Candidats');
  if (!sheet) return 'Onglet Candidats absent';

  const range = sheet.getDataRange();
  const data = range.getValues();
  if (data.length < 2) return 'Aucun candidat';

  const headers = data[0].map(h => String(h).trim());
  const idxNom = headers.indexOf('nom');
  const idxArcom = headers.indexOf('arcom_temps_parole_min');
  const idxStatut = headers.indexOf('statut_candidature');
  if (idxNom === -1) return 'Colonne "nom" introuvable';

  let updated = 0;
  let arcomNormText = '';

  if (cfg.url_arcom_datagouv) {
    try {
      const resp = UrlFetchApp.fetch(cfg.url_arcom_datagouv, { muteHttpExceptions: true });
      if (resp.getResponseCode() === 200) {
        arcomNormText = normalizeText_(resp.getContentText());
      }
    } catch (e) {
      Logger.log('Flux Arcom non joignable : ' + e.message);
    }
  }

  for (let i = 1; i < data.length; i++) {
    const nom = String(data[i][idxNom] || '').trim();
    if (!nom) continue;

    // v1.7 : le statut de candidature n'est jamais déduit ; une cellule vide reste vide (« non renseigné »)

    if (arcomNormText && idxArcom !== -1) {
      const normNom = normalizeText_(nom);
      const regex = new RegExp(escapeRegex_(normNom) + '[^0-9]{0,40}([0-9]{1,4})\\s*(min|minutes)', 'i');
      const match = arcomNormText.match(regex);
      if (match && match[1]) {
        const newVal = `${match[1]} min`;
        if (data[i][idxArcom] !== newVal) {
          data[i][idxArcom] = newVal;
          updated++;
        }
      }
    }
  }

  if (updated > 0) {
    range.setValues(data);
  }

  return `${data.length - 1} candidats vérifiés (${updated} maj)`;
}

/**
 * 2. ONGLETS SONDAGES & SONDAGES_TOUR2 : Met à jour les dates/sources et structure T1/T2
 */
function synchroniserSondages(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const s1 = ss.getSheetByName('Sondages');
  const s2 = ss.getSheetByName('Sondages_Tour2');
  if (!s1) return 'Onglet Sondages absent';

  const range1 = s1.getDataRange();
  const data1 = range1.getValues();
  if (data1.length < 2) return '0 ligne T1';

  const headers1 = data1[0].map(h => String(h).trim());
  const idxNotice = headers1.indexOf('notice_commission_url');
  let fixes = 0;

  if (idxNotice !== -1) {
    for (let i = 1; i < data1.length; i++) {
      if (data1[i][0] && !data1[i][idxNotice]) {
        data1[i][idxNotice] = 'https://www.commission-des-sondages.fr';
        fixes++;
      }
    }
  }

  if (fixes > 0) {
    range1.setValues(data1);
  }

  const countT2 = s2 ? Math.max(0, s2.getLastRow() - 1) : 0;
  return `${Math.max(0, data1.length - 1)} lignes T1 vérifiées (${fixes} complétées), ${countT2} duels T2`;
}

/**
 * 3. ONGLET PARRAINAGES : Synchronise avec le flux Conseil Constitutionnel / data.gouv.fr
 */
function synchroniserParrainages(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const cfg = getConfigMap_(ss);
  const sheet = ss.getSheetByName('Parrainages');
  const candSheet = ss.getSheetByName('Candidats');
  if (!sheet || !candSheet) return 'Onglet Parrainages ou Candidats absent';

  const candNomById = {};
  const cData = candSheet.getDataRange().getValues();
  const cHeaders = cData[0].map(h => String(h).trim());
  const cIdxId = cHeaders.indexOf('id');
  const cIdxNom = cHeaders.indexOf('nom');

  for (let i = 1; i < cData.length; i++) {
    if (cData[i][cIdxId]) {
      candNomById[String(cData[i][cIdxId]).trim()] = normalizeText_(cData[i][cIdxNom]);
    }
  }

  let apiRecords = null;
  if (cfg.url_parrainages_datagouv) {
    try {
      const resp = UrlFetchApp.fetch(cfg.url_parrainages_datagouv, { muteHttpExceptions: true });
      if (resp.getResponseCode() === 200) {
        const parsed = JSON.parse(resp.getContentText());
        apiRecords = Array.isArray(parsed) ? parsed : (parsed.data || parsed.records || null);
      }
    } catch (e) {
      Logger.log('Flux Parrainages indisponible : ' + e.message);
    }
  }

  const range = sheet.getDataRange();
  const pData = range.getValues();
  if (pData.length < 2) return 'Aucune ligne dans Parrainages';

  const headers = pData[0].map(h => String(h).trim());
  const idxId = headers.indexOf('candidat_id');
  const idxValides = headers.indexOf('parrainages_valides_cc');
  const idxStatut = headers.indexOf('statut_seuil_500');
  const idxDate = headers.indexOf('date_maj');
  const today = Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd');

  let updated = 0;
  for (let i = 1; i < pData.length; i++) {
    const cid = String(pData[i][idxId] || '').trim();
    if (!cid) continue;

    if (apiRecords && candNomById[cid] && idxValides !== -1) {
      const normNom = candNomById[cid];
      const matches = apiRecords.filter(rec => normalizeText_(JSON.stringify(rec)).includes(normNom));
      if (matches.length > 0) {
        const explicitTotal = matches[0].total || matches[0].parrainages || matches[0].count;
        pData[i][idxValides] = explicitTotal !== undefined ? Number(explicitTotal) : matches.length;
      }
    }

    const valides = Number(pData[i][idxValides]) || 0;
    if (idxStatut !== -1) {
      if (valides >= 500) {
        pData[i][idxStatut] = 'Seuil de 500 atteint (Qualifié)';
      } else if (!pData[i][idxStatut]) {
        pData[i][idxStatut] = `En cours (${valides}/500)`;
      }
    }
    if (idxDate !== -1) {
      pData[i][idxDate] = today;
    }
    updated++;
  }

  if (updated > 0) {
    range.setValues(pData);
  }

  return `${updated} candidats actualisés (API data.gouv : ${apiRecords ? 'connectée' : 'en attente ouverture collecte'})`;
}

/**
 * 4. ONGLET POLEMIQUES_DECLARATIONS : Veille automatique Google News RSS par candidat
 */
function synchroniserActus(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const candSheet = ss.getSheetByName('Candidats');
  const polSheet = ss.getSheetByName('Polemiques_Declarations');
  if (!candSheet || !polSheet) return 'Onglet manquant';

  const candidats = getSheetData_(ss, 'Candidats').filter(c => c.statut_candidature !== 'Retiré');
  const existing = polSheet.getDataRange().getValues();
  const existingKeys = new Set();
  const existingUrls = new Set();

  for (let i = 1; i < existing.length; i++) {
    existingKeys.add(normalizeText_(existing[i][0] + '|' + existing[i][3]));
    if (existing[i][6]) existingUrls.add(String(existing[i][6]).trim());
  }

  const newRows = [];
  candidats.forEach(cand => {
    if (!cand.nom) return;
    try {
      const query = encodeURIComponent(`"${cand.nom}" présidentielle 2027`);
      const rssUrl = `https://news.google.com/rss/search?q=${query}&hl=fr&gl=FR&ceid=FR:fr`;
      const resp = UrlFetchApp.fetch(rssUrl, { muteHttpExceptions: true });
      if (resp.getResponseCode() !== 200) return;

      const xml = XmlService.parse(resp.getContentText());
      const channel = xml.getRootElement().getChild('channel');
      if (!channel) return;
      const items = channel.getChildren('item').slice(0, 2);

      items.forEach(item => {
        const parsed = parseGoogleNewsItem_(item);
        const key = normalizeText_(cand.id + '|' + parsed.titre);
        // v2.12 : écarter les directs (« DIRECT », « EN DIRECT », « LIVE ») dont le TITRE ne nomme
        // pas le candidat : ils traitent de plusieurs candidats et l'article serait rattaché au
        // mauvais. Un article ordinaire est gardé (la recherche porte déjà sur le nom exact).
        const titreNorm = normalizeText_(parsed.titre);
        const nomFamille = normalizeText_(String(cand.nom).trim().split(/\s+/).slice(1).join(' ') || cand.nom).replace(/^(de|du|d) /, '');
        const estDirect = /^(en )?direct\b|^live\b/.test(titreNorm);
        if (estDirect && !(' ' + titreNorm + ' ').includes(' ' + nomFamille + ' ')) return;
        if (!existingKeys.has(key) && !existingUrls.has(parsed.url) && parsed.titre) {
          existingKeys.add(key);
          if (parsed.url) existingUrls.add(parsed.url);

          // v1.7 : origine factuelle, pas de qualification par mots-clés
          const typeActu = 'Veille presse';
          newRows.push([
            cand.id,
            typeActu,
            parsed.date,
            parsed.titre,
            'Actualité recueillie automatiquement via veille presse.',
            parsed.source || 'Presse nationale',
            parsed.url
          ]);
        }
      });
      Utilities.sleep(200);
    } catch (e) {
      Logger.log(`RSS erreur pour ${cand.nom} : ${e.message}`);
    }
  });

  if (newRows.length > 0) {
    polSheet.getRange(polSheet.getLastRow() + 1, 1, newRows.length, 7).setValues(newRows);
  }
  return `${newRows.length} nouvelles actualités ajoutées`;
}

/**
 * 5. ONGLETS AXES_MARQUEURS -> AXES_ETENDUS : Calcule les moyennes pondérées par axe
 */
function recalculerAxesEtendus(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const marqueurs = getSheetData_(ss, 'Axes_Marqueurs');
  const sheetEtendus = ss.getSheetByName('Axes_Etendus');
  if (!sheetEtendus) return 'Onglet Axes_Etendus absent';

  const range = sheetEtendus.getDataRange();
  const data = range.getValues();
  if (data.length < 2) return 'Aucune ligne dans Axes_Etendus';
  const headers = data[0].map(h => String(h).trim());

  const agg = {};
  marqueurs.forEach(m => {
    const cid = String(m.candidat_id || '').trim();
    const axeNorm = normalizeText_(m.axe);
    if (!cid || !axeNorm) return;

    const s1 = parseFirstNumber_(m.score_analyste_1);
    const s2 = parseFirstNumber_(m.score_analyste_2);
    const poids = parseFirstNumber_(m.poids) || 1;
    if (s1 === null && s2 === null) return;

    const moy = (s1 !== null && s2 !== null) ? (s1 + s2) / 2 : (s1 !== null ? s1 : s2);
    if (!agg[cid]) agg[cid] = {};
    if (!agg[cid][axeNorm]) agg[cid][axeNorm] = { sum: 0, weight: 0 };
    agg[cid][axeNorm].sum += moy * poids;
    agg[cid][axeNorm].weight += poids;
  });

  let updatedCells = 0;
  for (let r = 1; r < data.length; r++) {
    const cid = String(data[r][0] || '').trim();
    if (!cid || !agg[cid]) continue;

    for (let c = 1; c < headers.length; c++) {
      const colNorm = normalizeText_(headers[c]);
      if (agg[cid][colNorm] && agg[cid][colNorm].weight > 0) {
        const val = Math.round((agg[cid][colNorm].sum / agg[cid][colNorm].weight) * 10) / 10;
        if (data[r][c] !== val) {
          data[r][c] = val;
          updatedCells++;
        }
      }
    }
  }

  if (updatedCells > 0) {
    range.setValues(data);
  }

  return `${updatedCells} scores d'axes recalculés depuis Axes_Marqueurs`;
}

/**
 * 6. ONGLETS AUDIT_BUDGETAIRE + BENCHMARKS_MACROS -> QUALITE_ECONOMIQUE
 */
function recalculerAuditEtQualiteEco(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const auditSheet = ss.getSheetByName('Audit_Budgetaire');
  const qualiteSheet = ss.getSheetByName('Qualite_Economique');
  const benchmarks = getSheetData_(ss, 'Benchmarks_Macros');
  if (!auditSheet || !qualiteSheet) return 'Onglets budgétaires absents';

  const benchCroiss = benchmarks.find(b => b.code === 'UE_CROISS');
  const refCroissanceUE = benchCroiss ? (parseFirstNumber_(benchCroiss.valeur_reference) || 1.2) : 1.2;

  const aRange = auditSheet.getDataRange();
  const aData = aRange.getValues();
  const aHeaders = aData[0].map(h => String(h).trim());
  const idxDep = aHeaders.indexOf('depenses_nouvelles_md_an');
  const idxRec = aHeaders.indexOf('recettes_fiscales_md_an');
  const idxEco = aHeaders.indexOf('economies_documentees_md_an');
  const idxGain = aHeaders.indexOf('gains_hypothetiques_md_an');
  const idxSolde = aHeaders.indexOf('solde_net_annuel_md');
  const idxCroiss = aHeaders.indexOf('hypothese_croissance_pct');

  const croissanceParCand = {};
  let auditUpdated = 0;

  for (let i = 1; i < aData.length; i++) {
    const cid = String(aData[i][0] || '').trim();
    if (!cid) continue;

    const dep = idxDep !== -1 ? (parseFirstNumber_(aData[i][idxDep]) || 0) : 0;
    const rec = idxRec !== -1 ? (parseFirstNumber_(aData[i][idxRec]) || 0) : 0;
    const eco = idxEco !== -1 ? (parseFirstNumber_(aData[i][idxEco]) || 0) : 0;
    const gain = idxGain !== -1 ? (parseFirstNumber_(aData[i][idxGain]) || 0) : 0;
    const croiss = idxCroiss !== -1 ? parseFirstNumber_(aData[i][idxCroiss]) : null;
    if (croiss !== null) croissanceParCand[cid] = croiss;

    if (idxSolde !== -1 && (aData[i][idxSolde] === '' || aData[i][idxSolde] === null)) {
      const solde = Math.round((dep - rec - eco - gain) * 10) / 10;
      const formatted = (solde > 0 ? '+' : '') + solde.toFixed(1).replace('.', ',') + ' Md€';
      aData[i][idxSolde] = formatted;
      auditUpdated++;
    }
  }

  if (auditUpdated > 0) {
    aRange.setValues(aData);
  }

  const qRange = qualiteSheet.getDataRange();
  const qData = qRange.getValues();
  const qHeaders = qData[0].map(h => String(h).trim());
  const idxCred = qHeaders.indexOf('score_credibilite_macro');
  const idxDette = qHeaders.indexOf('score_soutenable_dette');
  const idxReal = qHeaders.indexOf('score_realisme_recettes');
  const idxGlob = qHeaders.indexOf('indice_global_qualite');
  const idxEcart = qHeaders.indexOf('ecart_croissance_vs_ue');

  let qualiteUpdated = 0;
  for (let i = 1; i < qData.length; i++) {
    const cid = String(qData[i][0] || '').trim();
    if (!cid) continue;

    const s1 = idxCred !== -1 ? parseFirstNumber_(qData[i][idxCred]) : null;
    const s2 = idxDette !== -1 ? parseFirstNumber_(qData[i][idxDette]) : null;
    const s3 = idxReal !== -1 ? parseFirstNumber_(qData[i][idxReal]) : null;

    if (idxGlob !== -1 && s1 !== null && s2 !== null && s3 !== null) {
      const moy = Math.round(((s1 + s2 + s3) / 3) * 10) / 10;
      if (qData[i][idxGlob] !== moy) {
        qData[i][idxGlob] = moy;
        qualiteUpdated++;
      }
    }

    if (idxEcart !== -1 && croissanceParCand[cid] !== undefined) {
      const ecart = Math.round((croissanceParCand[cid] - refCroissanceUE) * 10) / 10;
      const ecartStr = (ecart >= 0 ? '+' : '') + ecart.toFixed(1).replace('.', ',') + ' pt';
      if (qData[i][idxEcart] !== ecartStr) {
        qData[i][idxEcart] = ecartStr;
        qualiteUpdated++;
      }
    }
  }

  if (qualiteUpdated > 0) {
    qRange.setValues(qData);
  }

  return `Audit (${auditUpdated} soldes), Qualité Éco (${qualiteUpdated} champs recalculés vs UE ${refCroissanceUE}%)`;
}

/**
 * 7. ONGLETS PROGRAMMES, PROPOSITIONS & STRESSTEST_JURIDIQUE
 */
function synchroniserProgrammesEtStressTest(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const propositions = getSheetData_(ss, 'Propositions');
  const stressSheet = ss.getSheetByName('StressTest_Juridique');

  if (!stressSheet) return 'Onglet StressTest_Juridique absent';

  const existingStress = stressSheet.getDataRange().getValues();
  const existingKeys = new Set();
  for (let i = 1; i < existingStress.length; i++) {
    existingKeys.add(normalizeText_(existingStress[i][0] + '|' + existingStress[i][1]));
  }

  const toAdd = [];
  propositions.forEach(p => {
    const key = normalizeText_(p.candidat_id + '|' + p.titre_mesure);
    if (!existingKeys.has(key) && p.candidat_id && p.titre_mesure) {
      existingKeys.add(key);
      const badge = String(p.badge_juridique || '');
      const risque = ''; // v1.7 : non évalué (aucun niveau de risque calculé par mots-clés)
      toAdd.push([
        p.candidat_id,
        p.titre_mesure,
        p.theme || '',
        badge,
        p.explication_juridique || '',
        risque,
        // v2.16 : ne recopie plus le résumé judiciaire du candidat (sans rapport avec la mesure)
        'Analyse de conformité constitutionnelle et conventionnelle requise',
        p.source_url || ''
      ]);
    }
  });

  if (toAdd.length > 0) {
    stressSheet.getRange(stressSheet.getLastRow() + 1, 1, toAdd.length, 8).setValues(toAdd);
  }

  return `${propositions.length} propositions contrôlées (${toAdd.length} ajoutées au StressTest)`;
}

/**
 * 8. ONGLETS JUDICIAIRE_CNCCFP, EQUIPE_CAMPAGNE, THINKTANKS, BENCHMARKS, DEMANDES_FEATURES, CHANGELOG
 */
function verifierReferentielsEtChangelog(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const ongletsControles = [
    'Judiciaire_CNCCFP',
    'Equipe_Campagne',
    'ThinkTanks',
    'Benchmarks_Macros',
    'Demandes_Features',
    'Changelog'
  ];

  const resume = ongletsControles.map(nom => {
    const sh = ss.getSheetByName(nom);
    const nb = sh ? Math.max(0, sh.getLastRow() - 1) : 0;
    return `${nom}(${nb})`;
  });

  return resume.join(', ');
}

/**
 * 9. SILENCE ÉLECTORAL : Vérifie les dates du 1er et 2nd tour dans Configuration
 */
function verifierSilenceElectoral(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const cfg = getConfigMap_(ss);
  const force = String(cfg.silence_force || 'AUTO').toUpperCase();
  if (force === 'OUI') return 'Silence électoral FORCÉ (OUI)';
  if (force === 'NON') return 'Silence électoral DÉSACTIVÉ (NON)';

  const now = new Date();
  const t1 = parseConfigDate_(cfg.date_tour_1);
  const t2 = parseConfigDate_(cfg.date_tour_2);

  const estEnSilence = (dateTour) => {
    if (!dateTour || isNaN(dateTour.getTime())) return false;
    const debutSilence = new Date(dateTour.getTime() - 24 * 3600 * 1000);
    const finSilence = new Date(dateTour.getTime() + 20 * 3600 * 1000);
    return now >= debutSilence && now <= finSilence;
  };

  const actif = estEnSilence(t1) || estEnSilence(t2);
  return actif ? 'Silence électoral ACTIF' : 'Mode normal (hors silence électoral)';
}

/**
 * 10. CONSOLIDATION DES 19 ONGLETS EN PAYLOAD UNIFIÉ
 */
function buildObservatoirePayload_(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();

  const config = getSheetData_(ss, 'Configuration');
  const candidats = getSheetData_(ss, 'Candidats');
  const axesMarqueurs = getSheetData_(ss, 'Axes_Marqueurs');
  const axesEtendus = getSheetData_(ss, 'Axes_Etendus');
  const programmes = getSheetData_(ss, 'Programmes');
  const propositions = getSheetData_(ss, 'Propositions');
  const auditBudgetaire = getSheetData_(ss, 'Audit_Budgetaire');
  const qualiteEco = getSheetData_(ss, 'Qualite_Economique');
  const stressTest = getSheetData_(ss, 'StressTest_Juridique');
  const sondages = getSheetData_(ss, 'Sondages');
  const sondagesTour2 = getSheetData_(ss, 'Sondages_Tour2');
  const parrainages = getSheetData_(ss, 'Parrainages');
  const thinkTanks = getSheetData_(ss, 'ThinkTanks');
  const judiciaire = getSheetData_(ss, 'Judiciaire_CNCCFP');
  const changelog = getSheetData_(ss, 'Changelog');
  const equipe = getSheetData_(ss, 'Equipe_Campagne');
  const polemiques = getSheetData_(ss, 'Polemiques_Declarations');
  // v2.17 : alliances, ralliements et retraits (onglet Alliances) — chaque ligne avec citation exacte et source
  const alliances = getSheetData_(ss, 'Alliances').filter(a => a.alliance_id && a.candidat_id && a.source_url);
  // v2.23 : propositions hors questionnaire et tendances (sens sur un grand axe) — citation exacte et source obligatoires
  const autresPropositions = getSheetData_(ss, 'Autres_Propositions').filter(a => a.candidat_id && a.citation_exacte && a.source_url)
    .map(a => Object.assign({}, a, { date_source: formatDateVal_(a.date_source), date_saisie: formatDateVal_(a.date_saisie) }));
  const tendances = getSheetData_(ss, 'Tendances').filter(t => t.candidat_id && t.axe_id && t.sens && t.citation_exacte && t.source_url)
    .map(t => Object.assign({}, t, { date_source: formatDateVal_(t.date_source), date_saisie: formatDateVal_(t.date_saisie) }));
  // v2.17 : signaux de presse (retrait / ralliement) en attente de vérification — affichés comme tels, jamais comme un fait
  const alertesStatut = getSheetData_(ss, 'Alertes_Statut')
    .filter(a => String(a.statut_alerte).trim() === 'À vérifier' && a.candidat_id && a.source_url)
    .map(a => ({ candidat_id: a.candidat_id, signal: a.signal, titre_article: a.titre_article, source_url: a.source_url, date_article: a.date_article, date_detection: a.date_detection }));
  const benchmarks = getSheetData_(ss, 'Benchmarks_Macros');
  const features = getSheetData_(ss, 'Demandes_Features');
  const banque = lireBanqueQuestions_(ss);

  const sondagesTries = [...sondages].sort((a, b) => {
    const da = a.date_sondage ? new Date(a.date_sondage).getTime() : 0;
    const db = b.date_sondage ? new Date(b.date_sondage).getTime() : 0;
    return db - da;
  });

  const candidatesEnriched = candidats.map(c => {
    const cid = c.id;
    const sond = sondagesTries.find(s => s.candidat_id === cid) || {};
    const parr = parrainages.find(p => p.candidat_id === cid) || {};
    const audit = auditBudgetaire.find(a => a.candidat_id === cid) || {};
    const qual = qualiteEco.find(q => q.candidat_id === cid) || {};
    const prog = programmes.find(p => p.candidat_id === cid) || null;
    const axEt = axesEtendus.find(ax => ax.candidat_id === cid) || null;

    return {
      id: cid,
      name: c.nom || '',
      parti: c.parti || '',
      statut: c.statut_candidature || 'Déclaré',
      age: parseFirstNumber_(c.age),
      formation: c.formation || '',
      metier: c.metier_origine || '',
      mandats: c.mandats_cles || '',
      hatvpUrl: c.hatvp_url || '',
      hatvpQualite: c.hatvp_qualite || '',
      patrimoineDeclare: c.patrimoine_declare || '',
      // v2.13 : patrimoine déclaré publiquement (HATVP / JO), avec citation exacte et source ; null si non renseigné
      patrimoine: parseFirstNumber_(c.patrimoine_montant_eur) !== null ? {
        montant_eur: parseFirstNumber_(c.patrimoine_montant_eur),
        nature: c.patrimoine_nature || '',
        date_declaration: formatDateVal_(c.patrimoine_date),
        contexte: c.patrimoine_contexte || '',
        citation_exacte: c.patrimoine_citation || '',
        source_url: c.patrimoine_source_url || ''
      } : null,
      assiduite: parseFirstNumber_(c.assiduite_parlement_pct) || 0,
      tempsParole: parseFirstNumber_(c.arcom_temps_parole_min) || 0,
      photoUrl: c.photo_url || '',
      logoPartiUrl: c.logo_parti_url || '',
      bloc: c.bloc || '',
      blocKey: c.bloc_key || '',
      nuance: c.nuance || '',
      color: c.couleur || '',
      spectre: parseFirstNumber_(c.spectre),
      poll: parseFirstNumber_(sond.intention_tour_1_pct),
      pollInstitut: sond.institut || '',
      pollMarge: parseFirstNumber_(sond.marge_erreur_pct),
      pollDate: formatDateVal_(sond.date_sondage),
      sondagesHistorique: sondagesTries.filter(s => s.candidat_id === cid),
      parrainagesValides: parseFirstNumber_(parr.parrainages_valides_cc) || 0,
      parrainagesRevendiques: parseFirstNumber_(parr.parrainages_revendiques) || 0,
      nbDepartements: parseFirstNumber_(parr.nb_departements_couverts) || 0,
      maxParDepartement: parseFirstNumber_(parr.max_par_departement) || 0,
      parrainagesStatut: parr.statut_seuil_500 || '',
      // v2.12 : promesses annoncées publiquement (citation exacte + source), non validées par le CC
      parrainagesAnnonce: parseFirstNumber_(parr.promesses_annoncees) !== null ? {
        nombre: parseFirstNumber_(parr.promesses_annoncees),
        qui: parr.promesses_qui || '',
        citation_exacte: parr.promesses_citation || '',
        source_url: parr.promesses_source_url || '',
        date_source: formatDateVal_(parr.promesses_date)
      } : null,
      axes: axesMarqueurs.filter(a => a.candidat_id === cid),
      axesEtendus: axEt,

      solde: parseFirstNumber_(audit.solde_net_annuel_md),
      depenses: parseFirstNumber_(audit.depenses_nouvelles_md_an),
      recettes: parseFirstNumber_(audit.recettes_fiscales_md_an) ?? '',
      economies: parseFirstNumber_(audit.economies_documentees_md_an) ?? '',
      dette2032: parseFirstNumber_(audit.dette_pib_2032_pct),
      croissanceHyp: parseFirstNumber_(audit.hypothese_croissance_pct),
      inflationHyp: parseFirstNumber_(audit.hypothese_inflation_pct),

      programme: prog,
      propositions: propositions.filter(p => p.candidat_id === cid),
      juridique: judiciaire.filter(j => j.candidat_id === cid),
      stressTestJuridique: stressTest.filter(st => st.candidat_id === cid).map(st => {
        const copie = Object.assign({}, st);
        delete copie.risque_censure; // v1.7 : note interne non publiée
        return copie;
      }),
      equipeCampagne: equipe.filter(eq => eq.candidat_id === cid),
      polemiques: polemiques.filter(pol => pol.candidat_id === cid)
    };
  });

  const nowIso = new Date().toISOString();
  const configPublique = config.filter(r => APP_CONFIG.PRIVATE_CONFIG_KEYS.indexOf(String(r.Parametre).trim()) === -1);
  const featuresPubliques = features.filter(f => String(f.statut || APP_CONFIG.FEATURE_PENDING).trim() !== APP_CONFIG.FEATURE_PENDING).map(f => {
    const copie = Object.assign({}, f);
    APP_CONFIG.PRIVATE_FIELDS.forEach(k => delete copie[k]);
    return copie;
  });
  return serialiserDates_({
    ok: true,
    meta: {
      projet: APP_CONFIG.PROJECT_NAME,
      version: APP_CONFIG.VERSION,
      generated_at: nowIso,
      derniere_mise_a_jour: nowIso.slice(0, 10)
    },
    config: configPublique,
    candidates: candidatesEnriched,
    axesEtendus,
    sondagesTour2,
    benchmarks,
    features: featuresPubliques,
    thinkTanks,
    changelog,
    alliances,
    autresPropositions,
    tendances,
    alertesStatut,
    questions: banque.questions,
    positions: banque.positions,
    mesures: banque.mesures,
    evaluations: banque.evaluations
  });
}

/**
 * v1.8 — Banque de questions.
 *  - Questions   : question_id, axe, theme, intitule, options (séparées par « | », échelle ordonnée), enjeu, actif, date_maj
 *  - Positions   : candidat_id, question_id, position_index (1 = première option), position_libelle, citation_exacte,
 *                  source_url, date_source, niveau_preuve, statut_verification, saisi_par (privé), date_saisie
 *  - Mesures     : une ligne par mesure de programme, avec source et statut de vérification
 *  - Evaluations : chiffrages / analyses attribuées à un organisme nommé (jamais une note interne)
 * Une position sans source_url n'est pas publiée : on ne publie pas de position non documentée.
 */
function lireBanqueQuestions_(ss) {
  const nettoyer = rows => rows.map(r => {
    const copie = Object.assign({}, r);
    APP_CONFIG.PRIVATE_FIELDS.forEach(k => delete copie[k]);
    return copie;
  });
  const questions = getSheetData_(ss, 'Questions')
    .filter(q => q.question_id && String(q.actif || 'oui').trim().toLowerCase() !== 'non')
    .map(q => ({
      question_id: String(q.question_id).trim(),
      axe: q.axe || '',
      theme: q.theme || '',
      intitule: q.intitule || '',
      options: String(q.options || '').split('|').map(o => o.trim()).filter(Boolean),
      enjeu: q.enjeu || '',
      date_maj: q.date_maj || ''
    }));
  const ids = {};
  questions.forEach(q => { ids[q.question_id] = q.options.length; });
  const positions = nettoyer(getSheetData_(ss, 'Positions')).filter(p => {
    const n = ids[String(p.question_id).trim()];
    const idx = parseFirstNumber_(p.position_index);
    return n && p.candidat_id && String(p.source_url || '').trim() && idx >= 1 && idx <= n;
  }).map(p => Object.assign(p, { position_index: parseFirstNumber_(p.position_index) }));
  return {
    questions,
    positions,
    mesures: nettoyer(getSheetData_(ss, 'Mesures')),
    evaluations: nettoyer(getSheetData_(ss, 'Evaluations'))
  };
}

/** Menu : signale les lignes de Positions qui ne seront pas publiées. */
function verifierBanqueQuestions() {
  const ss = getSpreadsheet_();
  const questions = getSheetData_(ss, 'Questions');
  const n = {};
  questions.forEach(q => { n[String(q.question_id).trim()] = String(q.options || '').split('|').filter(o => o.trim()).length; });
  const anomalies = [];
  getSheetData_(ss, 'Positions').forEach((p, i) => {
    const ligne = i + 2;
    const qid = String(p.question_id).trim();
    const idx = parseFirstNumber_(p.position_index);
    if (!n[qid]) anomalies.push(`ligne ${ligne} : question ${qid} inconnue`);
    else if (!(idx >= 1 && idx <= n[qid])) anomalies.push(`ligne ${ligne} : position_index hors échelle (1 à ${n[qid]})`);
    if (!String(p.source_url || '').trim()) anomalies.push(`ligne ${ligne} : pas de source_url (non publiée)`);
  });
  const msg = `${questions.length} question(s). ` + (anomalies.length ? `${anomalies.length} anomalie(s) :\n` + anomalies.slice(0, 30).join('\n') : 'Aucune anomalie dans Positions.');
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); }
  return msg;
}

/**
 * Convertit récursivement les dates Sheets en texte heure de Paris
 * (yyyy-MM-dd, ou yyyy-MM-dd HH:mm si une heure est présente).
 */
function serialiserDates_(val) {
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return '';
    const heure = Utilities.formatDate(val, 'Europe/Paris', 'HH:mm');
    return Utilities.formatDate(val, 'Europe/Paris', heure === '00:00' ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm');
  }
  if (Array.isArray(val)) return val.map(serialiserDates_);
  if (val && typeof val === 'object') {
    const out = {};
    Object.keys(val).forEach(k => { out[k] = serialiserDates_(val[k]); });
    return out;
  }
  return val;
}

/**
 * Ajoute à l'onglet Candidats les colonnes utilisées par le site pour l'affichage :
 *  - nuance  : code de la grille des nuances (EXG, COM, FI, SOC, VEC, ECO, DVG, DIV, ENS, HOR, LR, DVD, DSV, REC, RN)
 *  - couleur : couleur hexadécimale (#rrggbb)
 *  - spectre : position gauche → droite dans l'hémicycle (0 à 100). Laisser vide = ordre de la grille des nuances.
 * Les colonnes existantes ne sont jamais modifiées ; seules les cellules vides sont pré-remplies
 * avec les valeurs provisoires affichées par le site (à vérifier).
 */
function ajouterColonnesAffichage() {
  const ss = getSpreadsheet_();
  const sheet = ss.getSheetByName('Candidats');
  if (!sheet) return 'Onglet Candidats absent';
  const defauts = {
    cand_01: ['RN', '#1e3a8a'], cand_02: ['FI', '#dc2626'], cand_03: ['HOR', '#0284c7'], cand_04: ['SOC', '#e11d48'],
    cand_05: ['DVD', '#2563eb'], cand_06: ['ENS', '#f59e0b'], cand_07: ['LR', '#1d4ed8'], cand_08: ['REC', '#312e81'],
    cand_09: ['COM', '#b91c1c'], cand_10: ['DIV', '#0f766e'], cand_11: ['DIV', '#7c3aed'], cand_12: ['VEC', '#16a34a'],
    cand_13: ['LR', '#64748b'], cand_14: ['DVG', '#9f1239'], cand_15: ['DVD', '#0369a1'], cand_16: ['DSV', '#4338ca'],
    cand_17: ['EXG', '#991b1b'], cand_18: ['DSV', '#b45309'], cand_19: ['ECO', '#059669'], cand_20: ['DSV', '#1e40af'],
    cand_21: ['DSV', '#0e7490']
  };
  let headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(h => String(h).trim());
  ['nuance', 'couleur', 'spectre'].forEach(col => {
    if (headers.indexOf(col) === -1) {
      sheet.getRange(1, headers.length + 1).setValue(col);
      headers.push(col);
    }
  });
  const data = sheet.getDataRange().getValues();
  const idxId = headers.indexOf('id');
  const idxNuance = headers.indexOf('nuance');
  const idxCouleur = headers.indexOf('couleur');
  let remplis = 0;
  for (let i = 1; i < data.length; i++) {
    const d = defauts[String(data[i][idxId]).trim()];
    if (!d) continue;
    if (!data[i][idxNuance]) { sheet.getRange(i + 1, idxNuance + 1).setValue(d[0]); remplis++; }
    if (!data[i][idxCouleur]) { sheet.getRange(i + 1, idxCouleur + 1).setValue(d[1]); remplis++; }
  }
  const msg = `Colonnes nuance / couleur / spectre présentes ; ${remplis} cellule(s) vide(s) pré-remplie(s). Vérifiez les valeurs puis relancez « Générer Export_Public.json ».`;
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { /* exécution sans interface */ }
  return msg;
}

/**
 * 11. GÉNÉRATION DU FICHIER DRIVE EXPORT_PUBLIC.JSON
 */
function genererExportJSON(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  const payload = buildObservatoirePayload_(ss);
  const jsonString = JSON.stringify(payload, null, 2);

  const folders = DriveApp.getFoldersByName(APP_CONFIG.FOLDER_NAME);
  const targetFolder = folders.hasNext() ? folders.next() : DriveApp.createFolder(APP_CONFIG.FOLDER_NAME);
  const existingFiles = targetFolder.getFilesByName(APP_CONFIG.JSON_FILENAME);

  if (existingFiles.hasNext()) {
    existingFiles.next().setContent(jsonString);
  } else {
    targetFolder.createFile(APP_CONFIG.JSON_FILENAME, jsonString, MimeType.PLAIN_TEXT);
  }

  return {
    fileName: APP_CONFIG.JSON_FILENAME,
    candidatesCount: payload.candidates.length,
    generatedAt: payload.meta.generated_at,
    jsonString
  };
}

/**
 * 12. POINTS D'ENTRÉE WEB APP (HTML, JSON, JSONP & POST BOÎTE À IDÉES)
 */
function doGet(e) {
  const params = (e && e.parameter) || {};
  const ss = getSpreadsheet_();

  if (params.format === 'json' || params.callback) {
    const payload = buildObservatoirePayload_(ss);
    const jsonStr = JSON.stringify(payload);
    if (params.callback) {
      const safeCb = String(params.callback).replace(/[^a-zA-Z0-9_$]/g, '');
      return ContentService.createTextOutput(`${safeCb}(${jsonStr});`)
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    return ContentService.createTextOutput(jsonStr)
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Le site est servi par GitHub Pages : la Web App ne sert plus que les données.
  const url = APP_CONFIG.SITE_URL;
  return HtmlService.createHtmlOutput(
    `<p style="font-family:sans-serif">Observatoire Présidentielle 2027 — API de données ${APP_CONFIG.VERSION}.</p>` +
    `<p style="font-family:sans-serif"><a href="${url}" target="_top">Ouvrir le site</a> · ` +
    `<a href="?format=json" target="_top">Données JSON</a></p>`
  ).setTitle('Observatoire Présidentielle 2027 — ' + APP_CONFIG.VERSION);
}

/** v1.9 : texte sûr pour une cellule (jamais interprété comme formule). */
function cellText_(v, max) {
  let t = String(v === null || v === undefined ? '' : v)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, max || 500);
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return t;
}

/** v1.9 : limite d'envois (compteur horaire global + anti-doublon). Renvoie un message d'erreur ou ''. */
function postRateLimit_(signature) {
  const cache = CacheService.getScriptCache();
  const hourKey = 'post_' + Utilities.formatDate(new Date(), 'Etc/UTC', 'yyyyMMddHH');
  const n = Number(cache.get(hourKey) || 0);
  if (n >= APP_CONFIG.POST_MAX_PER_HOUR) return 'Trop d\'envois pour le moment, réessayez plus tard.';
  const dupKey = 'dup_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, signature)).slice(0, 40);
  if (cache.get(dupKey)) return 'Ce signalement a déjà été reçu.';
  cache.put(hourKey, String(n + 1), 3600);
  cache.put(dupKey, '1', 600);
  return '';
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const raw = e && e.postData && e.postData.contents ? String(e.postData.contents) : '';
  if (raw.length > 10000) return jsonOut_({ ok: false, error: 'Envoi trop volumineux' });
  let body;
  try { body = raw ? JSON.parse(raw) : {}; } catch (err) { return jsonOut_({ ok: false, error: 'Format invalide' }); }
  if (!body || typeof body !== 'object') return jsonOut_({ ok: false, error: 'Format invalide' });

  const lock = LockService.getScriptLock();
  try {
    if (body.action === 'add_feature') {
      const L = APP_CONFIG.POST_MAX_LEN;
      const titre = cellText_(body.titre, L.titre);
      const description = cellText_(body.description, L.description);
      if (description.length < 10) return jsonOut_({ ok: false, error: 'Description trop courte' });
      const refus = postRateLimit_(titre + '|' + description);
      if (refus) return jsonOut_({ ok: false, error: refus });

      lock.waitLock(10000);
      const ss = getSpreadsheet_();
      let sh = ss.getSheetByName('Demandes_Features');
      if (!sh) sh = ss.insertSheet('Demandes_Features');
      if (sh.getLastRow() === 0) {
        sh.appendRow(['id_demande', 'date', 'auteur_email', 'categorie', 'titre', 'description', 'statut', 'reponse_admin']);
      }
      const id = 'FEAT-' + String(Math.max(1, sh.getLastRow())).padStart(3, '0');
      const ligne = [
        id,
        Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd'),
        cellText_(body.auteur_email || '', L.auteur_email),
        cellText_(body.categorie || 'Suggestion', L.categorie),
        titre,
        description,
        APP_CONFIG.FEATURE_PENDING,
        ''
      ];
      // Écriture en texte brut : aucune formule possible, même si cellText_ était contourné
      const row = sh.getLastRow() + 1;
      const range = sh.getRange(row, 1, 1, ligne.length);
      range.setNumberFormat('@');
      range.setValues([ligne]);
      return jsonOut_({ ok: true, id_demande: id });
    }

    if (body.action === 'update_feature_status') {
      const token = PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN');
      if (!token || String(body.token || '') !== token) return jsonOut_({ ok: false, error: 'Non autorisé' });
      lock.waitLock(10000);
      const ss = getSpreadsheet_();
      const sh = ss.getSheetByName('Demandes_Features');
      if (sh && sh.getLastRow() > 1) {
        const vals = sh.getDataRange().getValues();
        for (let r = 1; r < vals.length; r++) {
          if (String(vals[r][0]) === String(body.id_demande)) {
            sh.getRange(r + 1, 7).setValue(cellText_(body.statut || APP_CONFIG.FEATURE_PENDING, 40));
            break;
          }
        }
      }
      genererExportJSON(ss);
      return jsonOut_({ ok: true });
    }

    return jsonOut_({ ok: false, error: 'Action inconnue' });
  } catch (err) {
    // Pas de détail technique renvoyé au public
    console.error(err);
    return jsonOut_({ ok: false, error: 'Erreur serveur' });
  } finally {
    try { lock.releaseLock(); } catch (e2) { /* verrou non pris */ }
  }
}

/* ==========================================================================
   FONCTIONS UTILITAIRES INTERNES
   ========================================================================== */

function getSpreadsheet_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  const files = DriveApp.getFilesByName(APP_CONFIG.SPREADSHEET_NAME);
  if (files.hasNext()) return SpreadsheetApp.open(files.next());
  throw new Error(`Feuille de calcul "${APP_CONFIG.SPREADSHEET_NAME}" introuvable.`);
}

function getSheetData_(ss, sheetName) {
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(h => String(h).trim());
  const rows = [];

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (row.every(cell => cell === '' || cell === null)) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = row[idx];
    });
    rows.push(obj);
  }
  return rows;
}

function getConfigMap_(ss) {
  const map = {};
  getSheetData_(ss, 'Configuration').forEach(r => {
    if (r.Parametre) map[String(r.Parametre).trim()] = r.Valeur;
  });
  return map;
}

function updateConfig_(ss, paramName, newValue) {
  const sheet = ss.getSheetByName('Configuration');
  if (!sheet) return;
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === paramName) {
      sheet.getRange(i + 1, 2).setValue(newValue);
      return;
    }
  }
  sheet.appendRow([paramName, newValue, 'Mise à jour automatique']);
}

function parseConfigDate_(val) {
  if (!val) return null;
  if (val instanceof Date) return val;
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return new Date(str + 'T00:00:00');
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
}

function formatDateVal_(val) {
  if (!val) return '';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, 'Europe/Paris', 'yyyy-MM-dd');
  }
  return String(val);
}

function normalizeText_(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9|]+/g, ' ')
    .trim();
}

function escapeRegex_(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseFirstNumber_(val) {
  if (val === '' || val === null || val === undefined) return null;
  if (val instanceof Date) return null; // cellule numérique convertie en date par Sheets : à corriger dans la BDD
  if (typeof val === 'number') return isNaN(val) ? null : val;
  const cleaned = String(val).replace(/\s/g, '').replace(',', '.');
  const match = cleaned.match(/[+-]?\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : null;
}

function parseGoogleNewsItem_(item) {
  const rawTitle = item.getChildText('title') || '';
  const link = item.getChildText('link') || '';
  const pubDate = item.getChildText('pubDate') || '';
  const sourceEl = item.getChild('source');
  const source = sourceEl ? sourceEl.getText() : '';

  const parts = rawTitle.split(' - ');
  const titre = parts.length > 1 ? parts.slice(0, -1).join(' - ').trim() : rawTitle.trim();
  const dateObj = pubDate ? new Date(pubDate) : new Date();
  const dateStr = isNaN(dateObj.getTime())
    ? Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd')
    : Utilities.formatDate(dateObj, 'Europe/Paris', 'yyyy-MM-dd');

  return { titre, url: link, date: dateStr, source };
}

/* =====================================================================
 * v2.17 — DÉTECTION AUTOMATIQUE DES RETRAITS ET RALLIEMENTS
 * Pourquoi : le statut d'un candidat (onglet Candidats) n'était modifié qu'à la main ;
 * la veille presse avait bien récupéré « Marine Tondelier se rallie à Jean-Luc Mélenchon »
 * (13/12/2026) mais rien ne transformait cet article en alerte.
 *
 * 1. Chaque titre de la veille presse (60 derniers jours) est analysé : un candidat déclaré
 *    suivi d'un verbe de retrait / ralliement (« X se rallie », « X retire sa candidature »,
 *    « ralliement de X »…) crée une ligne dans l'onglet Alertes_Statut (« À vérifier »).
 *    Les formulations négatives ou hypothétiques (« ne renonce pas », « va-t-il », « pourrait »,
 *    « envisage », « ? ») sont ignorées.
 * 2. Le site affiche aussitôt l'alerte sur la fiche : « signal de presse à vérifier », avec le titre
 *    et le lien — jamais comme un fait établi.
 * 3. Un courriel est envoyé à admin_email pour chaque nouvelle alerte.
 * 4. Dans la colonne « decision » : « Confirmer le retrait » → le candidat passe en « Retiré »
 *    automatiquement à la mise à jour suivante ; « Rejeter » → l'alerte disparaît du site.
 *    Pour un ralliement, ajouter aussi une ligne dans l'onglet Alliances (citation + source).
 * ===================================================================== */
const STATUT_VERBES_ = "(se rallie|rallie|retire sa candidature|se retire|renonce a sa candidature|renonce a la presidentielle|renonce a etre candidat|renonce a se presenter|ne sera donc pas candidat|ne sera pas candidat|jette l eponge|abandonne la course|abandonne sa candidature|se desiste|soutiendra|appelle a voter pour)";
// v2.21 : titres hypothétiques ou d'analyse (« DÉCRYPTAGE … ralliement ou désistement de X ») ignorés
const STATUT_NEGATIONS_ = /\b(ne (se )?(rallie|retire|renonce|soutiendra|sera) pas|va t (il|elle)|pourrait|pourraient|envisage|ouvre la voie|refuse de|exclut de|dement|dementi|rumeur|decryptage|analyse|scenario|scenarios|hypothese|hypotheses|et si|faut il|doit il|doit elle|ralliement ou|retrait ou|desistement ou|ou desistement|ou retrait|ou ralliement)\b/;
const ALERTES_HEADERS_ = ['date_detection', 'candidat_id', 'nom', 'signal', 'titre_article', 'source_url', 'date_article', 'statut_alerte', 'decision', 'commentaire'];

function detecterChangementsStatut(ssOpt) {
  const ss = ssOpt || getSpreadsheet_();
  let sheet = ss.getSheetByName('Alertes_Statut');
  if (!sheet) {
    sheet = ss.insertSheet('Alertes_Statut');
    sheet.getRange(1, 1, 1, ALERTES_HEADERS_.length).setValues([ALERTES_HEADERS_]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  // Liste de choix pour la colonne « decision »
  const regle = SpreadsheetApp.newDataValidation().requireValueInList(['Confirmer le retrait', 'Confirmer (ralliement saisi dans Alliances)', 'Rejeter'], true).setAllowInvalid(true).build();
  sheet.getRange(2, ALERTES_HEADERS_.indexOf('decision') + 1, Math.max(sheet.getMaxRows() - 1, 1), 1).setDataValidation(regle);

  const appliquees = appliquerDecisionsStatut_(ss, sheet);

  const candidats = getSheetData_(ss, 'Candidats').filter(c => c.id && c.nom);
  // v2.19 : TOUS les candidats servent à trouver le sujet du verbe (y compris les retirés),
  // sinon « … Mélenchon ; Marine Tondelier retire sa candidature » était attribué à Mélenchon.
  // Les candidats déjà retirés sont écartés seulement après, au moment de créer l'alerte.
  const noms = candidats.map(c => {
    const parts = String(c.nom).trim().split(/\s+/);
    let nomFamille = normalizeText_(parts.slice(1).join(' ') || parts[0]).replace(/^(de|du|d) /, '');
    return { id: c.id, nom: c.nom, cle: nomFamille, retire: String(c.statut_candidature).trim() === 'Retiré' };
  }).filter(x => x.cle.length >= 3);

  const existantes = sheet.getDataRange().getValues();
  const dejaVu = new Set();
  for (let i = 1; i < existantes.length; i++) dejaVu.add(existantes[i][1] + '|' + existantes[i][5]);

  const limite = new Date(Date.now() - 60 * 24 * 3600 * 1000);
  const items = getSheetData_(ss, 'Polemiques_Declarations').filter(p => p.titre && p.source_url && (!p.date || new Date(p.date) >= limite));
  const reVerbe = new RegExp('\\b' + STATUT_VERBES_ + '\\b', 'g');
  const nouvelles = [];

  items.forEach(p => {
    const t = normalizeText_(p.titre);
    if (/\?/.test(String(p.titre)) || STATUT_NEGATIONS_.test(t)) return;
    const sujets = new Set();
    // « X … se rallie / retire sa candidature » : le sujet est le dernier candidat cité avant le verbe (40 caractères max)
    let m;
    reVerbe.lastIndex = 0;
    while ((m = reVerbe.exec(t)) !== null) {
      let best = null;
      noms.forEach(n => {
        const k = t.lastIndexOf(n.cle, m.index);
        if (k === -1) return;
        const fin = k + n.cle.length;
        if (fin <= m.index && m.index - fin <= 40 && (!best || k > best.k)) best = { k, n };
      });
      if (best) sujets.add(best.n);
    }
    // « ralliement / retrait / désistement de X »
    noms.forEach(n => {
      if (new RegExp('\\b(ralliement|retrait|desistement) (de|d|du) ([a-z]+ ){0,2}' + n.cle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(t)) sujets.add(n);
    });
    sujets.forEach(n => {
      if (n.retire) return;
      const cle = n.id + '|' + p.source_url;
      if (dejaVu.has(cle)) return;
      dejaVu.add(cle);
      const signal = /rallie|ralliement|soutiendra|appelle a voter/.test(t) ? 'Ralliement possible' : 'Retrait possible';
      nouvelles.push([new Date(), n.id, n.nom, signal, String(p.titre), String(p.source_url), p.date || '', 'À vérifier', '', '']);
    });
  });

  if (nouvelles.length) {
    sheet.getRange(sheet.getLastRow() + 1, 1, nouvelles.length, ALERTES_HEADERS_.length).setValues(nouvelles);
    const cfg = getConfigMap_(ss);
    if (cfg.admin_email) {
      try {
        MailApp.sendEmail(String(cfg.admin_email), `Observatoire 2027 : ${nouvelles.length} retrait(s) / ralliement(s) à vérifier`,
          'La veille presse signale :\n\n' + nouvelles.map(r => `• ${r[2]} — ${r[3]}\n  « ${r[4]} »\n  ${r[5]}`).join('\n\n') +
          '\n\nCes signaux sont déjà affichés sur le site comme « à vérifier ».\nPour décider : onglet Alertes_Statut, colonne « decision ».');
      } catch (e) { Logger.log('Courriel non envoyé : ' + e.message); }
    }
  }
  return `${nouvelles.length} nouvelle(s) alerte(s) de retrait / ralliement, ${appliquees} décision(s) appliquée(s)`;
}

/** Applique les décisions saisies dans Alertes_Statut. */
function appliquerDecisionsStatut_(ss, sheet) {
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return 0;
  const h = data[0].map(x => String(x).trim());
  const iCand = h.indexOf('candidat_id'), iStat = h.indexOf('statut_alerte'), iDec = h.indexOf('decision');
  const candSheet = ss.getSheetByName('Candidats');
  const cd = candSheet.getDataRange().getValues();
  const ch = cd[0].map(x => String(x).trim());
  const ciId = ch.indexOf('id'), ciSt = ch.indexOf('statut_candidature');
  let n = 0;
  for (let i = 1; i < data.length; i++) {
    const dec = String(data[i][iDec] || '').trim();
    if (String(data[i][iStat]).trim() !== 'À vérifier' || !dec) continue;
    if (dec === 'Rejeter') { sheet.getRange(i + 1, iStat + 1).setValue('Rejeté'); n++; continue; }
    if (dec === 'Confirmer le retrait') {
      for (let j = 1; j < cd.length; j++) {
        if (cd[j][ciId] === data[i][iCand]) { candSheet.getRange(j + 1, ciSt + 1).setValue('Retiré'); break; }
      }
    }
    sheet.getRange(i + 1, iStat + 1).setValue('Confirmé');
    // Les autres alertes du même candidat, encore en attente, sont closes avec la même décision
    for (let k = 1; k < data.length; k++) {
      if (k !== i && data[k][iCand] === data[i][iCand] && String(data[k][iStat]).trim() === 'À vérifier' && !String(data[k][iDec] || '').trim()) {
        sheet.getRange(k + 1, iStat + 1).setValue('Confirmé'); data[k][iStat] = 'Confirmé';
      }
    }
    n++;
  }
  return n;
}

/** Déclencheur : toutMettreAJour toutes les 3 heures (la veille presse et la détection tournent sans intervention). */
function installerMiseAJourAuto() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'toutMettreAJour').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('toutMettreAJour').timeBased().everyHours(3).create();
  try { SpreadsheetApp.getUi().alert('Mise à jour automatique activée : toutes les 3 heures.'); } catch (e) { /* sans UI */ }
  return 'Déclencheur installé (toutes les 3 h)';
}
