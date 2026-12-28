/* v2.26 — Icônes et identité des sources.
   - ico(id) : icône Lucide (sprite intégré dans index.html, licence ISC).
   - Les émojis placés en tête des titres, onglets et boutons sont remplacés par l'icône
     équivalente : même rendu sur tous les appareils (les émojis changent d'aspect entre
     iPhone, Android et Windows). Les émojis d'avis (😠 → 😍) et les symboles ❔ ★ ✔ restent.
   - Chaque lien « source » affiche le nom du média ou de l'institution (franceinfo, iFRAP…),
     sans charger d'image ni de service tiers. */
function ico(id, cls) {
  return `<svg class="ico${cls ? " " + cls : ""}" aria-hidden="true" focusable="false"><use href="#i-${id}"></use></svg>`;
}
const EMOJI_ICON = {
  "🏠": "house", "🧭": "compass", "🪪": "id-card", "📜": "scroll-text", "📐": "sliders-horizontal",
  "📊": "chart-column", "💶": "banknote", "🔎": "eye", "📰": "newspaper", "🗓️": "calendar-days", "🗓": "calendar-days",
  "🏛️": "book-open-check", "🏛": "book-open-check", "🔍": "search", "⚖️": "scale", "⚖": "scale", "🗳️": "vote", "🗳": "vote",
  "🎯": "target", "⚡": "zap", "📚": "library", "🧮": "calculator", "💾": "save", "⬇️": "download", "⬆️": "upload",
  "🗑️": "trash-2", "🗑": "trash-2", "🏆": "trophy", "🗄️": "archive", "💰": "wallet", "❤️": "heart", "🤝": "handshake",
  "💡": "lightbulb", "📋": "clipboard-list", "🕸️": "radar", "⚙️": "settings", "📌": "pin", "🔀": "shuffle",
  "🆕": "sparkles", "➕": "plus", "🔗": "link", "⚠️": "triangle-alert", "📍": "map-pin"
};
const THEME_ICON = {
  Economie: "euro", Retraites: "hourglass", Social: "hand-heart", Ecologie: "leaf", Securite: "scale",
  Immigration: "plane-landing", Europe: "shield", Institutions: "landmark", Sante_Education: "heart-pulse"
};
function themeIco(axe) { return THEME_ICON[axe] ? ico(THEME_ICON[axe], "ico-theme") : ""; }

const ICON_SCOPE = ".nav-tab, .fold-btn, .choix-savebar, .q-diff, h1, h2, h3, h4, summary, .btn-small, .q-mode-btn, .header-toggle, .rv-mode-btn, .panel-title, .kpi-label, .card-title";
const EMOJI_RE = /^\s*([\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]\u{FE0F}?)\s*/u;
function iconifyEl(el) {
  if (el.dataset.ico) return;
  el.dataset.ico = "1";
  // premier nœud texte non vide (on descend dans <strong>, <span> éventuels)
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP });
  const t = walker.nextNode();
  if (!t) return;
  const m = t.nodeValue.match(EMOJI_RE);
  if (!m || !EMOJI_ICON[m[1]]) return;
  // le texte doit être en tête de l'élément (rien de visible avant)
  const range = document.createRange(); range.setStart(el, 0); range.setEnd(t, 0);
  if (range.toString().trim()) return;
  t.nodeValue = t.nodeValue.slice(m[0].length);
  const span = document.createElement("span");
  span.className = "ico-wrap";
  span.innerHTML = ico(EMOJI_ICON[m[1]]);
  t.parentNode.insertBefore(span, t);
}

const SOURCE_NAMES = {
  "franceinfo.fr": "franceinfo", "francetvinfo.fr": "franceinfo", "lemonde.fr": "Le Monde", "lefigaro.fr": "Le Figaro",
  "liberation.fr": "Libération", "lesechos.fr": "Les Échos", "leparisien.fr": "Le Parisien", "20minutes.fr": "20 Minutes",
  "ouest-france.fr": "Ouest-France", "publicsenat.fr": "Public Sénat", "lcp.fr": "LCP", "bfmtv.com": "BFMTV",
  "cnews.fr": "CNews", "europe1.fr": "Europe 1", "rtl.fr": "RTL", "franceinter.fr": "France Inter", "radiofrance.fr": "Radio France",
  "sudradio.fr": "Sud Radio", "lexpress.fr": "L'Express", "lepoint.fr": "Le Point", "nouvelobs.com": "L'Obs", "marianne.net": "Marianne",
  "challenges.fr": "Challenges", "latribune.fr": "La Tribune", "huffingtonpost.fr": "HuffPost", "mediapart.fr": "Mediapart",
  "touteleurope.eu": "Toute l'Europe", "ifrap.org": "iFRAP", "parismatch.com": "Paris Match", "lejdd.fr": "JDD",
  "conseil-constitutionnel.fr": "Conseil constitutionnel", "hatvp.fr": "HATVP", "data.gouv.fr": "data.gouv.fr",
  "assemblee-nationale.fr": "Assemblée nationale", "senat.fr": "Sénat", "legifrance.gouv.fr": "Légifrance", "insee.fr": "Insee",
  "interieur.gouv.fr": "Ministère de l'Intérieur", "service-public.fr": "Service-public.fr", "wikipedia.org": "Wikipédia",
  "news.google.com": "Google Actualités", "parlons-politique.fr": "Parlons-Politique"
};
function sourceName(url) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    const k = Object.keys(SOURCE_NAMES).find(d => h === d || h.endsWith("." + d));
    return k ? SOURCE_NAMES[k] : h;
  } catch (e) { return ""; }
}
function decorateSource(a) {
  if (a.dataset.src) return;
  a.dataset.src = "1";
  const txt = (a.textContent || "").trim().toLowerCase();
  if (!/^\[?(source|sources|référence|reference|lire)\b/.test(txt)) return;
  const name = sourceName(a.href);
  if (!name) return;
  a.title = a.title || `Ouvrir la source : ${name}`;
  const b = document.createElement("span");
  b.className = "src-name";
  b.textContent = name;
  a.insertAdjacentElement("afterend", b);
}

let ICON_PENDING = false;
function decorateAll() {
  ICON_PENDING = false;
  document.querySelectorAll(ICON_SCOPE).forEach(iconifyEl);
  document.querySelectorAll('a[target="_blank"][href^="http"]').forEach(decorateSource);
}
function scheduleDecorate() { if (!ICON_PENDING) { ICON_PENDING = true; requestAnimationFrame(decorateAll); } }
document.addEventListener("DOMContentLoaded", () => {
  decorateAll();
  new MutationObserver(scheduleDecorate).observe(document.body, { childList: true, subtree: true });
});
