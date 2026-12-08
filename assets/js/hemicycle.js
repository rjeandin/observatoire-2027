/* ==========================================================================
   Observatoire Présidentielle 2027 — Hémicycle 5 arcs
   Version : v1.5 (2026-12-08)

   Rétablit la vue de la v1.3 : les candidats sont placés de gauche à droite
   selon leur position `spectre` (colonne de l'onglet Candidats, sinon ordre de
   la grille des nuances), sur 5 arcs comme à l'Assemblée nationale.
   Rayon des pastilles : r = 6.5 + (sondage T1 / 40) × 11.
   Survol : mini-fiche. Clic / Entrée : fiche complète.
   Légende : filtre par nuance (clic pour isoler, re-clic pour tout afficher).
   ========================================================================== */

let HEMI_FILTER = null; // code de nuance isolé, ou null

const HEMI = {
  W: 700, H: 370, CX: 350, CY: 335,
  RADII: [110, 152, 194, 236, 278]
};

function seatRadius(c) {
  const p = isElectoralSilenceActive() ? 0 : (Number(c.poll) || 0);
  return 6.5 + (Math.min(p, 40) / 40) * 11;
}

/** Calcule n positions réparties sur les 5 arcs, triées de gauche à droite. */
function computeSeats(n) {
  const radii = HEMI.RADII;
  const total = radii.reduce((s, r) => s + r, 0);
  const counts = radii.map(r => Math.floor((n * r) / total));
  let rest = n - counts.reduce((s, k) => s + k, 0);
  for (let i = radii.length - 1; rest > 0; i = (i - 1 + radii.length) % radii.length) { counts[i]++; rest--; }

  const seats = [];
  radii.forEach((r, ai) => {
    const k = counts[ai];
    for (let j = 0; j < k; j++) {
      const ang = Math.PI * (1 - (j + 0.5) / k); // π (gauche) → 0 (droite)
      seats.push({ ang, r, x: HEMI.CX + r * Math.cos(ang), y: HEMI.CY - r * Math.sin(ang) });
    }
  });
  return seats.sort((a, b) => b.ang - a.ang || a.r - b.r);
}

function renderHemicycle() {
  const svg = document.getElementById("hemicycleSvg");
  if (!svg) return;
  const cands = sortCandidates(allCandidates(), "spectre");
  const seats = computeSeats(cands.length);

  const arcs = HEMI.RADII.map(r =>
    `<path d="M ${HEMI.CX - r} ${HEMI.CY} A ${r} ${r} 0 0 1 ${HEMI.CX + r} ${HEMI.CY}" fill="none" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 5" />`
  ).join("");

  const seatsSvg = cands.map((c, i) => {
    const s = seats[i];
    const r = seatRadius(c);
    const sel = isSelected(c.id);
    const filtered = HEMI_FILTER && c.nuance !== HEMI_FILTER;
    const opacity = filtered ? 0.12 : (sel ? 1 : 0.28);
    const retired = !isDeclared(c);
    const initials = r >= 11 ? `<text x="${s.x.toFixed(1)}" y="${(s.y + 3.5).toFixed(1)}" font-size="${r >= 14 ? 10 : 8.5}" font-weight="800" fill="#fff" text-anchor="middle" pointer-events="none">${esc(getInitials(c.name))}</text>` : "";
    return `<g class="hemi-seat" tabindex="0" role="button" opacity="${opacity}"
              aria-label="${esc(c.name)} — ${esc(c.parti)} — ${esc(pollText(c))}"
              onmouseenter="showHoverCard('${esc(c.id)}', event)" onmousemove="moveHoverCard(event)" onmouseleave="hideHoverCard()"
              onfocus="showHoverCardAt('${esc(c.id)}', this)" onblur="hideHoverCard()"
              onclick="openCandidateModal('${esc(c.id)}')"
              onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openCandidateModal('${esc(c.id)}');}">
        <circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${esc(c.color)}"
                stroke="${retired ? "#64748b" : "#ffffff"}" stroke-width="${retired ? 2 : 1.5}" ${retired ? 'stroke-dasharray="3 2"' : ""} />
        ${initials}
      </g>`;
  }).join("");

  svg.innerHTML = `
    ${arcs}
    <line x1="${HEMI.CX - 300}" y1="${HEMI.CY + 1}" x2="${HEMI.CX + 300}" y2="${HEMI.CY + 1}" stroke="#cbd5e1" stroke-width="1.5" />
    <text x="${HEMI.CX - 298}" y="${HEMI.CY + 22}" font-size="12" font-weight="700" fill="#475569">◀ Gauche</text>
    <text x="${HEMI.CX + 298}" y="${HEMI.CY + 22}" font-size="12" font-weight="700" fill="#475569" text-anchor="end">Droite ▶</text>
    ${seatsSvg}`;

  renderHemicycleLegend(cands);
}

function showHoverCardAt(id, el) {
  const rect = el.getBoundingClientRect();
  showHoverCard(id, { clientX: rect.right, clientY: rect.top });
}

function renderHemicycleLegend(cands) {
  const present = NUANCES.filter(n => cands.some(c => c.nuance === n.code));
  const extra = [...new Set(cands.map(c => c.nuance))].filter(code => !NUANCES.some(n => n.code === code));
  const items = present.map(n => ({ code: n.code, label: n.label, color: n.color }))
    .concat(extra.map(code => ({ code, label: code, color: "#94a3b8" })));

  document.getElementById("hemicycleLegend").innerHTML = items.map(n => {
    const count = cands.filter(c => c.nuance === n.code).length;
    return `<button type="button" class="legend-item ${HEMI_FILTER === n.code ? "active" : ""}" onclick="toggleHemiFilter('${esc(n.code)}')"
              title="${esc(n.label)} (${count})">
        <span class="legend-dot" style="background:${esc(n.color)};"></span>${esc(n.code)} · ${esc(n.label)} <small>(${count})</small>
      </button>`;
  }).join("");

  const status = document.getElementById("hemiFilterStatus");
  if (status) {
    const n = items.find(i => i.code === HEMI_FILTER);
    status.textContent = n ? `Filtre : ${n.label} — cliquer à nouveau pour tout afficher` : "Toutes les nuances affichées";
  }

  const fromGrid = cands.filter(c => c.spectreSource !== "BDD").length;
  const note = document.getElementById("hemiNote");
  if (note) {
    note.textContent = fromGrid
      ? `Position gauche → droite : ordre de la grille des nuances politiques du ministère de l'Intérieur pour ${fromGrid} candidat(s) (colonne « spectre » non renseignée dans la BDD). Pastilles pâles = hors sélection · contour pointillé = candidature retirée.`
      : "Position gauche → droite : colonne « spectre » de la BDD. Pastilles pâles = hors sélection · contour pointillé = candidature retirée.";
  }
}

function toggleHemiFilter(code) {
  HEMI_FILTER = HEMI_FILTER === code ? null : code;
  renderHemicycle();
}
