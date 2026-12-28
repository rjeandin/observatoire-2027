/* ==========================================================================
   Observatoire Présidentielle 2027 — Sélection globale des candidats
   Version : v1.5 (2026-12-08)

   Rétablit la barre de sélection de la v1.3 : visible sur tous les onglets,
   pastilles par candidat, actions Top 8 / Tous / Aucun, tri, tiroir dépliable.
   La sélection filtre l'ensemble des graphiques et tableaux et alimente le
   comparateur. Elle est mémorisée dans le navigateur (localStorage).
   ========================================================================== */

const SELECTION = new Set();
const MAX_COMPARE = 6;
const MAX_CHIPS = 12;

function loadSelection() {
  SELECTION.clear();
  const known = new Set(allCandidates().map(c => c.id));
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(APP_CONFIG.STORAGE_KEY) || "null"); } catch (e) { saved = null; }
  if (Array.isArray(saved)) {
    saved.filter(id => known.has(id)).forEach(id => SELECTION.add(id));
    return;
  }
  presetIds(APP_CONFIG.DEFAULT_SELECTION).forEach(id => SELECTION.add(id));
}

function saveSelection() {
  try { localStorage.setItem(APP_CONFIG.STORAGE_KEY, JSON.stringify([...SELECTION])); } catch (e) { /* navigation privée */ }
}

function presetIds(preset) {
  const cands = allCandidates();
  if (preset === "all") return cands.map(c => c.id);
  if (preset === "none") return [];
  if (preset === "declared") return cands.filter(isDeclared).map(c => c.id);
  // top8 : 8 candidats déclarés aux plus fortes intentions de vote
  return cands.filter(isDeclared).sort((a, b) => (b.poll || 0) - (a.poll || 0)).slice(0, 8).map(c => c.id);
}

function isSelected(id) {
  return SELECTION.has(id);
}

/** Candidats sélectionnés, dans l'ordre de la liste source. */
function selectedCandidates() {
  return allCandidates().filter(c => SELECTION.has(c.id));
}

function sortCandidates(list, mode) {
  const arr = [...list];
  if (mode === "poll") return arr.sort((a, b) => (b.poll || 0) - (a.poll || 0));
  if (mode === "name") return arr.sort((a, b) => a.name.localeCompare(b.name, "fr"));
  if (mode === "draw") return arr.sort((a, b) => drawRank(a.id) - drawRank(b.id));
  return arr.sort((a, b) => (a.spectre || 0) - (b.spectre || 0));
}

function selectPresetCandidates(preset) {
  SELECTION.clear();
  presetIds(preset).forEach(id => SELECTION.add(id));
  onSelectionChanged();
}

function toggleCandidateSelection(id, ev) {
  if (ev) ev.stopPropagation();
  if (SELECTION.has(id)) SELECTION.delete(id); else SELECTION.add(id);
  onSelectionChanged();
}

function onSelectionChanged() {
  saveSelection();
  hideHoverCard();
  renderSelectionBar();
  if (typeof renderSelectionDependent === "function") renderSelectionDependent();
}

function toggleSelectionDrawer() {
  const drawer = document.getElementById("selectionDrawer");
  const btn = document.getElementById("btnToggleSelection");
  const open = drawer.classList.toggle("open");
  btn.textContent = open ? "▲ Replier la liste" : "▼ Déplier la liste";
  btn.setAttribute("aria-expanded", open ? "true" : "false");
}

function renderSelectionBar() {
  const cands = allCandidates();
  const mode = document.getElementById("drawer-sort")?.value || "spectre";
  const sorted = sortCandidates(cands, mode);
  const sel = sorted.filter(c => SELECTION.has(c.id));

  document.getElementById("selectionCounter").textContent = `Sélection : ${sel.length} / ${cands.length}`;

  const chips = sel.slice(0, MAX_CHIPS).map(c => `
    <span class="cand-pill" style="background:${esc(c.color)};" role="button" tabindex="0"
          onclick="openCandidateModal('${esc(c.id)}')"
          onmouseenter="showHoverCard('${esc(c.id)}', event)" onmousemove="moveHoverCard(event)" onmouseleave="hideHoverCard()">
      ${esc(c.name)}
      <button type="button" class="pill-remove" aria-label="Retirer ${esc(c.name)} de la sélection"
              onclick="toggleCandidateSelection('${esc(c.id)}', event)">×</button>
    </span>`).join("");
  const more = sel.length > MAX_CHIPS
    ? `<button type="button" class="btn" onclick="toggleSelectionDrawer()">+${sel.length - MAX_CHIPS} autres</button>` : "";
  document.getElementById("selectedChipsStrip").innerHTML = sel.length
    ? chips + more
    : `<span style="font-size:0.82rem; color:var(--ink-muted);">Aucun candidat sélectionné — utilisez « Top 8 », « Tous » ou dépliez la liste.</span>`;

  document.getElementById("candidatesCheckboxGrid").innerHTML = sorted.map(c => {
    const on = SELECTION.has(c.id);
    const extra = mode === "poll" ? pollText(c) : (isAnnounced(c) ? esc(c.nuance) + " · annoncée" : isDeclared(c) ? esc(c.nuance) : "Retiré");
    return `<button type="button" class="cand-check-btn ${on ? "active" : "inactive"}"
              style="${on ? `background:${esc(c.color)}; border-color:${esc(c.color)};` : `border-left:5px solid ${esc(c.color)};`}"
              aria-pressed="${on}"
              onclick="toggleCandidateSelection('${esc(c.id)}')"
              onmouseenter="showHoverCard('${esc(c.id)}', event)" onmousemove="moveHoverCard(event)" onmouseleave="hideHoverCard()">
        <span>${on ? "✓" : "○"} ${esc(c.name)}</span>
        <small>${extra}</small>
      </button>`;
  }).join("");
}

/* ---------- Mini-fiche flottante (partagée : hémicycle, pastilles, tiroir) ---------- */
function showHoverCard(id, ev) {
  const c = candById(id);
  const card = document.getElementById("hemicycleHoverCard");
  if (!c || !card) return;
  card.classList.remove("tip-card");
  card.style.borderLeftColor = c.color;
  card.innerHTML = candHoverHtml(c);
  card.classList.add("visible");
  moveHoverCard(ev);
}

/** v2.13 : contenu unique de la mini-fiche de survol d'un candidat (mêmes rubriques partout). */
function candHoverHtml(c) {
  const st = typeof judStatus === "function" ? judStatus(c) : { level: null };
  const j = (c.juridique && c.juridique[0]) || {};
  const nPos = typeof QBANK !== "undefined" ? QBANK.positions.filter(p => p.cid === c.id).length : 0;
  const claim = typeof parrClaim === "function" ? parrClaim(c) : null;
  const pat = typeof patrimoineOf === "function" ? patrimoineOf(c) : null;
  // 3 marqueurs « Positions en bref » documentés, à titre d'aperçu
  let marks = "";
  if (typeof INDICATORS !== "undefined" && typeof indPosition === "function") {
    const known = INDICATORS.map(ind => ({ ind, q: indQuestion(ind.qid), p: indPosition(c.id, ind.qid) })).filter(x => x.q && x.p);
    marks = known.slice(0, 4).map(x => `<span>${x.ind.ico} ${esc(x.ind.label)}</span><strong>${esc(indShort(x.ind, x.q, x.p.idx))}</strong>`).join("");
    if (known.length) marks = `<div class="hemi-hover-sub">🧭 Positions en bref (${known.length}/${INDICATORS.length} sourcées)</div><div class="hemi-hover-stats">${marks}</div>`;
  }
  return `
    <div class="hemi-hover-head">
      ${avatarHtml(c, 44)}
      <div>
        <div style="font-weight:800; color:var(--navy);">${esc(c.name)}</div>
        <div style="font-size:0.76rem; color:var(--ink-soft);">${esc(c.parti)}${c.nuance ? " · " + esc(c.nuance) : ""}</div>
        ${c.age || c.metier ? `<div style="font-size:0.72rem; color:var(--ink-muted);">${c.age ? esc(c.age) + " ans" : ""}${c.age && c.metier ? " · " : ""}${esc(c.metier || "")}</div>` : ""}
      </div>
    </div>
    ${c.mandats ? `<div class="hemi-hover-mandats">${esc(c.mandats)}</div>` : ""}
    ${typeof allianceShort === "function" && allianceShort(c) ? `<div class="ally-flag">${allianceShort(c)}</div>` : ""}
    ${st.level ? `<div class="jud-flag ${st.level}">⚖️ ${esc(st.label)} : ${esc(j.statut_exact || "")}</div>` : ""}
    <div class="hemi-hover-stats">
      <span>Statut</span><strong>${esc(c.statut)}</strong>
      <span>Sondage T1</span><strong>${pollText(c, true)}</strong>
      <span>Parrainages</span><strong>${fmtNum(c.parrainagesValides, 0)} validés${claim ? ` · ${fmtNum(claim.nombre, 0)} annoncés` : ""}</strong>
      <span>Temps de parole</span><strong>${paroleText(c)}</strong>
      ${pat ? `<span>Patrimoine déclaré</span><strong>${esc(patrimoineText(pat))}</strong>` : ""}
      <span>Positions sourcées</span><strong>${nPos}</strong>
    </div>
    ${marks}
    <div style="font-size:0.72rem; color:var(--ink-muted); margin-top:6px;">Clic : ouvrir la fiche complète</div>`;
}

function moveHoverCard(ev) {
  const card = document.getElementById("hemicycleHoverCard");
  if (!card || !ev || !card.classList.contains("visible")) return;
  const pad = 16;
  const w = card.offsetWidth || 300;
  const h = card.offsetHeight || 160;
  let x = ev.clientX + pad;
  let y = ev.clientY + pad;
  if (x + w > window.innerWidth - 8) x = ev.clientX - w - pad;
  if (y + h > window.innerHeight - 8) y = ev.clientY - h - pad;
  card.style.left = Math.max(8, x) + "px";
  card.style.top = Math.max(8, y) + "px";
}

function hideHoverCard() {
  document.getElementById("hemicycleHoverCard")?.classList.remove("visible");
}
