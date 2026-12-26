/* =========================================================================
   v2.11 — Aides d'interface communes
   1. Infobulles riches : tout élément portant data-tip="…" (HTML déjà échappé
      par l'appelant) affiche une carte au survol ; au toucher, un appui l'ouvre,
      un second appui ailleurs la ferme.
   2. Tableaux repliables : tout .table-wrap de plus de FOLD_MIN lignes est
      replié en cartes de résumé (v2.13) avec un bouton « Afficher le tableau ».
      Ajouter data-nofold pour l'exclure.
   ========================================================================= */
const FOLD_MIN = 6, FOLD_SHOW = 3;

function tipShow(el, ev) {
  const card = document.getElementById("hemicycleHoverCard");
  if (!card || !el.dataset.tip) return;
  card.style.borderLeftColor = el.dataset.tipColor || "var(--navy)";
  card.innerHTML = el.dataset.tip;
  card.classList.add("visible", "tip-card");
  if (ev && ev.clientX !== undefined) moveHoverCard(ev);
  else { const r = el.getBoundingClientRect(); moveHoverCard({ clientX: r.left, clientY: r.bottom }); }
}
function tipHide() {
  const card = document.getElementById("hemicycleHoverCard");
  if (card && card.classList.contains("tip-card")) { card.classList.remove("visible", "tip-card"); }
}
// v2.13 : un bouton candidat ([data-cand]) affiche toujours la même mini-fiche (prioritaire sur data-tip)
document.addEventListener("mouseover", e => {
  const cc = e.target.closest?.("[data-cand]");
  if (cc) { tipHide(); showHoverCard(cc.dataset.cand, e); return; }
  const el = e.target.closest?.("[data-tip]");
  if (el) tipShow(el, e);
});
document.addEventListener("mousemove", e => { if (e.target.closest?.("[data-tip],[data-cand]")) moveHoverCard(e); });
document.addEventListener("mouseout", e => {
  const cc = e.target.closest?.("[data-cand]");
  if (cc && !cc.contains(e.relatedTarget)) { hideHoverCard(); const el = e.relatedTarget?.closest?.("[data-tip]"); if (el) tipShow(el, e); return; }
  const el = e.target.closest?.("[data-tip]");
  if (el && !el.contains(e.relatedTarget)) tipHide();
});
document.addEventListener("click", e => {
  const cc = e.target.closest?.("[data-cand]");
  if (!cc || e.target.closest("a, button:not([data-cand]), input, select, label")) return;
  e.preventDefault(); e.stopPropagation(); hideHoverCard();
  if (typeof openFiche === "function") openFiche(cc.dataset.cand);
}, true);
document.addEventListener("keydown", e => {
  const cc = e.target.closest?.("[data-cand]");
  if (cc && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openFiche(cc.dataset.cand); }
});
// Écrans tactiles : appui = afficher, appui ailleurs = fermer
document.addEventListener("touchstart", e => {
  if (e.target.closest?.("[data-cand]")) return;   // un appui sur un candidat ouvre sa fiche
  const el = e.target.closest?.("[data-tip]");
  if (el) tipShow(el, e.touches[0]); else tipHide();
}, { passive: true });
document.addEventListener("focusin", e => {
  const cc = e.target.closest?.("[data-cand]");
  if (cc) { const r = cc.getBoundingClientRect(); showHoverCard(cc.dataset.cand, { clientX: r.left, clientY: r.bottom }); return; }
  const el = e.target.closest?.("[data-tip]"); if (el) tipShow(el);
});
document.addEventListener("focusout", e => { if (e.target.closest?.("[data-cand]")) hideHoverCard(); else if (e.target.closest?.("[data-tip]")) tipHide(); });

/** Échappe un texte et le prépare pour data-tip (HTML autorisé dans le gabarit, pas dans les données). */
function tipAttr(html, color) {
  return ` data-tip="${String(html).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"${color ? ` data-tip-color="${esc(color)}"` : ""} tabindex="0"`;
}

/* ---------- Tableaux repliables ---------- */
const FOLD_STATE = {}; // clé = id du tbody ou index, true = déplié
/**
 * v2.13 : un tableau replié est remplacé par des cartes de résumé (et non par ses premières lignes).
 * Résumé propre au tableau si FOLD_SUMMARIES[id du tbody] existe, sinon résumé générique :
 * nombre de lignes, candidats présents (boutons), lignes signalées en rouge.
 */
var FOLD_SUMMARIES = window.FOLD_SUMMARIES || (window.FOLD_SUMMARIES = {});
function foldSummaryHtml(tbody, rows) {
  const custom = FOLD_SUMMARIES[tbody.id];
  if (custom) { try { const h = custom(rows); if (h) return h; } catch (e) { /* résumé générique */ } }
  const ids = [];
  rows.forEach(tr => tr.querySelectorAll("[data-cand]").forEach(el => { if (!ids.includes(el.dataset.cand)) ids.push(el.dataset.cand); }));
  const red = rows.filter(tr => tr.classList.contains("jud-row-red")).length;
  const cands = ids.map(candById).filter(Boolean);
  const cols = [...(tbody.closest("table")?.querySelectorAll("thead th") || [])].map(th => th.textContent.trim().replace(/\s+/g, " ")).filter(Boolean);
  // v2.21 — résumé par colonne plutôt que la liste des en-têtes : intervalle pour les nombres,
  // répartition pour les colonnes à peu de valeurs distinctes.
  const colCards = [];
  cols.forEach((label, ci) => {
    if (colCards.length >= 4) return;
    const vals = rows.map(tr => (tr.children[ci]?.textContent || "").trim().replace(/\s+/g, " ")).filter(v => v && v !== "—" && v !== "-");
    if (vals.length < 2) return;
    const nums = vals.map(v => parseFloat(v.replace(/\s/g, "").replace(",", ".").replace(/[^0-9.\-]/g, ""))).filter(x => !isNaN(x));
    const units = new Set(vals.map(v => v.replace(/[\d\s,.\-+−]/g, "")));
    const dateLike = vals.some(v => /\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}/.test(v));
    if (dateLike) {
      const ds = vals.map(v => v.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)).filter(Boolean).map(m => m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0")).sort();
      if (ds.length >= 2) colCards.push(`<div class="tw-card"><b>${formatDateFr(ds[0])} → ${formatDateFr(ds[ds.length - 1])}</b><span>${esc(label)}</span></div>`);
      return;
    }
    if (units.size === 1 && nums.length === vals.length && nums.length >= 2) {
      const unit = [...units][0];
      const mn = Math.min(...nums), mx = Math.max(...nums);
      if (mn !== mx) colCards.push(`<div class="tw-card"><b>${fmtNum(mn)} – ${fmtNum(mx)}${unit ? " " + esc(unit) : ""}</b><span>${esc(label)} (min – max)</span></div>`);
      return;
    }
    const cnt = {}; vals.forEach(v => { const k = v.length > 40 ? null : v; if (k) cnt[k] = (cnt[k] || 0) + 1; });
    const keys = Object.keys(cnt);
    if (keys.length >= 2 && keys.length <= 6 && Object.values(cnt).reduce((a, b) => a + b, 0) >= vals.length * 0.8)
      colCards.push(`<div class="tw-card"><span>${esc(label)}</span><div class="tw-dist">${keys.sort((a, b) => cnt[b] - cnt[a]).map(k => `<span><b>${cnt[k]}</b> ${esc(k)}</span>`).join("")}</div></div>`);
  });
  return `<div class="tw-card"><b>${rows.length}</b><span>ligne(s)</span></div>
    ${colCards.join("")}
    ${cands.length ? `<div class="tw-card"><b>${cands.length}</b><span>candidat(s)</span></div>` : ""}
    ${red ? `<div class="tw-card red"><b>${red}</b><span>signalée(s) en rouge</span></div>` : ""}
    ${cands.length ? `<div class="tw-card wide"><span>Candidats concernés</span><div class="tw-chips">${cands.slice(0, 24).map(c => candChip(c, { short: true })).join("")}${cands.length > 24 ? ` <small>+${cands.length - 24}</small>` : ""}</div></div>` : ""}`;
}
function foldTables(root) {
  (root || document).querySelectorAll(".table-wrap:not([data-nofold])").forEach((wrap, i) => {
    const tbody = wrap.querySelector("tbody");
    if (!tbody) return;
    const rows = [...tbody.children].filter(tr => tr.tagName === "TR" && !tr.querySelector(".empty-selection"));
    const key = tbody.id || wrap.id || ("tw" + i);
    let sum = wrap.previousElementSibling && wrap.previousElementSibling.classList.contains("tw-summary") ? wrap.previousElementSibling : null;
    // v2.14 : le bouton est au-dessus du tableau (et du résumé), jamais en bas
    const before = (sum || wrap).previousElementSibling;
    let btn = before && before.classList.contains("tw-fold") ? before : null;
    if (rows.length <= FOLD_MIN) { wrap.classList.remove("tw-folded"); btn?.remove(); sum?.remove(); return; }
    const open = !!FOLD_STATE[key];
    wrap.classList.toggle("tw-folded", !open);
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button"; btn.className = "tw-fold";
      btn.addEventListener("click", () => { FOLD_STATE[key] = !FOLD_STATE[key]; foldTables(wrap.parentElement); });
    }
    if (!sum) { sum = document.createElement("div"); sum.className = "tw-summary"; wrap.insertAdjacentElement("beforebegin", sum); }
    if (sum.previousElementSibling !== btn) sum.insertAdjacentElement("beforebegin", btn);
    const sig = rows.length + "|" + tbody.textContent.length;
    if (!open && sum.dataset.sig !== sig) { sum.innerHTML = foldSummaryHtml(tbody, rows); sum.dataset.sig = sig; }
    sum.hidden = open;
    btn.textContent = open ? "▴ Réduire (vue résumé)" : `▾ Afficher le tableau (${rows.length} lignes)`;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
}
document.addEventListener("DOMContentLoaded", () => {
  foldTables(document);
  if (window.MutationObserver) {
    let t = null;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => foldTables(document), 120); })
      .observe(document.querySelector(".container"), { childList: true, subtree: true });
  }
});
