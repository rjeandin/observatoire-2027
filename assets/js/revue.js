/* =========================================================================
   v2.4 — « Revue fiche par fiche »
   Pour chaque candidat : mini-fiche, avis sur le candidat, sur ses positions
   sourcées (onglet Positions) et sur les points clés de son programme.
   Un avis donné sur une position (question + option) est repris pour tout
   autre candidat ayant la même position, sauf si l'utilisateur le modifie
   pour ce candidat. Résultat : podium + classement en %, modifiable.
   Tout reste dans le navigateur (localStorage), rien n'est envoyé.
   ========================================================================= */

const RV_KEY = "obs2027.revue.v1";
const RV_SCALE = [
  { v: -2, label: "Je n'aime pas du tout", ico: "😠" },
  { v: -1, label: "Je n'aime pas", ico: "🙁" },
  { v: 0, label: "Neutre", ico: "😐" },
  { v: 1, label: "J'aime", ico: "🙂" },
  { v: 2, label: "J'aime beaucoup", ico: "😍" }
];
const RV_QUICK_POS = 5;
// v2.6 : score = moyenne pondérée de TOUS les avis, lissée vers « neutre » par RV_PRIOR avis neutres fictifs,
// pour qu'un candidat jugé sur 1 ou 2 avis ne dépasse pas ceux jugés sur beaucoup d'avis.
const RV_PRIOR = 2;
const RV_W_EST = 0.5;   // poids d'un avis estimé par graduation (position voisine sur la même question)

let RV = { cand: {}, pos: {}, posFrom: {}, ovr: {}, prog: {}, order: null, mode: "rapide", scope: "selection", cur: 0, done: false, blankNeutral: false, useQ: true };

function rvLoad() {
  try { RV = Object.assign(RV, JSON.parse(localStorage.getItem(RV_KEY) || "{}") || {}); } catch (e) { /* */ }
}
function rvSave() {
  try { localStorage.setItem(RV_KEY, JSON.stringify(RV)); } catch (e) { /* navigation privée */ }
}

function rvPool() {
  const base = RV.scope === "selection" ? selectedCandidates().filter(isDeclared) : allCandidates().filter(isDeclared);
  return [...base].sort((a, b) => drawRank(a.id) - drawRank(b.id));
}

function rvProgPoints(c) {
  return String(c.programme?.points_cles_court || "").split("•").map(s => s.trim()).filter(Boolean);
}

/** Positions sourcées du candidat ; en mode rapide, celles des questions où le plus de candidats sont positionnés. */
function rvPositions(c) {
  const all = QBANK.positions.filter(p => p.cid === c.id);
  const qById = Object.fromEntries(QBANK.questions.map(q => [q.id, q]));
  const list = all.filter(p => qById[p.qid]).map(p => ({ p, q: qById[p.qid], n: QBANK.positions.filter(x => x.qid === p.qid).length }));
  if (RV.mode === "long") return list.sort((a, b) => a.q.id.localeCompare(b.q.id));
  // mode rapide : les plus partagées, plus toujours celles où l'utilisateur a forcé ou donné un avis
  // v2.8 : en rapide, les positions sur les questions les plus différenciantes
  const pw = typeof questionPower === "function" ? questionPower : () => 0;
  const top = [...list].sort((a, b) => pw(b.q.id) - pw(a.q.id) || b.n - a.n || a.q.id.localeCompare(b.q.id)).slice(0, RV_QUICK_POS);
  const extra = list.filter(x => !top.includes(x) && (RV.ovr[c.id + "|" + x.p.qid] !== undefined || RV.posFrom[rvPosKey(x.p)] === c.id));
  return [...top, ...extra.map(x => Object.assign(x, { extra: true }))];
}

// v2.9 : un avis porte sur un SENS (groupe d'options, ex. « partir plus tard » = 65 ans ou plus) quand la question en a, sinon sur l'option
const rvQ = qid => QBANK.questions.find(x => x.id === qid);
const rvUnit = p => { const q = rvQ(p.qid); return q ? qUnitOf(q, p.idx) : p.idx; };
const rvUKey = (qid, u) => { const q = rvQ(qid); return qid + ":" + (q ? qUnitKey(q, u) : u); };
const rvPosKey = p => rvUKey(p.qid, rvUnit(p));
/** Anciennes clés « Qxx:option » → clés par sens (une seule fois, quand la banque est chargée). */
function rvMigrateKeys() {
  if (RV.keysV === 2 || !QBANK.questions.length) return;
  const pos = {}, from = {};
  Object.keys(RV.pos).forEach(k => {
    const [qid, raw] = k.split(":"); const q = rvQ(qid);
    const nk = q && !String(raw).startsWith("g") && qHasDir(q) ? rvUKey(qid, qUnitOf(q, Number(raw))) : k;
    if (pos[nk] === undefined) { pos[nk] = RV.pos[k]; from[nk] = RV.posFrom[k]; }
  });
  RV.pos = pos; RV.posFrom = from; RV.keysV = 2; rvSave();
}

/** Avis effectif sur une position pour un candidat : forcé > repris (même option) > estimé (graduation). */
function rvPosVal(cid, p) {
  const o = RV.ovr[cid + "|" + p.qid];
  if (o !== undefined) return { v: o, src: "forcé", w: 1 };
  const g = RV.pos[rvPosKey(p)];
  if (g !== undefined) return { v: g, src: RV.posFrom[rvPosKey(p)] === cid ? "direct" : "repris", from: RV.posFrom[rvPosKey(p)], w: 1 };
  const u = rvUnit(p);
  if (rvQAns(p.qid) === u) return { v: 2, src: "étape 1", w: 1 };
  const e = rvEstimate(p.qid, u);
  return e ? { v: e.v, src: "estimé", basis: e.basis, w: RV_W_EST } : null;
}
/** Les options d'une question vont de la 1re à la dernière par intensité : un avis sur une option renseigne sur les voisines.
    1 option notée : avis × (1 − 2·distance/(n−1)) ; plusieurs : interpolation linéaire entre les options notées les plus proches. */
/** Réponse de l'étape 1 (questionnaire) à une question, si l'utilisateur veut la reprendre. */
function rvQAns(qid) {
  if (!RV.useQ || typeof QANSWERS === "undefined") return null;
  const q = rvQ(qid); const u = q ? answerUnit(q, QANSWERS[qid]) : 0;
  return u >= 1 ? u : null;
}
/** Avis global sur un sens (unité) d'une question : donné dans la revue, sinon réponse de l'étape 1. */
function rvGlobal(qid, i) {
  const v = RV.pos[rvUKey(qid, i)];
  if (v !== undefined) return v;
  return rvQAns(qid) === i ? 2 : undefined;
}
function rvSetUseQ(on) { RV.useQ = !!on; rvSave(); renderRevue(); }
function rvEstimate(qid, idx) {
  const q = QBANK.questions.find(x => x.id === qid); if (!q) return null;
  const n = qUnits(q).length;
  const rated = qUnits(q).map((_, i) => ({ i: i + 1, v: rvGlobal(qid, i + 1) })).filter(x => x.v !== undefined && x.i !== idx);
  if (!rated.length || n < 2) return null;
  let v;
  if (rated.length === 1) v = rated[0].v * (1 - 2 * Math.abs(rated[0].i - idx) / (n - 1));
  else {
    const lo = rated.filter(x => x.i < idx).pop(), hi = rated.find(x => x.i > idx);
    if (lo && hi) v = lo.v + (hi.v - lo.v) * (idx - lo.i) / (hi.i - lo.i);
    else v = (lo || hi).v;
  }
  return { v: Math.round(v * 10) / 10, basis: rated.map(x => x.i) };
}

function rvScaleHtml(cur, onclick, small) {
  return `<div class="rv-scale ${small ? "small" : ""}" role="radiogroup">${RV_SCALE.map(s =>
    `<button type="button" class="rv-btn ${cur === s.v ? "on" : ""} v${s.v + 2}" title="${s.label}" aria-label="${s.label}" onclick="${onclick.replace("$V", s.v)}">${s.ico}<span>${s.label}</span></button>`).join("")}</div>`;
}

/** Avis « calculé » sur le candidat : moyenne de vos avis sur ses positions et son programme. */
function rvCandAuto(c) {
  const items = rvPosAvis(c).concat(rvProgAvis(c).map(v => ({ v, w: 1 })));
  if (!items.length) return null;
  const sw = items.reduce((s, x) => s + x.w, 0);
  const m = items.reduce((s, x) => s + x.w * x.v, 0) / sw;
  return { m, v: Math.max(-2, Math.min(2, Math.round(m))), n: items.length };
}
/** Avis effectifs sur les positions du candidat ; « sans avis = neutre » remplit les positions affichées non notées. */
function rvPosAvis(c) {
  const all = QBANK.positions.filter(p => p.cid === c.id);
  const out = all.map(p => rvPosVal(c.id, p)).filter(Boolean);
  if (RV.blankNeutral) {
    const shown = new Set(rvPositions(c).map(x => x.p.qid));
    all.forEach(p => { if (shown.has(p.qid) && !rvPosVal(c.id, p)) out.push({ v: 0, src: "neutre", w: 1 }); });
  }
  return out;
}
function rvProgAvis(c) {
  return rvProgPoints(c).map((_, i) => RV.prog[c.id + "|" + i]).map(v => v === undefined && RV.blankNeutral ? 0 : v).filter(v => v !== undefined);
}
function rvHasAnyAvis(c) {
  return RV.cand[c.id] !== undefined || QBANK.positions.some(p => p.cid === c.id && rvPosVal(c.id, p)) || rvProgPoints(c).some((_, i) => RV.prog[c.id + "|" + i] !== undefined);
}
function rvSetBlank(on) { RV.blankNeutral = !!on; rvSave(); renderRevue(); }
function rvClearCand(cid) { delete RV.cand[cid]; rvSave(); renderRevue(); }

function rvSetCand(cid, v) { RV.cand[cid] = RV.cand[cid] === v ? undefined : v; if (RV.cand[cid] === undefined) delete RV.cand[cid]; rvSave(); renderRevue(); }
function rvSetPos(cid, qid, idx, v) {
  const p = { qid, idx }, k = rvPosKey(p);
  const eff = rvPosVal(cid, p);
  if (eff && eff.src === "repris") {
    // le candidat avait un avis repris : un clic différent force l'avis pour lui seul
    if (eff.v === v) return;
    RV.ovr[cid + "|" + qid] = v;
  } else if (eff && eff.src === "forcé") {
    if (eff.v === v) delete RV.ovr[cid + "|" + qid]; else RV.ovr[cid + "|" + qid] = v;
  } else {
    if (RV.pos[k] === v && RV.posFrom[k] === cid) { delete RV.pos[k]; delete RV.posFrom[k]; }
    else { RV.pos[k] = v; RV.posFrom[k] = cid; }
  }
  rvSave(); renderRevue();
}
function rvResetOvr(cid, qid) { delete RV.ovr[cid + "|" + qid]; rvSave(); renderRevue(); }
function rvSetProg(cid, i, v) { const k = cid + "|" + i; if (RV.prog[k] === v) delete RV.prog[k]; else RV.prog[k] = v; rvSave(); renderRevue(); }

function rvGo(delta) {
  const n = rvPool().length;
  RV.cur = Math.max(0, Math.min(n - 1, RV.cur + delta));
  RV.done = false; rvSave(); renderRevue();
  document.getElementById("rv-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function rvFinish() { RV.done = true; rvSave(); renderRevue(); document.getElementById("rv-result")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
/* ---- Sauvegarde : tout est déjà gardé sur cet appareil ; export/import pour changer d'appareil ---- */
function rvExport() {
  const data = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("obs2027.")) data[k] = localStorage.getItem(k); } } catch (e) { /* */ }
  const blob = new Blob([JSON.stringify({ app: "observatoire-2027", date: new Date().toISOString(), data }, null, 1)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); const d = new Date(), z = n => String(n).padStart(2, "0");
  a.download = `mes-choix-observatoire-2027_${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}h${z(d.getMinutes())}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function rvImport(input) {
  const file = input.files && input.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result);
      if (!j || j.app !== "observatoire-2027" || typeof j.data !== "object") throw new Error("format");
      Object.entries(j.data).forEach(([k, v]) => { if (k.startsWith("obs2027.") && typeof v === "string") localStorage.setItem(k, v); });
      alert("Vos choix ont été restaurés. La page va se recharger.");
      location.reload();
    } catch (e) { alert("Fichier non reconnu : choisissez un fichier exporté depuis ce site."); }
  };
  r.readAsText(file); input.value = "";
}

/** v2.13 : podium commun (« Mon classement » et « Candidats les plus proches ») : 2 – 1 – 3. list = [{ c, pct }] déjà triée. */
function podiumHtml(list) {
  const pod = list.slice(0, 3);
  if (!pod.length) return "";
  const order = [pod[1], pod[0], pod[2]].filter(Boolean);
  return `<div class="rv-podium">${order.map(r => {
    const rank = list.indexOf(r) + 1;
    return `<div class="rv-step s${rank}"><div class="rv-step-top">${avatarHtml(r.c, rank === 1 ? 64 : 52)}${candChip(r.c, { short: true })}<span>${r.pct} %</span></div><div class="rv-step-base">${rank}</div></div>`;
  }).join("")}</div>`;
}
/** v2.13 : sauvegarde / restauration / effacement, toujours proposés dans « Mon choix ». */
function choixSaveBarHtml() {
  return `<div class="choix-savebar">💾 Gardé sur cet appareil
    <button type="button" class="btn-small" onclick="rvExport()">⬇️ Sauvegarder (fichier)</button>
    <label class="btn-small rv-import">⬆️ Restaurer<input type="file" accept="application/json,.json" onchange="rvImport(this)" hidden></label>
    <button type="button" class="btn-small" onclick="shareChoix()" title="Copier un lien qui contient vos réponses et vos avis">🔗 Lien de partage</button>
    <button type="button" class="btn-small danger" onclick="choixClearAll()">🗑️ Tout effacer</button></div>`;
}
function choixClearAll() {
  if (!confirm("Effacer toutes vos réponses aux questions et tous vos avis de départage ? Pensez à sauvegarder avant si vous voulez les garder.")) return;
  if (typeof QANSWERS !== "undefined") { QANSWERS = {}; saveAnswers(); }
  RV = { cand: {}, pos: {}, posFrom: {}, ovr: {}, prog: {}, order: null, mode: RV.mode, scope: RV.scope, cur: 0, done: false, blankNeutral: RV.blankNeutral, useQ: RV.useQ };
  rvSave();
  if (typeof renderQuestionnaire === "function") renderQuestionnaire();
  if (typeof renderMatch === "function") renderMatch();
  renderRevue();
}

function rvSetMode(m) { RV.mode = m; rvSave(); renderRevue(); }
function rvSetScope(s) { RV.scope = s; RV.cur = 0; rvSave(); renderRevue(); }
function rvReset() {
  if (!confirm("Effacer tous vos avis de la revue fiche par fiche ?")) return;
  RV = { cand: {}, pos: {}, posFrom: {}, ovr: {}, prog: {}, order: null, mode: RV.mode, scope: RV.scope, cur: 0, done: false, blankNeutral: RV.blankNeutral, useQ: RV.useQ };
  rvSave(); renderRevue();
}

/** Score : moyenne de trois blocs (candidat, positions, programme), chacun ramené à 0-100 %. */
function rvScore(c) {
  const blocks = [];
  const pv = rvPosAvis(c);
  if (!rvHasAnyAvis(c) && !pv.length) return { c, score: null, blocks, nAvis: 0 };
  // Chaque avis compte pour 1 (un avis estimé par graduation pour 0,5) : l'avis global sur le candidat,
  // s'il est choisi par vous, n'est qu'UN avis parmi les autres ; s'il est calculé, il n'est pas recompté.
  if (RV.cand[c.id] !== undefined) blocks.push({ k: "Candidat", v: RV.cand[c.id], n: 1, w: 1 });
  if (pv.length) blocks.push({ k: "Positions", v: pv.reduce((s, x) => s + x.w * x.v, 0) / pv.reduce((s, x) => s + x.w, 0), n: pv.length, w: pv.reduce((s, x) => s + x.w, 0),
    repris: pv.filter(x => x.src === "repris").length, estime: pv.filter(x => x.src === "estimé").length, neutre: pv.filter(x => x.src === "neutre").length });
  const pp = rvProgAvis(c);
  if (pp.length) blocks.push({ k: "Programme", v: pp.reduce((s, x) => s + x, 0) / pp.length, n: pp.length, w: pp.length });
  if (!blocks.length) return { c, score: null, blocks, nAvis: 0 };
  const sw = blocks.reduce((s, b) => s + b.w, 0);
  const raw = blocks.reduce((s, b) => s + b.w * b.v, 0) / sw;
  const m = blocks.reduce((s, b) => s + b.w * b.v, 0) / (sw + RV_PRIOR);   // lissage vers neutre
  return { c, score: (m + 2) / 4, raw: (raw + 2) / 4, weight: sw, blocks, nAvis: blocks.reduce((s, b) => s + b.n, 0) };
}

function rvRanking() {
  const res = rvPool().map(rvScore);
  const scored = res.filter(r => r.score !== null).sort((a, b) => b.score - a.score || b.nAvis - a.nAvis || drawRank(a.c.id) - drawRank(b.c.id));
  let ordered = scored;
  if (Array.isArray(RV.order) && RV.order.length) {
    const pos = id => { const i = RV.order.indexOf(id); return i < 0 ? 1e6 : i; };
    ordered = [...scored].sort((a, b) => pos(a.c.id) - pos(b.c.id) || b.score - a.score);
  }
  return { ordered, unrated: res.filter(r => r.score === null), custom: Array.isArray(RV.order) && RV.order.length > 0 };
}

function rvMove(cid, d) {
  const { ordered } = rvRanking();
  const ids = ordered.map(r => r.c.id);
  const i = ids.indexOf(cid), j = i + d;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  RV.order = ids; rvSave(); renderRevueResult();
}
function rvResetOrder() { RV.order = null; rvSave(); renderRevueResult(); }

async function renderRevue() {
  const box = document.getElementById("rv-card");
  if (!box || !APP_DATA) return;
  if (!QBANK.questions.length && typeof ensureQuestionBank === "function") await ensureQuestionBank();
  document.querySelectorAll(".rv-mode-btn").forEach(b => b.classList.toggle("on", b.dataset.mode === RV.mode));
  document.querySelectorAll(".rv-scope-btn").forEach(b => b.classList.toggle("on", b.dataset.scope === RV.scope));
  const blk = document.getElementById("rv-blank"); if (blk) blk.checked = !!RV.blankNeutral;
  const uq = document.getElementById("rv-useq"); if (uq) uq.checked = RV.useQ !== false;
  const pool = rvPool();
  if (!pool.length) { box.innerHTML = `<div class="empty-selection">Aucun candidat déclaré dans votre sélection. Choisissez « Tous les candidats déclarés » ou modifiez la sélection en haut de page.</div>`; renderRevueResult(); return; }
  rvMigrateKeys();
  RV.cur = Math.min(RV.cur || 0, pool.length - 1);
  const c = pool[RV.cur];
  const reviewed = pool.filter(rvHasAnyAvis).length;

  const posList = rvPositions(c);
  const posHtml = posList.length ? posList.map(({ p, q, extra }) => {
    const eff = rvPosVal(c.id, p);
    const units = qUnits(q), u = qUnitOf(q, p.idx), un = units[u - 1];
    const fromC = eff && eff.from ? candById(eff.from) : null;
    const tag = !eff ? "" : eff.src === "étape 1" ? `<span class="rv-tag rep" title="Option que vous avez choisie dans les questions (Trouver mes candidats)">✔ votre réponse aux questions</span>`
      : eff.src === "estimé" ? `<span class="rv-tag est" title="Estimé d'après votre avis sur une option voisine de la même question (poids réduit). Cliquez pour donner votre avis.">≈ estimé par graduation d'après « ${esc(eff.basis.map(i => units[i - 1].label).join(" », « "))} »</span>`
      : eff.src === "repris" ? `<span class="rv-tag rep" title="Même position que ${esc(fromC ? fromC.name : "")} : votre avis est repris">↺ repris de ${esc(fromC ? shortName(fromC) : "un autre candidat")}</span>`
      : eff.src === "forcé" ? `<span class="rv-tag frc">✎ avis propre à ce candidat <button type="button" class="link-btn" onclick="rvResetOvr('${esc(c.id)}','${esc(q.id)}')">annuler</button></span>` : "";
    const same = QBANK.positions.filter(x => x.qid === p.qid && qUnitOf(q, x.idx) === u && x.cid !== c.id).map(x => candById(x.cid)).filter(Boolean);
    return `<div class="rv-item${extra ? " rv-extra" : ""}">${extra ? `<div class="rv-tag frc">Affichée car vous avez donné un avis propre à ce candidat</div>` : ""}
      <div class="rv-prop">${esc(un.label)}</div>
      ${un.dir ? `<div class="rv-exact">Position exacte : <strong>${esc(p.libelle && p.libelle !== q.options[p.idx - 1] ? p.libelle : propLabel(q, p.idx))}</strong></div>` : ""}
      <div class="rv-q"><span class="q-id">${esc(q.id)}</span> ${esc(q.intitule)}</div>
      <details class="rv-grad"><summary>${un.dir ? "Sens" : "Graduation"} : ${u} sur ${units.length} <span class="rv-dots">${units.map((_, i) => `<i class="${i + 1 === u ? "on" : ""}"></i>`).join("")}</span></summary>
      <ol class="rv-ladder">${units.map((x, i) => { const gv = rvGlobal(q.id, i + 1); const sc = gv !== undefined ? RV_SCALE.find(y => y.v === gv) : null;
        return `<li class="${i + 1 === u ? "cur" : ""}" title="${esc(x.label)}${x.dir ? " — " + esc(x.idxs.map(k => q.options[k - 1]).join(" · ")) : ""}">${esc(x.short)}${sc ? ` <span aria-label="${esc(sc.label)}">${sc.ico}</span>` : ""}</li>`; }).join("")}</ol></details>
      <div class="rv-pos">${p.citation ? `<blockquote>« ${esc(p.citation)} »</blockquote>` : ""}
        <small><a href="${safeUrl(p.url)}" target="_blank" rel="noopener">source ↗</a>${p.date ? " · " + formatDateFr(p.date) : ""}${same.length ? ` · même position : ${same.map(x => esc(shortName(x))).join(", ")}` : ""}</small></div>
      ${rvScaleHtml(eff && eff.src !== "estimé" ? eff.v : (eff ? Math.round(eff.v) : null), `rvSetPos('${esc(c.id)}','${esc(q.id)}',${p.idx},$V)`, true)} ${tag}
    </div>`;
  }).join("") : `<p class="panel-desc">Aucune position sourcée n'est encore saisie pour ce candidat dans la base.</p>`;

  const nAllPos = QBANK.positions.filter(p => p.cid === c.id).length;
  const prog = rvProgPoints(c);
  const progHtml = prog.length ? prog.map((pt, i) => `<div class="rv-item"><div class="rv-q">${esc(pt)}</div>${rvScaleHtml(RV.prog[c.id + "|" + i], `rvSetProg('${esc(c.id)}',${i},$V)`, true)}</div>`).join("")
    : `<p class="panel-desc">Points clés du programme non renseignés dans la base.</p>`;

  const auto = rvCandAuto(c), manual = RV.cand[c.id];
  const autoLbl = auto ? RV_SCALE.find(s => s.v === auto.v) : null;
  const candBlock = manual !== undefined
    ? `${rvScaleHtml(manual, `rvSetCand('${esc(c.id)}',$V)`)}<p class="rv-hint">✋ Avis choisi par vous.${auto ? ` Calcul d'après vos réponses : ${autoLbl.ico} ${esc(autoLbl.label)}.` : ""} <button type="button" class="link-btn" onclick="rvClearCand('${esc(c.id)}')">Utiliser l'avis calculé</button></p>`
    : `<div class="rv-auto">${rvScaleHtml(auto ? auto.v : null, `rvSetCand('${esc(c.id)}',$V)`)}</div><p class="rv-hint">🧮 ${auto ? `<strong>Calculé</strong> d'après ${auto.n > 1 ? `vos ${auto.n} avis` : "votre avis"} sur ses positions et son programme (moyenne ${auto.m >= 0 ? "+" : ""}${auto.m.toFixed(1).replace(".", ",")} sur une échelle de −2 à +2).` : "Sera calculé d'après vos avis sur ses positions et son programme."} Cliquez sur un niveau pour choisir vous-même.</p>`;
  box.innerHTML = `
    <div class="rv-progress"><span>Fiche ${RV.cur + 1} / ${pool.length}</span><div class="rv-pbar"><i style="width:${(reviewed / pool.length) * 100}%"></i></div><span>${reviewed} candidat(s) avec au moins un avis</span></div>
    <div class="rv-head" style="border-left-color:${esc(c.color)}">
      ${avatarHtml(c, 64)}
      <div class="rv-id"><h3>${esc(c.name)}</h3><p>${esc(c.parti || "")}</p><p class="rv-meta">${esc(c.mandats || "")}${c.age ? ` · ${esc(c.age)} ans` : ""}</p></div>
      <div class="rv-actions">
        <button type="button" class="btn" onclick="openCandidateModal('${esc(c.id)}','programme')">📜 Programme complet</button>
        <button type="button" class="btn" onclick="openFiche('${esc(c.id)}')">🪪 Fiche détaillée</button>
      </div>
    </div>
    ${typeof profileHtml === "function" ? `<div class="rv-block">${profileHtml(c, { compact: true })}</div>` : ""}
    <div class="rv-block"><h4>Mon avis sur le candidat</h4>${candBlock}</div>
    <div class="rv-block"><h4>Ses prises de position sourcées ${RV.mode === "rapide" && nAllPos > posList.length ? `<small>(${posList.length} sur ${nAllPos} en mode rapide)</small>` : `<small>(${nAllPos})</small>`}</h4>
      <p class="rv-hint">Quand une question a des <strong>sens</strong> (ex. retraite : partir plus tôt / 64 ans / partir plus tard), votre avis porte sur le sens : il vaut pour tous les candidats qui vont dans ce sens (65 ans comme 66 ans). La position exacte reste affichée.
        Chaque position est une proposition précise. Votre avis est <strong>repris</strong> pour les candidats qui soutiennent la même proposition (modifiable pour l'un d'eux seulement)
        et sert à <strong>estimer</strong> votre avis sur les options voisines de la même graduation (poids réduit de moitié, remplacé dès que vous donnez votre avis).</p>${posHtml}</div>
    <div class="rv-block"><h4>Points clés de son programme</h4>${progHtml}</div>
    <div class="rv-nav">
      <button type="button" class="btn" onclick="rvGo(-1)" ${RV.cur === 0 ? "disabled" : ""}>← Précédent</button>
      ${RV.cur < pool.length - 1 ? `<button type="button" class="btn btn-primary" onclick="rvGo(1)">Suivant →</button>` : ""}
      <button type="button" class="btn ${RV.cur === pool.length - 1 ? "btn-primary" : ""}" onclick="rvFinish()">🏆 Voir mon classement</button>
    </div>`;
  renderRevueResult();
}

function renderRevueResult() {
  if (typeof updateChoixCounts === "function") updateChoixCounts();
  const box = document.getElementById("rv-result");
  if (!box) return;
  const { ordered, unrated, custom } = rvRanking();
  if (!ordered.length) { box.innerHTML = `${choixSaveBarHtml()}<div class="empty-selection">Donnez au moins un avis sur un candidat, une position ou un point de programme pour obtenir un classement.</div>`; return; }
  const pct = r => Math.round(r.score * 100);
  const podium = podiumHtml(ordered.map(r => ({ c: r.c, pct: pct(r) })));
  const rows = ordered.map((r, i) => `
    <details class="match-row">
      <summary>
        <span class="match-rank">${i + 1}</span>
        ${avatarHtml(r.c, 34)}
        <span class="match-name">${candChip(r.c, { sub: r.c.parti })}</span>
        <span class="match-bar"><span class="match-fill" style="width:${pct(r)}%"></span><b>${pct(r)} %</b></span>
        <span class="rv-move">
          <button type="button" class="btn-small" onclick="event.preventDefault(); rvMove('${esc(r.c.id)}',-1)" ${i === 0 ? "disabled" : ""} aria-label="Monter">↑</button>
          <button type="button" class="btn-small" onclick="event.preventDefault(); rvMove('${esc(r.c.id)}',1)" ${i === ordered.length - 1 ? "disabled" : ""} aria-label="Descendre">↓</button>
        </span>
      </summary>
      <p class="panel-desc">${r.blocks.map(b => `<strong>${b.k}</strong> : ${Math.round((b.v + 2) / 4 * 100)} % (${b.n} avis${b.repris ? `, dont ${b.repris} repris` : ""}${b.estime ? `, dont ${b.estime} estimé(s)` : ""}${b.neutre ? `, dont ${b.neutre} sans avis compté(s) neutre(s)` : ""})`).join(" · ")}
        · <button type="button" class="link-btn" onclick="RV.cur=rvPool().findIndex(x=>x.id==='${esc(r.c.id)}');RV.done=false;rvSave();renderRevue();document.getElementById('rv-card').scrollIntoView({behavior:'smooth'})">revoir sa fiche</button></p>
    </details>`).join("");
  box.innerHTML = `
    ${choixSaveBarHtml()}
    ${podium}
    <p class="panel-desc rv-method">Chaque avis compte pour un (un avis estimé par graduation pour un demi). Le % est lissé : on ajoute ${RV_PRIOR} avis « neutre » fictifs à chaque candidat, si bien qu'un candidat jugé sur un ou deux avis seulement reste proche de 50 % et ne passe pas devant un candidat jugé sur beaucoup d'avis.</p>
    <p class="panel-desc">${custom ? `<strong>Classement modifié par vous.</strong> Les % restent ceux calculés à partir de vos avis. <button type="button" class="link-btn" onclick="rvResetOrder()">Revenir au classement calculé</button>` : "Classé selon vos avis. Utilisez ↑ ↓ pour corriger l'ordre selon votre préférence personnelle."}</p>
    ${rows}
    ${unrated.length ? `<h4 class="match-sub">Sans avis pour l'instant (${unrated.length})</h4><p class="panel-desc">${unrated.map(r => candChip(r.c, { short: true })).join(" ")}</p>` : ""}`;
}

rvLoad();
