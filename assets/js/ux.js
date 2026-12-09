/* =========================================================================
   v2.11 — Aides d'interface communes
   1. Infobulles riches : tout élément portant data-tip="…" (HTML déjà échappé
      par l'appelant) affiche une carte au survol ; au toucher, un appui l'ouvre,
      un second appui ailleurs la ferme.
   2. Tableaux repliables : tout .table-wrap de plus de FOLD_MIN lignes est
      replié en « vue mini » (les FOLD_SHOW premières lignes) avec un bouton
      « Afficher les N lignes ». Ajouter data-nofold pour l'exclure.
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
document.addEventListener("mouseover", e => {
  const el = e.target.closest?.("[data-tip]");
  if (el) tipShow(el, e);
});
document.addEventListener("mousemove", e => { if (e.target.closest?.("[data-tip]")) moveHoverCard(e); });
document.addEventListener("mouseout", e => {
  const el = e.target.closest?.("[data-tip]");
  if (el && !el.contains(e.relatedTarget)) tipHide();
});
// Écrans tactiles : appui = afficher, appui ailleurs = fermer
document.addEventListener("touchstart", e => {
  const el = e.target.closest?.("[data-tip]");
  if (el) tipShow(el, e.touches[0]); else tipHide();
}, { passive: true });
document.addEventListener("focusin", e => { const el = e.target.closest?.("[data-tip]"); if (el) tipShow(el); });
document.addEventListener("focusout", e => { if (e.target.closest?.("[data-tip]")) tipHide(); });

/** Échappe un texte et le prépare pour data-tip (HTML autorisé dans le gabarit, pas dans les données). */
function tipAttr(html, color) {
  return ` data-tip="${String(html).replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"${color ? ` data-tip-color="${esc(color)}"` : ""} tabindex="0"`;
}

/* ---------- Tableaux repliables ---------- */
const FOLD_STATE = {}; // clé = id du tbody ou index, true = déplié
function foldTables(root) {
  (root || document).querySelectorAll(".table-wrap:not([data-nofold])").forEach((wrap, i) => {
    const tbody = wrap.querySelector("tbody");
    if (!tbody) return;
    const rows = [...tbody.children].filter(tr => tr.tagName === "TR");
    const key = tbody.id || wrap.id || ("tw" + i);
    let btn = wrap.nextElementSibling && wrap.nextElementSibling.classList.contains("tw-fold") ? wrap.nextElementSibling : null;
    if (rows.length <= FOLD_MIN) { wrap.classList.remove("tw-folded"); btn?.remove(); return; }
    const open = !!FOLD_STATE[key];
    wrap.classList.toggle("tw-folded", !open);
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button"; btn.className = "tw-fold";
      btn.addEventListener("click", () => { FOLD_STATE[key] = !FOLD_STATE[key]; foldTables(wrap.parentElement); });
      wrap.insertAdjacentElement("afterend", btn);
    }
    btn.textContent = open ? "▴ Réduire le tableau" : `▾ Afficher les ${rows.length} lignes (${rows.length - FOLD_SHOW} masquées)`;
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
