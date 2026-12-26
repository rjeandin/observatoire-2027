/* =========================================================================
   v2.11 — 📐 Grands axes : cartographie des candidats
   Chaque axe est défini par deux pôles explicites et par une liste de
   questions (les mêmes que « Mon choix »). La place d'un candidat sur un axe
   est la moyenne de ses positions SOURCÉES sur ces questions, ramenées sur
   une échelle 0 (pôle de gauche de l'écran) → 1 (pôle de droite).
   Rien n'est estimé : sans position sourcée, le candidat n'est pas placé.
   Le pôle de gauche de l'écran n'a aucun sens politique « gauche ».
   « Vous » = vos réponses aux mêmes questions (onglet Mon choix).
   ========================================================================= */
const AXES = [
  { id: "etat", ico: "💶", label: "Rôle de l'État dans l'économie",
    neg: "Moins d'intervention : moins de dépenses publiques, d'impôts sur le patrimoine et d'entreprises publiques",
    pos: "Plus d'intervention : plus de dépenses publiques, de redistribution et d'entreprises publiques",
    negS: "Moins d'État", posS: "Plus d'État",
    qs: [["Q03", 1], ["Q01", 1], ["Q04", 1], ["Q05", 1], ["Q06", 1], ["Q36", 1], ["Q37", 1], ["Q44", 1]] },
  { id: "retraites", ico: "👵", label: "Retraites",
    neg: "Partir plus tôt, financement par répartition uniquement", pos: "Partir plus tard, avec une part de capitalisation",
    negS: "Plus tôt", posS: "Plus tard",
    qs: [["Q07", 1], ["Q08", 1]] },
  { id: "social", ico: "🤝", label: "Chômage et minima sociaux",
    neg: "Conditions durcies (indemnisation du chômage, RSA)", pos: "Droits élargis (indemnisation du chômage, RSA)",
    negS: "Durcir", posS: "Élargir",
    qs: [["Q10", 1], ["Q11", 1]] },
  { id: "climat", ico: "🌱", label: "Climat et environnement",
    neg: "Moins de contraintes : repousser la neutralité carbone, alléger les normes, freiner l'éolien",
    pos: "Transition plus rapide : neutralité carbone tenue ou avancée, normes maintenues, éolien accéléré",
    negS: "Moins de contraintes", posS: "Transition plus rapide",
    qs: [["Q14", 1], ["Q15", 1], ["Q38", 1], ["Q13", 1]] },
  { id: "nucleaire", ico: "⚛️", label: "Nucléaire",
    neg: "Sortir progressivement du nucléaire", pos: "Construire de nouveaux réacteurs",
    negS: "Sortir", posS: "Nouveaux réacteurs",
    qs: [["Q12", 1]] },
  { id: "penal", ico: "🛡️", label: "Justice pénale",
    neg: "Peines alternatives, pas de peines planchers, atténuation pour les mineurs",
    pos: "Plus de fermeté : peines planchers, plus de places de prison, mineurs jugés plus tôt comme des majeurs",
    negS: "Alternatives", posS: "Fermeté",
    qs: [["Q16", 1], ["Q17", 1], ["Q18", 1]] },
  { id: "immigration", ico: "🛂", label: "Immigration",
    neg: "Plus ouverte : plus de titres de séjour, droit du sol, AME et regroupement familial maintenus",
    pos: "Plus restrictive : moins de titres de séjour, droit du sol restreint, AME et prestations limitées",
    negS: "Plus ouverte", posS: "Plus restrictive",
    qs: [["Q19", 1], ["Q20", 1], ["Q21", 1], ["Q22", 1], ["Q09", 1]] },
  { id: "europe", ico: "🇪🇺", label: "Union européenne",
    neg: "Moins d'Union européenne : en sortir, reprendre des compétences, primauté du droit national",
    pos: "Plus d'Union européenne : davantage d'intégration, rester dans l'euro",
    negS: "Moins d'UE", posS: "Plus d'UE",
    qs: [["Q23", 1], ["Q24", 1], ["Q25", 1]] },
  { id: "defense", ico: "🌍", label: "Défense et alliances",
    neg: "Moins d'engagement : quitter l'OTAN, arrêter l'aide militaire à l'Ukraine, réduire le budget",
    pos: "Plus d'engagement : rester dans l'OTAN, accroître l'aide à l'Ukraine, augmenter le budget",
    negS: "Moins d'engagement", posS: "Plus d'engagement",
    qs: [["Q26", 1], ["Q27", 1], ["Q28", 1]] },
  { id: "institutions", ico: "🏛️", label: "Institutions",
    neg: "Garder les institutions actuelles (Ve République, scrutin majoritaire, pas de RIC)",
    pos: "Les changer profondément (VIe République, proportionnelle, RIC)",
    negS: "Garder", posS: "Changer",
    qs: [["Q29", 1], ["Q30", 1], ["Q31", 1], ["Q42", 1]] }
];
const AXES_UNUSED = ["Q02", "Q32", "Q33", "Q34", "Q35", "Q39", "Q40", "Q41", "Q43", "Q45", "Q46", "Q47", "Q48"];

/** Initiales du nom (Marine Le Pen → MLP) : courtes et sans ambiguïté entre Philippe et Philippot. */
const axInitials = c => String(c.name || "").split(/[\s-]+/).filter(w => w && !/^(de|d'|du)$/i.test(w)).map(w => w[0].toUpperCase()).join("").slice(0, 3);
const axPct = v => (4 + v * 92).toFixed(1);
const axQ = id => (typeof QBANK !== "undefined" ? QBANK.questions : []).find(q => q.id === id);
const axNorm = (q, idx, dir) => { const n = q.options.length; const v = n > 1 ? (idx - 1) / (n - 1) : 0.5; return dir < 0 ? 1 - v : v; };

/** Place d'un candidat sur un axe : moyenne de ses positions sourcées (null si aucune). */
function axisValue(cid, ax) {
  const parts = [];
  ax.qs.forEach(([qid, dir]) => {
    const q = axQ(qid); if (!q) return;
    const p = positionOf(cid, qid); if (!p) return;
    parts.push({ q, p, v: axNorm(q, p.idx, dir) });
  });
  const known = ax.qs.filter(([qid]) => axQ(qid)).length;
  return { v: parts.length ? parts.reduce((s, x) => s + x.v, 0) / parts.length : null, parts, known };
}
/** Place de l'utilisateur : ses réponses aux mêmes questions (réponse par sens = milieu du groupe). */
function axisUser(ax) {
  if (typeof QANSWERS === "undefined") return null;
  const vals = [];
  ax.qs.forEach(([qid, dir]) => {
    const q = axQ(qid), a = QANSWERS[qid]; if (!q || !a) return;
    if (a.idx) vals.push(axNorm(q, a.idx, dir));
    else if (a.g) { const u = qUnits(q)[a.g - 1]; if (u) vals.push(u.idxs.reduce((s, i) => s + axNorm(q, i, dir), 0) / u.idxs.length); }
  });
  return vals.length ? { v: vals.reduce((s, x) => s + x, 0) / vals.length, n: vals.length } : null;
}
function axesCoverage() {
  const cands = allCandidates().filter(isDeclared);
  const total = cands.length * AXES.length;
  const filled = cands.reduce((s, c) => s + AXES.filter(ax => axisValue(c.id, ax).v !== null).length, 0);
  return { total, filled, pct: total ? Math.round(filled / total * 100) : 0 };
}

let AX_VIEW = "carte", AX_SCOPE = "selection", AX_FOCUS = null;
function setAxView(v) { AX_VIEW = v; renderAxesMap(); }
function setAxScope(v) { AX_SCOPE = v; renderAxesMap(); }
function setAxFocus(id) { AX_FOCUS = AX_FOCUS === id ? null : id; renderAxesMap(); }

function axisTip(ax) {
  const rows = ax.qs.map(([qid]) => { const q = axQ(qid); return q ? `<li><b>${esc(qid)}</b> ${esc(q.intitule)} <small>(${esc(q.options[0])} → ${esc(q.options[q.options.length - 1])})</small></li>` : ""; }).join("");
  return `<div style="font-weight:800;color:var(--navy);margin-bottom:4px;">${ax.ico} ${esc(ax.label)}</div>
    <div style="font-size:.78rem;"><b>◀ ${esc(ax.negS)}</b> : ${esc(ax.neg)}<br><b>${esc(ax.posS)} ▶</b> : ${esc(ax.pos)}</div>
    <div style="font-size:.76rem;margin-top:6px;"><b>Critères</b> (positions sourcées sur ${ax.qs.length} question(s)) :<ul style="margin:3px 0 0;padding-left:16px;">${rows}</ul></div>`;
}
function dotTip(c, ax, r) {
  const list = r.parts.map(x => `<li><b>${esc(x.q.id)}</b> ${esc(x.q.intitule)} : <b>${esc(x.q.options[x.p.idx - 1])}</b>${x.p.citation ? `<br><i>« ${esc(String(x.p.citation).slice(0, 140))}${String(x.p.citation).length > 140 ? "…" : ""} »</i>` : ""}</li>`).join("");
  const miss = ax.qs.filter(([qid]) => axQ(qid) && !r.parts.some(x => x.q.id === qid)).map(([qid]) => qid);
  return `<div class="hemi-hover-head">${avatarHtml(c, 34)}<div><div style="font-weight:800;color:var(--navy);">${esc(c.name)}</div><div style="font-size:.74rem;color:var(--ink-soft);">${esc(ax.ico)} ${esc(ax.label)} · ${r.parts.length}/${r.known} question(s) sourcée(s)</div></div></div>
    <ul style="margin:0;padding-left:16px;font-size:.76rem;">${list}</ul>
    ${miss.length ? `<div style="font-size:.72rem;color:var(--ink-muted);margin-top:4px;">❔ Position inconnue sur : ${miss.join(", ")}</div>` : ""}
    <div style="font-size:.7rem;color:var(--ink-muted);margin-top:4px;">Clic : ouvrir la fiche</div>`;
}

async function renderAxesMap() {
  const box = document.getElementById("axes-map");
  if (!box || !APP_DATA) return;
  if (typeof QBANK !== "undefined" && !QBANK.questions.length && typeof ensureQuestionBank === "function") await ensureQuestionBank();
  document.querySelectorAll(".ax-view-btn").forEach(b => b.classList.toggle("on", b.dataset.view === AX_VIEW));
  document.querySelectorAll(".ax-scope-btn").forEach(b => b.classList.toggle("on", b.dataset.scope === AX_SCOPE));
  let cands = (AX_SCOPE === "selection" ? selectedCandidates() : allCandidates()).filter(isDeclared);
  cands = sortCandidates(cands, "spectre");
  if (!cands.length) { box.innerHTML = `<div class="empty-selection">Aucun candidat déclaré dans la sélection. Choisissez « Tous les déclarés » ou modifiez la sélection.</div>`; return; }
  const data = AXES.map(ax => ({ ax, user: axisUser(ax), vals: cands.map(c => ({ c, r: axisValue(c.id, ax) })) }));
  const legend = `<div class="ax-legend">${cands.map(c => `<button type="button" class="ax-leg ${AX_FOCUS && AX_FOCUS !== c.id ? "dim" : ""} ${AX_FOCUS === c.id ? "on" : ""}" onclick="setAxFocus('${esc(c.id)}')" title="Mettre en évidence ${esc(c.name)}"><span class="ax-leg-ini" style="background:${esc(c.color)};">${esc(axInitials(c))}</span>${esc(shortName(c))}</button>`).join("")}
    ${data.some(d => d.user) ? `<span class="ax-leg you">★ Vous</span>` : `<button type="button" class="ax-leg you off" onclick="goTab('questions')" title="Répondez aux questions de « Mon choix » pour vous placer sur les axes">★ Vous placer : répondre aux questions →</button>`}</div>`;
  box.innerHTML = legend + (AX_VIEW === "radar" ? axesRadarHtml(data, cands) : axesLinesHtml(data));
}

/** v2.23 — ligne « tendance déclarée » sous l'échelle d'un axe (candidats sans position précise). */
function axTendHtml(ax, list) {
  const side = sd => {
    const l = list.filter(x => tendSide(tendOnAxis(x.c.id, ax)[0], ax) === sd);
    if (!l.length) return "";
    const names = l.map(x => {
      const t = tendOnAxis(x.c.id, ax)[0];
      const tip = `<b>${esc(x.c.name)}</b><br>${esc(t.resume || "")}<br><i>« ${esc(t.citation_exacte || "")} »</i><br><small>Tendance : sens indiqué sans option précise. Non placé sur l'échelle.</small>`;
      return `<span class="ax-tend-c" ${tipAttr(tip, x.c.color)} onclick="openFiche('${esc(x.c.id)}')">${esc(shortName(x.c))}</span>`;
    }).join(", ");
    return `<span class="ax-tend-side">${sd < 0 ? "◀ " + esc(ax.negS) : esc(ax.posS) + " ▶"} : ${names}</span>`;
  };
  return `<div class="ax-tend">↗ Tendance déclarée, sans position précise : ${side(-1)} ${side(1)}</div>`;
}
function axesLinesHtml(data) {
  return data.map(({ ax, user, vals }) => {
    const placed = vals.filter(x => x.r.v !== null).sort((a, b) => a.r.v - b.r.v);
    // v2.23 : sans position précise, une tendance déclarée est montrée à part (jamais placée sur l'échelle)
    const tendL = vals.filter(x => x.r.v === null && typeof tendOnAxis === "function" && tendOnAxis(x.c.id, ax).length);
    const unknown = vals.filter(x => x.r.v === null && !tendL.includes(x));
    // Les points proches sont empilés sur plusieurs lignes pour rester lisibles
    const lanes = []; placed.forEach(x => { let l = 0; while (lanes[l] !== undefined && x.r.v - lanes[l] < 0.06) l++; lanes[l] = x.r.v; x.lane = l; });
    const h = Math.max(1, lanes.length) * 22 + 10;
    const dots = placed.map(x => `<span class="ax-dot ${x.r.parts.length < 2 && x.r.known > 1 ? "thin" : ""} ${AX_FOCUS && AX_FOCUS !== x.c.id ? "dim" : ""} ${AX_FOCUS === x.c.id ? "focus" : ""}" style="left:${axPct(x.r.v)}%; top:${5 + x.lane * 22}px; background:${esc(x.c.color)};"
        ${tipAttr(dotTip(x.c, ax, x.r), x.c.color)} onclick="openFiche('${esc(x.c.id)}')" aria-label="${esc(x.c.name)}">${esc(axInitials(x.c))}</span>`).join("");
    const you = user ? `<span class="ax-you" style="left:${axPct(user.v)}%;" ${tipAttr(`<b>★ Vous</b><br>D'après vos réponses à ${user.n} question(s) de cet axe dans « Mon choix ».`)}>★</span>` : "";
    const rows = ax.qs.map(([qid]) => { const q = axQ(qid); if (!q) return ""; return `<tr><th scope="row">${esc(qid)} ${esc(q.intitule)}</th>${vals.map(x => { const p = positionOf(x.c.id, qid); return p ? `<td><a href="${safeUrl(p.url)}" target="_blank" rel="noopener" title="« ${esc(p.citation || "")} »">${esc(q.options[p.idx - 1])}</a></td>` : `<td class="nd" title="Position inconnue">❔</td>`; }).join("")}</tr>`; }).join("");
    return `<div class="ax-row">
      <div class="ax-head"><span class="ax-title" ${tipAttr(axisTip(ax))}>${ax.ico} ${esc(ax.label)} <span class="ax-i">ⓘ</span></span>
        <small class="ax-cov">${placed.length}/${vals.length} candidat(s) placé(s) · ${ax.qs.length} question(s)</small></div>
      <div class="ax-scale">
        <span class="ax-pole neg" ${tipAttr(esc(ax.neg))}>◀ ${esc(ax.negS)}</span>
        <div class="ax-track" style="height:${h}px;"><span class="ax-mid"></span>${dots}${you}</div>
        <span class="ax-pole pos" ${tipAttr(esc(ax.pos))}>${esc(ax.posS)} ▶</span>
      </div>
      ${tendL.length ? axTendHtml(ax, tendL) : ""}
      ${unknown.length ? `<div class="ax-unk">❔ Position inconnue : ${unknown.map(x => esc(shortName(x.c))).join(", ")}</div>` : ""}
      <details class="ax-details"><summary>Définition et détail par question</summary>
        <p class="ax-def"><b>◀ ${esc(ax.negS)}</b> : ${esc(ax.neg)}.<br><b>${esc(ax.posS)} ▶</b> : ${esc(ax.pos)}.<br>
        <small>Place sur l'axe = moyenne des positions sourcées du candidat sur ces questions (première option = bord gauche, dernière = bord droit).</small></p>
        <div class="wide-mobile">${ax.qs.map(([qid]) => { const q = axQ(qid); if (!q) return ""; const g = {}; const unk = [];
          vals.forEach(x => { const p = positionOf(x.c.id, qid); if (!p) { unk.push(x.c); return; } (g[p.idx] = g[p.idx] || []).push({ c: x.c, p }); });
          return `<div class="pm-item"><div class="pm-title">${esc(qid)} ${esc(q.intitule)}</div>${Object.keys(g).sort((a, b) => a - b).map(i => `<div class="pm-row"><span class="pm-val">${esc(q.options[i - 1])}</span><span class="pm-cands">${g[i].map(({ c, p }) => `<a href="${safeUrl(p.url)}" target="_blank" rel="noopener" class="pm-c">${esc(shortName(c))}</a>`).join(", ")}</span></div>`).join("")}${unk.length ? `<div class="pm-row pm-unk"><span class="pm-val">❔ inconnue</span><span class="pm-cands">${unk.length} candidat(s)</span></div>` : ""}</div>`; }).join("")}</div>
        <div class="table-wrap wide-desktop" data-nofold><table class="ax-table"><thead><tr><th>Question</th>${vals.map(x => `<th>${esc(shortName(x.c))}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>
      </details>
    </div>`;
  }).join("") + `<p class="panel-desc"><small>Contour pointillé = candidat placé à partir d'<strong>une seule</strong> question de l'axe : sa place est moins représentative. Survolez un point pour voir les positions utilisées.</small></p><p class="panel-desc"><small>Questions non rattachées à un axe (pas d'orientation commune avec les autres) : ${AXES_UNUSED.map(id => { const q = axQ(id); return q ? esc(id + " " + q.intitule) : ""; }).filter(Boolean).join(" · ")}. Elles restent dans « Mon choix ».</small></p>`;
}

function axesRadarHtml(data, cands) {
  const size = 520, cx = 260, cy = 250, R = 170, n = AXES.length;
  const pt = (i, r) => { const a = Math.PI * 2 * i / n - Math.PI / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  let svg = "";
  [0.25, 0.5, 0.75, 1].forEach(l => { svg += `<polygon points="${AXES.map((_, i) => pt(i, R * l).join(",")).join(" ")}" fill="none" stroke="${l === 0.5 ? "#94a3b8" : "#e2e8f0"}" stroke-dasharray="${l === 0.5 ? "4 3" : ""}"/>`; });
  AXES.forEach((ax, i) => {
    const [x, y] = pt(i, R), [lx, ly] = pt(i, R + 34);
    svg += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#cbd5e1"/>`;
    svg += `<g class="ax-rlabel" ${tipAttr(axisTip(ax))}><text x="${lx}" y="${ly - 6}" text-anchor="middle" font-size="12" font-weight="700" fill="#1e293b">${ax.ico} ${esc(ax.label.length > 28 ? ax.label.slice(0, 27) + "…" : ax.label)}</text>
      <text x="${lx}" y="${ly + 9}" text-anchor="middle" font-size="10" fill="#64748b">centre : ${esc(ax.negS)} · bord : ${esc(ax.posS)}</text></g>`;
  });
  cands.forEach(c => {
    const pts = data.map((d, i) => { const r = d.vals.find(x => x.c.id === c.id).r; return r.v === null ? null : { i, xy: pt(i, R * (0.08 + 0.92 * r.v)), r }; }).filter(Boolean);
    if (!pts.length) return;
    const dim = AX_FOCUS && AX_FOCUS !== c.id;
    svg += `<polygon points="${pts.map(p => p.xy.join(",")).join(" ")}" fill="${esc(c.color)}" fill-opacity="${AX_FOCUS === c.id ? 0.22 : dim ? 0.02 : 0.07}" stroke="${esc(c.color)}" stroke-width="${AX_FOCUS === c.id ? 3.5 : 2}" stroke-opacity="${dim ? 0.15 : 0.9}" style="cursor:pointer" onclick="setAxFocus('${esc(c.id)}')"/>`;
    pts.forEach(p => { svg += `<circle cx="${p.xy[0]}" cy="${p.xy[1]}" r="${AX_FOCUS === c.id ? 5 : 3.5}" fill="${esc(c.color)}" opacity="${dim ? 0.2 : 1}" ${tipAttr(dotTip(c, AXES[p.i], p.r), c.color)}/>`; });
  });
  const you = data.map((d, i) => d.user ? pt(i, R * (0.08 + 0.92 * d.user.v)) : null);
  if (you.some(Boolean)) svg += you.filter(Boolean).map(p => `<text x="${p[0]}" y="${p[1] + 5}" text-anchor="middle" font-size="16" fill="#0f172a">★</text>`).join("");
  return `<div class="ax-radar"><svg viewBox="-110 0 ${size + 220} ${size - 10}" role="img" aria-label="Radar des grands axes">${svg}</svg>
    <p class="panel-desc"><small>Centre = premier pôle de l'axe, bord = second pôle (survolez le nom d'un axe pour sa définition). Un candidat sans position sourcée sur un axe n'a pas de point sur cet axe : son polygone le saute. Cliquez sur un nom de la légende pour le mettre en évidence.</small></p></div>`;
}

/** Résumé des grands axes pour la fiche d'un candidat. */
function axesCandHtml(c) {
  return `<ul class="ax-cand">${AXES.map(ax => {
    const r = axisValue(c.id, ax);
    if (r.v === null) return `<li class="nd"${tipAttr(axisTip(ax))}><span>${ax.ico} ${esc(ax.label)}</span><span class="ax-cand-v">❔ position inconnue</span></li>`;
    const txt = r.v < 0.34 ? "◀ " + ax.negS : r.v > 0.66 ? ax.posS + " ▶" : "entre les deux";
    return `<li${tipAttr(dotTip(c, ax, r), c.color)}><span>${ax.ico} ${esc(ax.label)}</span>
      <span class="ax-mini"><span class="ax-mini-dot" style="left:${(r.v * 100).toFixed(0)}%;background:${esc(c.color)}"></span></span>
      <span class="ax-cand-v">${esc(txt)} <small>(${r.parts.length}/${r.known})</small></span></li>`;
  }).join("")}</ul><p class="panel-desc"><small>Survolez une ligne pour voir les positions sourcées utilisées. Détail et comparaison : onglet « 📐 Grands axes ».</small></p>`;
}
