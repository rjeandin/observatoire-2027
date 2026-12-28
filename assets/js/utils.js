/* ==========================================================================
   Observatoire Présidentielle 2027 — Fonctions utilitaires partagées
   Version : v1.6 (2026-12-08)
   v1.6 : helpers de neutralité (origine des actualités, précision des sources, ordre tiré au sort)
   v1.5.1 : photos Wikimedia en miniatures
   ========================================================================== */

/** Échappe le texte avant insertion HTML (les titres RSS et la BDD sont des données externes). */
function esc(v) {
  return String(v === null || v === undefined ? "" : v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** URL sûre (http/https uniquement), sinon "#". */
function safeUrl(u) {
  const s = String(u || "").trim();
  return /^https?:\/\//i.test(s) ? esc(s) : "#";
}

/** Valeur affichable : "—" si vide. */
function dash(v, suffix = "") {
  return v === null || v === undefined || v === "" ? "—" : esc(v) + suffix;
}

function fmtNum(v, digits = 1) {
  if (v === null || v === undefined || v === "" || isNaN(Number(v))) return "—";
  return Number(v).toLocaleString("fr-FR", { maximumFractionDigits: digits });
}

function signed(v) {
  if (v === null || v === undefined || isNaN(Number(v))) return "—";
  return (Number(v) > 0 ? "+" : "") + fmtNum(v);
}

/** Date affichée en heure de Paris (les dates Sheets arrivent en UTC : 2026-07-06T22:00Z = 07/07). */
function formatDateFr(dStr) {
  if (!dStr) return "—";
  // Dates partielles (année seule ou année-mois) : on n'invente pas de jour
  const s = String(dStr).trim();
  if (/^\d{4}$/.test(s)) return s;
  const ym = s.match(/^(\d{4})-(\d{2})$/);
  if (ym) return `${ym[2]}/${ym[1]}`;
  const d = new Date(s);
  if (isNaN(d.getTime())) return esc(dStr);
  return d.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "numeric" });
}

function getInitials(name) {
  return String(name || "?").split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();
}

/**
 * Wikimedia refuse (HTTP 429) les originaux pleine résolution chargés depuis un autre site :
 * on demande une miniature de taille standard (paramètre width de Special:FilePath / Special:Redirect).
 */
function photoUrl(u, size) {
  const s = String(u || "").trim();
  if (!/^https?:\/\//i.test(s)) return "";
  if (/commons\.wikimedia\.org\/wiki\/Special:(FilePath|Redirect\/file)\//i.test(s) && !/[?&]width=/.test(s)) {
    const w = size > 60 ? 250 : 120; // tailles de miniatures standard Wikimedia
    return s + (s.includes("?") ? "&" : "?") + "width=" + w;
  }
  return s;
}

function avatarHtml(c, size = 56) {
  const initials = esc(getInitials(c.name));
  const bg = esc(c.color || "#1e3a8a");
  if (c.photoUrl) {
    return `<div style="position:relative; width:${size}px; height:${size}px; flex-shrink:0;">
      <div class="avatar" aria-hidden="true" style="position:absolute; inset:0; width:${size}px; height:${size}px; background:${bg};">${initials}</div>
      <img src="${esc(photoUrl(c.photoUrl, size * 2))}" alt="${esc(c.name)}" class="avatar" loading="lazy" style="position:absolute; inset:0; width:${size}px; height:${size}px; background:transparent;"
           onerror="this.remove();" />
    </div>`;
  }
  return `<div class="avatar" style="width:${size}px; height:${size}px; background:${bg};">${initials}</div>`;
}

function getConfigVal(key) {
  const item = ((APP_DATA && APP_DATA.config) || []).find(c => c.Parametre === key);
  return item ? item.Valeur : "";
}

function allCandidates() {
  return (APP_DATA && APP_DATA.candidates) || [];
}

function candById(id) {
  return allCandidates().find(c => c.id === id);
}

/* v2.28 — « Candidature annoncée » : la personne a dit qu'elle serait candidate mais ne s'est pas
   encore déclarée officiellement. Elle reste comparée partout (questions, axes, fiches) mais
   n'est pas comptée parmi les « déclarés ». */
const STATUT_ANNONCE = "Candidature annoncée";
function isAnnounced(c) { return c.statut === STATUT_ANNONCE; }
function isDeclared(c) {
  return c.statut === "Déclaré" || isAnnounced(c);
}
function annonceBadge(c) {
  return isAnnounced(c) ? `<span class="badge-annonce" title="A annoncé qu'il serait candidat, sans s'être encore déclaré officiellement">candidature annoncée, non officialisée</span>` : "";
}

let silenceOverride = false;

function isElectoralSilenceActive() {
  if (silenceOverride) return false;
  const force = String(getConfigVal("silence_force") || "AUTO").toUpperCase();
  if (force === "OUI") return true;
  if (force === "NON") return false;
  const now = new Date();
  return ["date_tour_1", "date_tour_2"].some(k => {
    const v = getConfigVal(k);
    if (!v) return false;
    const t = new Date(String(v).slice(0, 10) + "T00:00:00");
    if (isNaN(t)) return false;
    return now >= new Date(t.getTime() - 24 * 3600e3) && now <= new Date(t.getTime() + 20 * 3600e3);
  });
}

function pollText(c, withMargin = false) {
  if (isElectoralSilenceActive()) return "Masqué";
  if (c.poll === null || c.poll === undefined) return "—";
  return fmtNum(c.poll) + " %" + (withMargin && c.pollMarge !== null ? ` (±${fmtNum(c.pollMarge)})` : "");
}

/** Temps de parole Arcom affichable. */
function paroleText(c) {
  return c.tempsParole ? fmtNum(c.tempsParole, 0) + " min" : "Non renseigné";
}

/**
 * Une source est « précise » si elle pointe vers un document (chemin d'URL),
 * et pas seulement vers la page d'accueil d'un site (https://parti.fr).
 */
function isPreciseUrl(u) {
  try {
    const url = new URL(String(u || "").trim());
    return /^https?:$/.test(url.protocol) && (url.pathname.replace(/\/+$/, "").length > 0 || url.search.length > 1);
  } catch (e) {
    return false;
  }
}

/** Origine factuelle d'une entrée d'actualité : collecte automatique (RSS) ou saisie éditoriale. */
const AUTO_NEWS_MARK = "Actualité recueillie automatiquement";
function newsOrigin(p) {
  return String(p.description || "").startsWith(AUTO_NEWS_MARK) || p.type === "Veille presse" ? "auto" : "manuel";
}
function newsOriginLabel(p) {
  return newsOrigin(p) === "auto" ? "Veille presse (automatique)" : "Saisie éditoriale";
}

/** Ordre tiré au sort, stable pendant la visite (comme l'ordre des panneaux et bulletins). */
const DRAW_ORDER = {};
function drawRank(id) {
  if (DRAW_ORDER[id] === undefined) DRAW_ORDER[id] = Math.random();
  return DRAW_ORDER[id];
}

/* ---------- v2.13 : bouton candidat unique (même couleur, même survol, même clic partout) ---------- */
/** Couleur de texte lisible sur la couleur du candidat. */
function textOn(hex) {
  const m = String(hex || "").match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return "#fff";
  const [r, g, b] = m.slice(1).map(x => parseInt(x, 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? "#0f172a" : "#fff";
}
/** Nom court : prénom abrégé si long (« J.-L. Mélenchon »). */
function shortCandName(c) {
  const parts = String(c.name || "").split(" ");
  if (parts.length < 2 || c.name.length <= 16) return c.name;
  const first = parts[0].split("-").map(p => p[0] + ".").join("-");
  return first + " " + parts.slice(1).join(" ");
}
/**
 * Bouton candidat : pastille à la couleur du candidat. Survol = mini-fiche commune, clic = fiche complète.
 * opts.short : nom court · opts.sub : texte ajouté (ex. parti) · opts.cls : classe en plus.
 */
function candChip(c, opts = {}) {
  if (!c) return "";
  const label = opts.short ? shortCandName(c) : c.name;
  const retired = !isDeclared(c);
  return `<span class="cand-chip${retired ? " retired" : ""}${opts.cls ? " " + opts.cls : ""}" data-cand="${esc(c.id)}" role="button" tabindex="0"
      style="--cc:${esc(c.color || "#64748b")}; --cc-ink:${textOn(c.color)};" aria-label="${esc(c.name)} : ouvrir la fiche">${esc(label)}${retired ? " <small>(retiré)</small>" : ""}</span>${opts.sub ? `<small class="cand-chip-sub">${esc(opts.sub)}</small>` : ""}`;
}

/* ---------- v2.13 : situation judiciaire (rouge si condamnation ou procédure en cours) ---------- */
/** Renvoie { level: "condamnation" | "en_cours" | null, label } à partir du statut exact saisi (rien n'est déduit d'autre). */
function judStatus(c) {
  const j = (c && c.juridique && c.juridique[0]) || null;
  if (!j) return { level: null, label: "" };
  // les tournures négatives (« aucune condamnation ni mise en examen », « sans condamnation pénale »…) sont retirées avant l'analyse
  const s = String(j.statut_exact || "").toLowerCase()
    .replace(/(aucune?|sans|ni)\s+(procédure|condamnation|mise en examen|poursuite|enquête)[^/;()—-]*/g, " ")
    .replace(/relaxée?s?[^/;()—-]*/g, " ");
  if (/condamn/.test(s)) return { level: "condamnation", label: "Condamnation" + (/pourvoi|cassation|appel en cours/.test(s) ? " (recours en cours)" : "") };
  if (/enquête|information judiciaire|mise? en examen|témoin assisté|pourvoi|procès|renvoyée? devant/.test(s)) return { level: "en_cours", label: "Procédure en cours" + (/témoin assisté/.test(s) ? " (témoin assisté)" : "") };
  return { level: null, label: "" };
}
function judBadge(c) {
  const st = judStatus(c);
  if (!st.level) return "";
  return `<span class="jud-flag ${st.level}" title="${esc((c.juridique[0] || {}).statut_exact || "")}">⚖️ ${esc(st.label)}</span>`;
}
