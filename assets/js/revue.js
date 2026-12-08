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

let RV = { cand: {}, pos: {}, posFrom: {}, ovr: {}, prog: {}, order: null, mode: "rapide", scope: "selection", cur: 0, done: false, blankNeutral: false };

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
  const top = [...list].sort((a, b) => b.n - a.n || a.q.id.localeCompare(b.q.id)).slice(0, RV_QUICK_POS);
  const extra = list.filter(x => !top.includes(x) && (RV.ovr[c.id + "|" + x.p.qid] !== undefined || RV.posFrom[rvPosKey(x.p)] === c.id));
  return [...top, ...extra.map(x => Object.assign(x, { extra: true }))];
}

const rvPosKey = p => p.qid + ":" + p.idx;

/** Avis effectif sur une position pour un candidat : forcé > repris (global). */
function rvPosVal(cid, p) {
  const o = RV.ovr[cid + "|" + p.qid];
  if (o !== undefined) return { v: o, src: "forcé" };
  const g = RV.pos[rvPosKey(p)];
  if (g !== undefined) return { v: g, src: RV.posFrom[rvPosKey(p)] === cid ? "direct" : "repris", from: RV.posFrom[rvPosKey(p)] };
  return null;
}

function rvScaleHtml(cur, onclick, small) {
  return `<div class="rv-scale ${small ? "small" : ""}" role="radiogroup">${RV_SCALE.map(s =>
    `<button type="button" class="rv-btn ${cur === s.v ? "on" : ""} v${s.v + 2}" title="${s.label}" aria-label="${s.label}" onclick="${onclick.replace("$V", s.v)}">${s.ico}<span>${s.label}</span></button>`).join("")}</div>`;
}

/** Avis « calculé » sur le candidat : moyenne de vos avis sur ses positions et son programme. */
function rvCandAuto(c) {
  const vals = rvPosAvis(c).map(x => x.v).concat(rvProgAvis(c));
  if (!vals.length) return null;
  const m = vals.reduce((s, x) => s + x, 0) / vals.length;
  return { m, v: Math.max(-2, Math.min(2, Math.round(m))), n: vals.length };
}
/** Avis effectifs sur les positions du candidat ; « sans avis = neutre » remplit les positions affichées non notées. */
function rvPosAvis(c) {
  const all = QBANK.positions.filter(p => p.cid === c.id);
  const out = all.map(p => rvPosVal(c.id, p)).filter(Boolean);
  if (RV.blankNeutral) {
    const shown = new Set(rvPositions(c).map(x => x.p.qid));
    all.forEach(p => { if (shown.has(p.qid) && !rvPosVal(c.id, p)) out.push({ v: 0, src: "neutre" }); });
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
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "mes-choix-observatoire-2027.json";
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

function rvSetMode(m) { RV.mode = m; rvSave(); renderRevue(); }
function rvSetScope(s) { RV.scope = s; RV.cur = 0; rvSave(); renderRevue(); }
function rvReset() {
  if (!confirm("Effacer tous vos avis de la revue fiche par fiche ?")) return;
  RV = { cand: {}, pos: {}, posFrom: {}, ovr: {}, prog: {}, order: null, mode: RV.mode, scope: RV.scope, cur: 0, done: false, blankNeutral: RV.blankNeutral };
  rvSave(); renderRevue();
}

/** Score : moyenne de trois blocs (candidat, positions, programme), chacun ramené à 0-100 %. */
function rvScore(c) {
  const blocks = [];
  if (!rvHasAnyAvis(c)) return { c, score: null, blocks, nAvis: 0 };
  // avis sur le candidat : choisi par vous (compte comme un bloc) ; sinon calculé = déjà la moyenne des autres blocs
  if (RV.cand[c.id] !== undefined) blocks.push({ k: "Candidat", v: RV.cand[c.id], n: 1 });
  const pv = rvPosAvis(c);
  if (pv.length) blocks.push({ k: "Positions", v: pv.reduce((s, x) => s + x.v, 0) / pv.length, n: pv.length, repris: pv.filter(x => x.src === "repris").length, neutre: pv.filter(x => x.src === "neutre").length });
  const pp = rvProgAvis(c);
  if (pp.length) blocks.push({ k: "Programme", v: pp.reduce((s, x) => s + x, 0) / pp.length, n: pp.length });
  if (!blocks.length) return { c, score: null, blocks, nAvis: 0 };
  const m = blocks.reduce((s, b) => s + b.v, 0) / blocks.length;
  return { c, score: (m + 2) / 4, blocks, nAvis: blocks.reduce((s, b) => s + b.n, 0) };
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
  const pool = rvPool();
  if (!pool.length) { box.innerHTML = `<div class="empty-selection">Aucun candidat déclaré dans votre sélection. Choisissez « Tous les candidats déclarés » ou modifiez la sélection en haut de page.</div>`; renderRevueResult(); return; }
  RV.cur = Math.min(RV.cur || 0, pool.length - 1);
  const c = pool[RV.cur];
  const reviewed = pool.filter(rvHasAnyAvis).length;

  const posList = rvPositions(c);
  const posHtml = posList.length ? posList.map(({ p, q, extra }) => {
    const eff = rvPosVal(c.id, p);
    const fromC = eff && eff.from ? candById(eff.from) : null;
    const tag = !eff ? "" : eff.src === "repris" ? `<span class="rv-tag rep" title="Même position que ${esc(fromC ? fromC.name : "")} : votre avis est repris">↺ repris de ${esc(fromC ? shortName(fromC) : "un autre candidat")}</span>`
      : eff.src === "forcé" ? `<span class="rv-tag frc">✎ avis propre à ce candidat <button type="button" class="link-btn" onclick="rvResetOvr('${esc(c.id)}','${esc(q.id)}')">annuler</button></span>` : "";
    const same = QBANK.positions.filter(x => x.qid === p.qid && x.idx === p.idx && x.cid !== c.id).map(x => candById(x.cid)).filter(Boolean);
    return `<div class="rv-item${extra ? " rv-extra" : ""}">${extra ? `<div class="rv-tag frc">Affichée car vous avez donné un avis propre à ce candidat</div>` : ""}
      <div class="rv-q"><span class="q-id">${esc(q.id)}</span> ${esc(q.intitule)}</div>
      <div class="rv-pos"><strong>${esc(q.options[p.idx - 1] || p.libelle)}</strong>${p.citation ? `<blockquote>« ${esc(p.citation)} »</blockquote>` : ""}
        <small><a href="${safeUrl(p.url)}" target="_blank" rel="noopener">source ↗</a>${p.date ? " · " + formatDateFr(p.date) : ""}${same.length ? ` · même position : ${same.map(x => esc(shortName(x))).join(", ")}` : ""}</small></div>
      ${rvScaleHtml(eff ? eff.v : null, `rvSetPos('${esc(c.id)}','${esc(q.id)}',${p.idx},$V)`, true)} ${tag}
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
    <div class="rv-block"><h4>Mon avis sur le candidat</h4>${candBlock}</div>
    <div class="rv-block"><h4>Ses prises de position sourcées ${RV.mode === "rapide" && nAllPos > posList.length ? `<small>(${posList.length} sur ${nAllPos} en mode rapide)</small>` : `<small>(${nAllPos})</small>`}</h4>
      <p class="rv-hint">Votre avis sur une position est repris automatiquement pour les autres candidats qui ont la même position. Vous pouvez le changer pour l'un d'eux seulement.</p>${posHtml}</div>
    <div class="rv-block"><h4>Points clés de son programme</h4>${progHtml}</div>
    <div class="rv-nav">
      <button type="button" class="btn" onclick="rvGo(-1)" ${RV.cur === 0 ? "disabled" : ""}>← Précédent</button>
      ${RV.cur < pool.length - 1 ? `<button type="button" class="btn btn-primary" onclick="rvGo(1)">Suivant →</button>` : ""}
      <button type="button" class="btn ${RV.cur === pool.length - 1 ? "btn-primary" : ""}" onclick="rvFinish()">🏆 Voir mon classement</button>
    </div>`;
  renderRevueResult();
}

function renderRevueResult() {
  const box = document.getElementById("rv-result");
  if (!box) return;
  const { ordered, unrated, custom } = rvRanking();
  if (!ordered.length) { box.innerHTML = `<div class="empty-selection">Donnez au moins un avis sur un candidat, une position ou un point de programme pour obtenir un classement.</div>`; return; }
  const pct = r => Math.round(r.score * 100);
  const pod = ordered.slice(0, 3);
  const podOrder = [pod[1], pod[0], pod[2]].filter(Boolean);
  const podium = `<div class="rv-podium">${podOrder.map(r => {
    const rank = ordered.indexOf(r) + 1;
    return `<div class="rv-step s${rank}"><div class="rv-step-top">${avatarHtml(r.c, rank === 1 ? 64 : 52)}<strong>${esc(shortName(r.c))}</strong><span>${pct(r)} %</span></div><div class="rv-step-base">${rank}</div></div>`;
  }).join("")}</div>`;
  const rows = ordered.map((r, i) => `
    <details class="match-row">
      <summary>
        <span class="match-rank">${i + 1}</span>
        ${avatarHtml(r.c, 34)}
        <span class="match-name"><strong>${esc(r.c.name)}</strong><small>${esc(r.c.parti)}</small></span>
        <span class="match-bar"><span class="match-fill" style="width:${pct(r)}%"></span><b>${pct(r)} %</b></span>
        <span class="rv-move">
          <button type="button" class="btn-small" onclick="event.preventDefault(); rvMove('${esc(r.c.id)}',-1)" ${i === 0 ? "disabled" : ""} aria-label="Monter">↑</button>
          <button type="button" class="btn-small" onclick="event.preventDefault(); rvMove('${esc(r.c.id)}',1)" ${i === ordered.length - 1 ? "disabled" : ""} aria-label="Descendre">↓</button>
        </span>
      </summary>
      <p class="panel-desc">${r.blocks.map(b => `<strong>${b.k}</strong> : ${Math.round((b.v + 2) / 4 * 100)} % (${b.n} avis${b.repris ? `, dont ${b.repris} repris` : ""}${b.neutre ? `, dont ${b.neutre} sans avis compté(s) neutre(s)` : ""})`).join(" · ")}
        · <button type="button" class="link-btn" onclick="RV.cur=rvPool().findIndex(x=>x.id==='${esc(r.c.id)}');RV.done=false;rvSave();renderRevue();document.getElementById('rv-card').scrollIntoView({behavior:'smooth'})">revoir sa fiche</button></p>
    </details>`).join("");
  box.innerHTML = `
    ${podium}
    <p class="panel-desc">${custom ? `<strong>Classement modifié par vous.</strong> Les % restent ceux calculés à partir de vos avis. <button type="button" class="link-btn" onclick="rvResetOrder()">Revenir au classement calculé</button>` : "Classé selon vos avis. Utilisez ↑ ↓ pour corriger l'ordre selon votre préférence personnelle."}</p>
    ${rows}
    ${unrated.length ? `<h4 class="match-sub">Sans avis pour l'instant (${unrated.length})</h4><p class="panel-desc">${unrated.map(r => esc(r.c.name)).join(", ")}</p>` : ""}`;
}

rvLoad();
