/* ==========================================================================
   Observatoire Présidentielle 2027 — Chargement & normalisation des données
   Version : v1.5 (2026-12-08)

   Chaîne de chargement :
     1. data/Export_Public.json  (instantané dans GitHub, affichage immédiat)
     2. Web App Apps Script ?format=json (données en direct de la spreadsheet)
        → fetch, puis repli JSONP si le navigateur bloque la requête.
   Une barre de progression en haut de page suit chaque étape.
   ========================================================================== */

let APP_DATA = null;
const DATA_STATE = { source: "", generatedAt: "", liveError: "" };

/* ---------- Barre de progression ---------- */
const Progress = {
  set(pct, label) {
    const bar = document.getElementById("load-progress");
    const fill = document.getElementById("load-progress-fill");
    if (!bar || !fill) return;
    bar.classList.remove("done");
    fill.style.width = Math.max(0, Math.min(100, pct)) + "%";
    if (label) setSyncStatus(label);
  },
  done(label, warn = false) {
    this.set(100, label);
    if (label) setSyncStatus(label, warn);
    setTimeout(() => document.getElementById("load-progress")?.classList.add("done"), 400);
  }
};

function setSyncStatus(text, warn = false) {
  const el = document.getElementById("sync-status");
  if (!el) return;
  el.textContent = text;
  el.classList.toggle("warn", !!warn);
}

/* ---------- Accès réseau ---------- */
function fetchJsonWithTimeout(url, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  return fetch(url, { signal: ctrl.signal, cache: "no-store" })
    .then(res => {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .finally(() => clearTimeout(timer));
}

function fetchJsonp(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const cb = "obs2027cb_" + Date.now();
    const script = document.createElement("script");
    const timer = setTimeout(() => { cleanup(); reject(new Error("délai dépassé")); }, timeoutMs);
    function cleanup() {
      clearTimeout(timer);
      delete window[cb];
      script.remove();
    }
    window[cb] = data => { cleanup(); resolve(data); };
    script.onerror = () => { cleanup(); reject(new Error("script JSONP refusé")); };
    script.src = url + (url.includes("?") ? "&" : "?") + "callback=" + cb;
    document.head.appendChild(script);
  });
}

async function fetchLiveFromWebApp() {
  const base = APP_CONFIG.WEBAPP_URL;
  const t = APP_CONFIG.WEBAPP_TIMEOUT_MS;
  try {
    return await fetchJsonWithTimeout(base + "?format=json&t=" + Date.now(), t);
  } catch (e) {
    return await fetchJsonp(base + "?format=json&t=" + Date.now(), t);
  }
}

/* ---------- Normalisation ---------- */
function toNumberOrNull(v) {
  if (v === "" || v === null || v === undefined) return null;
  if (typeof v === "number") return isNaN(v) ? null : v;
  const m = String(v).replace(/\s/g, "").replace(",", ".").match(/[+-]?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

function normalizeData(raw) {
  if (!raw || !Array.isArray(raw.candidates) || !raw.candidates.length) {
    throw new Error("JSON sans candidats");
  }
  const data = JSON.parse(JSON.stringify(raw));
  const nuanceIdx = Object.fromEntries(NUANCES.map((n, i) => [n.code, i]));

  data.config = (data.config || []).filter(c => !APP_CONFIG.PRIVATE_CONFIG_KEYS.includes(c.Parametre));

  data.candidates.forEach(c => {
    const def = CANDIDATE_DEFAULTS[c.id] || {};
    c.nuance = String(c.nuance || def.nuance || "DIV").trim().toUpperCase();
    const nuanceInfo = NUANCES.find(n => n.code === c.nuance);
    c.color = c.color || c.couleur || def.color || (nuanceInfo ? nuanceInfo.color : "#1e3a8a");

    const sp = toNumberOrNull(c.spectre);
    c.spectreSource = sp !== null ? "BDD" : "grille";
    c.spectre = sp;

    c.poll = toNumberOrNull(c.poll);
    c.pollMarge = toNumberOrNull(c.pollMarge);
    c.parrainagesValides = toNumberOrNull(c.parrainagesValides) || 0;
    c.parrainagesRevendiques = toNumberOrNull(c.parrainagesRevendiques) || 0;
    c.tempsParole = toNumberOrNull(c.tempsParole) || 0;

    // v1.6 : les notes internes (ecoScore, verdictAudit) ne sont plus affichées (opinion non attribuée)
    // 0 % d'assiduité = « non renseigné » (candidat sans mandat parlementaire ou donnée absente)
    const ass = toNumberOrNull(c.assiduite);
    c.assiduite = ass ? ass : null;

    ["solde", "depenses", "recettes", "economies", "dette2032", "croissanceHyp", "inflationHyp"].forEach(k => {
      c[k] = toNumberOrNull(c[k]);
    });
    ["axes", "propositions", "juridique", "stressTestJuridique", "equipeCampagne", "polemiques", "sondagesHistorique"].forEach(k => {
      if (!Array.isArray(c[k])) c[k] = [];
    });
    // v2.3 : la moyenne des instituts (si présente) prime sur un sondage isolé de même date
    const moy = c.sondagesHistorique.find(h => String(h.institut || "").startsWith("Moyenne"));
    if (moy) {
      c.poll = toNumberOrNull(String(moy.intention_tour_1_pct || "").replace(",", ".").replace(/[^\d.]/g, ""));
      c.pollMarge = toNumberOrNull(String(moy.marge_erreur_pct || "").replace(",", ".").replace(/[^\d.]/g, ""));
      c.pollInstitut = moy.institut;
    }
  });

  // Spectre par défaut : ordre de la grille des nuances, puis ordre alphabétique au sein d'une nuance
  const missing = data.candidates.filter(c => c.spectre === null);
  if (missing.length) {
    const groups = {};
    missing.forEach(c => (groups[c.nuance] = groups[c.nuance] || []).push(c));
    const span = 100 / NUANCES.length;
    Object.entries(groups).forEach(([code, list]) => {
      list.sort((a, b) => a.name.localeCompare(b.name, "fr"));
      const idx = nuanceIdx[code] !== undefined ? nuanceIdx[code] : nuanceIdx.DIV;
      list.forEach((c, i) => {
        c.spectre = Math.round((idx * span + ((i + 1) / (list.length + 1)) * span) * 10) / 10;
      });
    });
  }

  data.meta = data.meta || {};
  return data;
}

/* ---------- Orchestration ---------- */
async function loadInitialData(onReady) {
  Progress.set(8, "Chargement de l'instantané…");
  let snapshotOk = false;
  try {
    const snap = await fetchJsonWithTimeout(APP_CONFIG.SNAPSHOT_URL + "?t=" + Date.now(), 15000);
    APP_DATA = normalizeData(snap);
    DATA_STATE.source = "instantané GitHub";
    DATA_STATE.generatedAt = APP_DATA.meta.generated_at || "";
    snapshotOk = true;
    Progress.set(45, "Instantané chargé — interrogation de la base en direct…");
    onReady();
  } catch (e) {
    Progress.set(30, "Instantané indisponible — interrogation de la base en direct…");
  }
  await refreshFromWebApp(onReady, { silentIfOlder: true, hadSnapshot: snapshotOk });
}

async function refreshFromWebApp(onReady, opts = {}) {
  Progress.set(opts.hadSnapshot === undefined ? 15 : 55, "Chargement des données les plus récentes…");
  let ticker = 55;
  const tick = setInterval(() => { ticker = Math.min(92, ticker + 3); Progress.set(ticker); }, 600);
  try {
    const live = await fetchLiveFromWebApp();
    clearInterval(tick);
    Progress.set(94, "Données reçues — mise en forme…");
    const normalized = normalizeData(live);
    const newAt = normalized.meta.generated_at || "";
    if (!APP_DATA || !opts.silentIfOlder || newAt >= (DATA_STATE.generatedAt || "")) {
      APP_DATA = normalized;
      DATA_STATE.source = "base en direct";
      DATA_STATE.generatedAt = newAt;
      onReady();
    }
    DATA_STATE.liveError = "";
    Progress.done(statusLabel());
  } catch (e) {
    clearInterval(tick);
    DATA_STATE.liveError = e.message || String(e);
    if (APP_DATA) {
      Progress.done(statusLabel() + " (base en direct injoignable)", true);
    } else {
      Progress.done("Aucune donnée disponible", true);
      const grid = document.getElementById("kpi-grid");
      if (grid) {
        grid.innerHTML = `<div class="panel-box" style="grid-column:1/-1; background:var(--red-soft);">
          <strong>Impossible de charger les données.</strong> Ni l'instantané <code>${APP_CONFIG.SNAPSHOT_URL}</code>
          ni la Web App n'ont répondu (${esc(DATA_STATE.liveError)}). Vous pouvez importer un fichier JSON dans l'onglet « Benchmarks & Config ».</div>`;
      }
    }
  }
}

function statusLabel() {
  const d = DATA_STATE.generatedAt ? new Date(DATA_STATE.generatedAt) : null;
  const when = d && !isNaN(d) ? d.toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "date inconnue";
  return `Source : ${DATA_STATE.source} · générée le ${when}`;
}
