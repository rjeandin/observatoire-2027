/* =========================================================================
   v2.8 — « Positions en bref » : les grands marqueurs qui différencient
   les candidats, chacun = UNE question de la banque (une seule notion).
   Une case n'est remplie que par une position sourcée (onglet Positions :
   citation exacte + lien). Sinon : « position inconnue ». Rien n'est déduit.
   Le pouvoir différenciant d'une question = nombre de candidats déclarés
   positionnés × dispersion de leurs positions ; il sert aussi à choisir
   les questions du mode rapide.
   ========================================================================= */
const INDICATORS = [
  { qid: "Q03", ico: "💶", label: "Dépenses publiques", short: ["Baisse", "Stables", "Hausse modérée", "Forte hausse"] },
  { qid: "Q01", ico: "🏦", label: "Impôt sur la fortune", short: ["IFI réduit/supprimé", "IFI inchangé", "ISF rétabli", "ISF + impôt minimum"] },
  { qid: "Q07", ico: "👵", label: "Âge de la retraite", short: ["60 ans", "62 ans", "64 ans", "65 ans et +"] },
  { qid: "Q04", ico: "💼", label: "Smic", short: ["Revalorisation légale", "Coup de pouce", "Forte hausse"] },
  { qid: "Q12", ico: "☢️", label: "Nucléaire", short: ["Sortie", "Maintien sans nouveaux réacteurs", "Nouveaux réacteurs"] },
  { qid: "Q13", ico: "🌬️", label: "Éolien", short: ["Arrêt / moratoire", "Rythme actuel", "Accélérer"] },
  { qid: "Q14", ico: "🌍", label: "Neutralité carbone 2050", short: ["Repousser", "Maintenir 2050", "Avancer"] },
  { qid: "Q23", ico: "🇪🇺", label: "Union européenne", short: ["Sortir", "Rester, moins de compétences à l'UE", "Statu quo", "Plus d'intégration"] },
  { qid: "Q25", ico: "💱", label: "Euro", short: ["Sortir", "Rester"] },
  { qid: "Q27", ico: "🇺🇦", label: "Aide militaire à l'Ukraine", short: ["Arrêter", "Maintenir", "Accroître"] },
  { qid: "Q19", ico: "🛂", label: "Titres de séjour", short: ["Plus", "Stables", "Moins", "Beaucoup moins"] },
  { qid: "Q20", ico: "👶", label: "Droit du sol", short: ["Maintenir", "Restreindre", "Supprimer"] },
  { qid: "Q50", ico: "🏢", label: "Fonctionnaires", short: ["Moins", "Stables", "Plus"] },
  { qid: "Q49", ico: "⚖️", label: "Réponse pénale", short: ["Alternatives", "Statu quo", "Durcir"] },
  { qid: "Q31", ico: "🏛️", label: "Institutions", short: ["Ve République", "Révisions ciblées", "VIe République"] }
];
const IND_SHADES = ["#dbeafe", "#93c5fd", "#3b82f6", "#1e3a8a"];

function indShade(idx, n) {
  const t = n > 1 ? (idx - 1) / (n - 1) : 0;
  return IND_SHADES[Math.round(t * (IND_SHADES.length - 1))];
}
function indQuestion(qid) { return (typeof QBANK !== "undefined" ? QBANK.questions : []).find(q => q.id === qid) || null; }
function indPosition(cid, qid) { return (typeof QBANK !== "undefined" ? QBANK.positions : []).find(p => p.cid === cid && p.qid === qid) || null; }
function indShort(ind, q, idx) {
  if (typeof qHasDir === "function" && qHasDir(q)) return qUnits(q)[qUnitOf(q, idx) - 1].short;   // v2.9 : le sens
  return ind.short && ind.short.length === q.options.length ? ind.short[idx - 1] : q.options[idx - 1];
}
/** Détail affiché sous le sens : option exacte, et libellé propre au candidat s'il est plus nuancé. */
function indDetail(q, p) {
  const parts = [];
  if (typeof qHasDir === "function" && qHasDir(q) && qUnits(q)[qUnitOf(q, p.idx) - 1].idxs.length > 1) parts.push(q.options[p.idx - 1]);
  if (p.libelle && p.libelle !== q.options[p.idx - 1]) parts.push(p.libelle);
  return parts.join(" — ");
}
/** Rang et nombre de crans sur l'échelle des sens (sert à la couleur et à la dispersion). */
function indRank(q, idx) { return typeof qUnits === "function" ? { r: qUnitOf(q, idx), n: qUnits(q).length } : { r: idx, n: q.options.length }; }

/** Pouvoir différenciant d'une question (0 si moins de 2 candidats déclarés positionnés). */
function questionPower(qid) {
  const q = indQuestion(qid); if (!q) return 0;
  const declared = new Set(allCandidates().filter(isDeclared).map(c => c.id));
  const ps = QBANK.positions.filter(p => p.qid === qid && declared.has(p.cid));
  if (ps.length < 2) return ps.length * 0.01;
  const n = indRank(q, 1).n; if (n < 2) return 0;
  const xs = ps.map(p => (indRank(q, p.idx).r - 1) / (n - 1));
  const m = xs.reduce((s, x) => s + x, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length);
  return ps.length * (sd + 0.05);
}

/** Mini-fiche d'un candidat : un marqueur par ligne. opts.compact : seulement les marqueurs documentés + compteur. */
function profileHtml(c, opts = {}) {
  if (!c || typeof QBANK === "undefined" || !QBANK.questions.length) return "";
  const rows = INDICATORS.map(ind => {
    const q = indQuestion(ind.qid); if (!q) return null;
    const p = indPosition(c.id, ind.qid);
    return { ind, q, p };
  }).filter(Boolean);
  const known = rows.filter(r => r.p);
  const list = opts.compact ? [...known, ...rows.filter(r => !r.p)] : rows;
  return `<div class="prof ${opts.compact ? "compact" : ""}">
    ${opts.title === false ? "" : `<div class="prof-h">🧭 Positions en bref <small>${known.length}/${rows.length} marqueurs sourcés</small></div>`}
    <ul class="prof-list">${list.map(({ ind, q, p }) => {
      if (!p) return `<li class="prof-row nd"><span class="prof-ico">${ind.ico}</span><span class="prof-lbl">${esc(ind.label)}</span><span class="prof-val" title="Aucune déclaration ou source vérifiable trouvée à ce jour. Rien n'est déduit.">❔ position inconnue</span></li>`;
      const { r: rk, n } = indRank(q, p.idx), det = indDetail(q, p);
      return `<li class="prof-row"><span class="prof-ico">${ind.ico}</span><span class="prof-lbl">${esc(ind.label)}</span>
        <a class="prof-val" href="${safeUrl(p.url)}" target="_blank" rel="noopener" title="${esc(propLabel(q, p.idx))}${p.citation ? " — « " + esc(p.citation) + " »" : ""}${p.date ? " (" + esc(formatDateFr(p.date)) + ")" : ""}">
          <span class="prof-dots">${Array.from({ length: n }, (_, i) => `<i style="${i + 1 === rk ? `background:${indShade(rk, n)}` : ""}" class="${i + 1 === rk ? "on" : ""}"></i>`).join("")}</span>${esc(indShort(ind, q, p.idx))} <small>↗</small></a>
        ${det ? `<span class="prof-detail">${esc(det)}</span>` : ""}</li>`;
    }).join("")}</ul>
    ${known.length < rows.length ? `<small class="prof-more">❔ Position inconnue = aucune déclaration ou source vérifiable trouvée à ce jour (${rows.length - known.length} marqueur(s)). Rien n'est déduit ; ces marqueurs ne comptent pas dans les % de proximité.</small>` : ""}
  </div>`;
}

/** Grille comparative : candidats (sélection ou tous les déclarés) × grands marqueurs. */
let PROF_SCOPE = "selection";
function setProfScope(v) { PROF_SCOPE = v; renderProfilesGrid(); }
async function renderProfilesGrid() {
  const box = document.getElementById("profiles-grid");
  if (!box || !APP_DATA) return;
  if (!QBANK.questions.length && typeof ensureQuestionBank === "function") await ensureQuestionBank();
  document.querySelectorAll(".prof-scope-btn").forEach(b => b.classList.toggle("on", b.dataset.scope === PROF_SCOPE));
  let cands = (PROF_SCOPE === "selection" ? selectedCandidates() : allCandidates()).filter(isDeclared);
  cands = sortCandidates(cands, "spectre");
  if (!cands.length) { box.innerHTML = `<div class="empty-selection">Aucun candidat déclaré dans la sélection.</div>`; return; }
  const inds = INDICATORS.map(ind => ({ ind, q: indQuestion(ind.qid) })).filter(x => x.q)
    .map(x => ({ ...x, power: questionPower(x.ind.qid) }));
  const filled = cands.reduce((s, c) => s + inds.filter(x => indPosition(c.id, x.ind.qid)).length, 0);
  box.innerHTML = `
    <p class="panel-desc">${filled} case(s) sur ${cands.length * inds.length} documentée(s) par une source. Survolez une case pour lire la citation, cliquez pour ouvrir la source.
      Les marqueurs sont classés par <strong>pouvoir différenciant</strong> (nombre de candidats positionnés × écart entre leurs positions).</p>
    <div class="table-wrap wide-desktop" data-nofold><table class="prof-table">
      <thead><tr><th>Marqueur</th>${cands.map(c => `<th>${candChip(c, { short: true })}</th>`).join("")}</tr></thead>
      <tbody>${[...inds].sort((a, b) => b.power - a.power).map(({ ind, q }) => `<tr>
        <th scope="row" title="${esc(q.intitule)} — ${esc((typeof qUnits === "function" ? qUnits(q).map(u => u.short) : q.options).join(" → "))}">${ind.ico} ${esc(ind.label)}</th>
        ${cands.map(c => { const p = indPosition(c.id, ind.qid);
          if (!p) return `<td class="nd" title="${esc(c.name)} : position inconnue (aucune source trouvée à ce jour)">❔</td>`;
          const { r: rk, n } = indRank(q, p.idx), bg = indShade(rk, n), dark = rk - 1 >= (n - 1) / 2, det = indDetail(q, p);
          return `<td><a href="${safeUrl(p.url)}" target="_blank" rel="noopener" style="background:${bg};color:${dark ? "#fff" : "#0f172a"}" title="${esc(det || propLabel(q, p.idx))}${p.citation ? " — « " + esc(p.citation) + " »" : ""}">${esc(indShort(ind, q, p.idx))}${det ? "*" : ""}</a></td>`; }).join("")}
      </tr>`).join("")}</tbody>
    </table></div>
    ${/* v2.22 — sur téléphone, la grille (une colonne par candidat) est remplacée par une liste par marqueur, regroupée par position */ ""}
    <div class="wide-mobile prof-mobile">${[...inds].sort((a, b) => b.power - a.power).map(({ ind, q }) => {
      const groups = {}; const unk = [];
      cands.forEach(c => { const p = indPosition(c.id, ind.qid); if (!p) { unk.push(c); return; }
        const k = indShort(ind, q, p.idx); (groups[k] = groups[k] || { idx: p.idx, list: [] }).list.push({ c, p }); });
      const keys = Object.keys(groups).sort((a, b) => groups[a].idx - groups[b].idx);
      return `<div class="pm-item"><div class="pm-title">${ind.ico} ${esc(ind.label)}</div>
        ${keys.map(k => { const { r: rk, n } = indRank(q, groups[k].idx), bg = indShade(rk, n), dark = rk - 1 >= (n - 1) / 2;
          return `<div class="pm-row"><span class="pm-val" style="background:${bg};color:${dark ? "#fff" : "#0f172a"}">${esc(k)}</span><span class="pm-cands">${groups[k].list.map(({ c, p }) => `<a href="${safeUrl(p.url)}" target="_blank" rel="noopener" class="pm-c" title="${p.citation ? "« " + esc(p.citation) + " »" : ""}">${esc(shortName(c))}</a>`).join(", ")}</span></div>`; }).join("")}
        ${unk.length ? `<div class="pm-row pm-unk"><span class="pm-val">❔ inconnue</span><span class="pm-cands">${unk.length} candidat(s)</span></div>` : ""}</div>`; }).join("")}</div>
    <p class="panel-desc"><small>Chaque case donne le <strong>sens</strong> de la position (ex. retraite : plus tôt / 64 ans / plus tard). * la position exacte est plus précise : survolez pour la lire. Couleur = position sur l'échelle de la question, de la première option (clair) à la dernière (foncé) ; elle n'indique ni la gauche ni la droite. ❔ = position inconnue : aucune source trouvée à ce jour.</small></p>`;
}
