/* ============================================================
   v2.23 — Tendances et autres propositions
   • Tendance : un candidat indique un SENS sur un grand axe (ex. « plus de
     démocratie directe » → Institutions : Changer) sans choisir une option
     précise d'une question. Elle est affichée comme telle, jamais convertie
     en position précise, et compte pour moitié (TEND_W) dans le % de
     proximité, uniquement s'il n'a pas de position précise sur cet axe.
   • Autres propositions : mesures sourcées qui ne correspondent à aucune
     question (ex. « CDI universel »). Affichées sur la fiche, hors calcul.
   Sources : onglets « Tendances » et « Autres_Propositions » de la feuille,
   repli : data/tendances.json et data/autres_propositions.json.
   ============================================================ */
const TEND_W = 0.5;
let TEND_FALLBACK = null, AUTRES_FALLBACK = null;
async function loadTendancesFallback() {
  const get = async f => { try { return (await (await fetch(`data/${f}?t=${Date.now()}`)).json()).items || []; } catch (e) { return []; } };
  [TEND_FALLBACK, AUTRES_FALLBACK] = await Promise.all([get("tendances.json"), get("autres_propositions.json")]);
}
function allTendances() {
  const live = APP_DATA && Array.isArray(APP_DATA.tendances) ? APP_DATA.tendances : [];
  return live.length ? live : (TEND_FALLBACK || []);
}
function allAutresPropositions() {
  const live = APP_DATA && Array.isArray(APP_DATA.autresPropositions) ? APP_DATA.autresPropositions : [];
  return live.length ? live : (AUTRES_FALLBACK || []);
}
function tendancesOf(cid) { return allTendances().filter(t => t.candidat_id === cid); }
function autresOf(cid) { return allAutresPropositions().filter(a => a.candidat_id === cid); }
/** +1 = pôle de droite de l'écran (posS), -1 = pôle de gauche (negS), 0 = illisible. */
function tendSide(t, ax) {
  const s = String(t.sens || "").trim().toLowerCase();
  if (s === "pos" || s === String(ax.posS).toLowerCase()) return 1;
  if (s === "neg" || s === String(ax.negS).toLowerCase()) return -1;
  return 0;
}
function tendAxis(t) { return typeof AXES !== "undefined" ? AXES.find(a => a.id === t.axe_id) : null; }
/** Tendances d'un candidat sur un axe (une par sens au plus). */
function tendOnAxis(cid, ax) { return tendancesOf(cid).filter(t => t.axe_id === ax.id && tendSide(t, ax)); }

const tendQuote = x => `${x.citation_exacte ? `« ${esc(x.citation_exacte)} »` : ""}`;
function tendItemHtml(t) {
  const ax = tendAxis(t); if (!ax) return "";
  const side = tendSide(t, ax);
  return `<li class="tend-item"><span class="tend-badge ${side > 0 ? "pos" : "neg"}">${ax.ico} ${esc(ax.label)} : ${side > 0 ? esc(ax.posS) + " ▶" : "◀ " + esc(ax.negS)}</span>
    <span class="tend-txt">${esc(t.resume || "")} <small class="q-quote">${tendQuote(t)}</small>
    <a href="${safeUrl(t.source_url)}" target="_blank" rel="noopener">source</a>${t.date_source ? ` · ${esc(formatDateFr(t.date_source))}` : ""}</span></li>`;
}
function autreItemHtml(a) {
  return `<li class="tend-item"><span class="tend-badge autre">${esc(a.theme || "Autre")}${a.type === "Orientation" ? " · orientation" : ""}</span>
    <span class="tend-txt">${esc(a.resume || "")} <small class="q-quote">${tendQuote(a)}</small>
    <a href="${safeUrl(a.source_url)}" target="_blank" rel="noopener">source</a>${a.date_source ? ` · ${esc(formatDateFr(a.date_source))}` : ""}</span></li>`;
}
/** Bloc de fiche : tendances + autres propositions (vide si rien). */
function extraPositionsHtml(c) {
  const t = tendancesOf(c.id).filter(x => tendAxis(x)), a = autresOf(c.id);
  if (!t.length && !a.length) return "";
  return `<div class="tend-box">
    ${t.length ? `<div class="prof-h">↗ Tendances déclarées <small>sens sur un grand axe, sans option précise</small></div>
      <ul class="tend-list">${t.map(tendItemHtml).join("")}</ul>
      <small class="prof-more">Une tendance compte pour moitié dans le % de proximité de « Mon choix », seulement si le candidat n'a pas de position précise sur l'axe.</small>` : ""}
    ${a.length ? `<div class="prof-h" style="margin-top:8px;">📌 Autres propositions <small>hors questionnaire, non comptées dans le %</small></div>
      <ul class="tend-list">${a.map(autreItemHtml).join("")}</ul>` : ""}
  </div>`;
}
/** Contribution des tendances au % de proximité (appelée par computeMatch). */
function tendMatchParts(c) {
  if (typeof AXES === "undefined" || typeof axisUser !== "function" || typeof QANSWERS === "undefined") return [];
  const out = [];
  AXES.forEach(ax => {
    const ts = tendOnAxis(c.id, ax); if (!ts.length) return;
    if (ax.qs.some(([qid]) => QANSWERS[qid] && positionOf(c.id, qid))) return; // pas de double compte
    const u = axisUser(ax); if (!u) return;
    const t = ts[0], side = tendSide(t, ax);
    out.push({ t, ax, side, agree: side > 0 ? u.v : 1 - u.v, u });
  });
  return out;
}
document.addEventListener("DOMContentLoaded", () => {
  loadTendancesFallback().then(() => { if (typeof APP_DATA !== "undefined" && APP_DATA && typeof refreshAll === "function") { try { refreshAll(); } catch (e) {} } });
});
