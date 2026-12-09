/* ============================================================
   v2.14 — « Mon avis & mes votes » dans la fiche candidat
   Reprend les mêmes données que « Mon choix » (avis de Départager
   + réponses du questionnaire), modifiables depuis la fiche.
   Toute modification ici met à jour Mon choix, et inversement.
   ============================================================ */

let FA_CUR = null; // { id, sub } de la fiche ouverte

/** Bandeau compact en haut de chaque fiche : avis sur le candidat. */
function faStripHtml(c) {
  if (typeof RV === "undefined" || typeof rvScaleHtml !== "function") return "";
  if (FA_CUR && FA_CUR.sub === "avis") return ""; // l'onglet complet contient déjà ce bloc
  const manual = RV.cand[c.id];
  const auto = QBANK.questions.length ? rvCandAuto(c) : null;
  const cur = manual !== undefined ? manual : (auto ? auto.v : null);
  const how = manual !== undefined ? "✋ choisi par vous" : auto ? `🧮 calculé d'après ${auto.n} avis` : "pas encore d'avis";
  const m = QBANK.questions.length && typeof computeMatch === "function" ? computeMatch(c) : null;
  const pct = m && m.score !== null ? Math.round(m.score * 100) : null;
  return `<div class="fa-strip">
    <span class="fa-strip-lbl">❤️ Mon avis</span>
    ${rvScaleHtml(cur, `faSetCand('${esc(c.id)}',$V)`, true)}
    <small class="fa-how">${how}${pct !== null ? ` · 🎯 proximité avec vos réponses : <strong>${pct} %</strong>` : ""}</small>
    <button type="button" class="link-btn" onclick="openCandidateModal('${esc(c.id)}','avis')">Détailler mes avis et mes votes →</button>
  </div>`;
}

/** Onglet complet. */
function faTabHtml(c) {
  if (!QBANK.questions.length) {
    ensureQuestionBank().then(() => faRefresh());
    return `<p class="panel-desc">Chargement des questions…</p>`;
  }
  const auto = rvCandAuto(c), manual = RV.cand[c.id];
  const autoLbl = auto ? RV_SCALE.find(s => s.v === auto.v) : null;
  const candBlock = manual !== undefined
    ? `${rvScaleHtml(manual, `faSetCand('${esc(c.id)}',$V)`)}<p class="rv-hint">✋ Avis choisi par vous.${auto ? ` Calcul d'après vos avis : ${autoLbl.ico} ${esc(autoLbl.label)}.` : ""} <button type="button" class="link-btn" onclick="faClearCand('${esc(c.id)}')">Utiliser l'avis calculé</button></p>`
    : `${rvScaleHtml(auto ? auto.v : null, `faSetCand('${esc(c.id)}',$V)`)}<p class="rv-hint">🧮 ${auto ? `<strong>Calculé</strong> d'après ${auto.n > 1 ? `vos ${auto.n} avis` : "votre avis"} sur ses positions et son programme.` : "Sera calculé d'après vos avis ci-dessous."} Cliquez sur un niveau pour choisir vous-même.</p>`;

  const m = computeMatch(c);
  const pct = m.score !== null ? Math.round(m.score * 100) : null;
  const matchLine = pct !== null
    ? `🎯 Proximité avec vos réponses aux questions : <strong>${pct} %</strong> (${m.common} question(s) en commun).`
    : `🎯 Proximité : pas encore calculable (${m.common} question(s) en commun avec ses positions sourcées, il en faut au moins ${MIN_COMMON}).`;

  const positions = QBANK.positions.filter(p => p.cid === c.id)
    .map(p => ({ p, q: QBANK.questions.find(q => q.id === p.qid) })).filter(x => x.q)
    .sort((a, b) => QBANK.questions.indexOf(a.q) - QBANK.questions.indexOf(b.q));

  const posHtml = positions.length ? positions.map(({ p, q }) => {
    const eff = rvPosVal(c.id, p);
    const units = qUnits(q), u = qUnitOf(q, p.idx);
    const fromC = eff && eff.from ? candById(eff.from) : null;
    const tag = !eff ? "" : eff.src === "étape 1" ? `<span class="rv-tag rep">✔ d'après votre vote</span>`
      : eff.src === "estimé" ? `<span class="rv-tag est" title="Estimé d'après votre avis sur une option voisine (poids réduit)">≈ estimé</span>`
      : eff.src === "repris" ? `<span class="rv-tag rep">↺ repris de ${esc(fromC ? shortName(fromC) : "un autre candidat")}</span>`
      : eff.src === "forcé" ? `<span class="rv-tag frc">✎ avis propre à ce candidat <button type="button" class="link-btn" onclick="faResetOvr('${esc(c.id)}','${esc(q.id)}')">annuler</button></span>` : "";
    const a = QANSWERS[q.id];
    const au = answerUnit(q, a);
    const agree = a && isAnswered(a) ? matchAgree(q, a, p) : null;
    const verdict = agree === null ? `<span class="fa-vote none">Pas encore voté</span>`
      : agree >= 0.99 ? `<span class="fa-vote ok">✔ même choix que lui</span>`
      : agree > 0 ? `<span class="fa-vote mid">≈ proche (${Math.round(agree * 100)} %)</span>`
      : `<span class="fa-vote ko">✖ choix opposé</span>`;
    const opts = q.options.map((o, k) => {
      const i = k + 1;
      const mine = a && (a.idx === i || (a.g && qUnitOf(q, i) === au));
      const his = i === p.idx;
      return `<button type="button" class="fa-opt ${mine ? "mine" : ""} ${his ? "his" : ""}" onclick="faSetAnswer('${esc(q.id)}',${i})" title="${mine ? "Votre vote" : "Voter pour cette option"}${his ? " · position de " + esc(shortName(c)) : ""}">${his ? "📍 " : ""}${esc(o)}${mine ? " ✔" : ""}</button>`;
    }).join("");
    return `<div class="rv-item fa-item">
      <div class="rv-q"><span class="q-id">${esc(q.id)}</span> ${esc(q.intitule)}</div>
      <div class="rv-pos">${p.citation ? `<blockquote>« ${esc(p.citation)} »</blockquote>` : ""}
        <small>📍 Sa position : <strong>${esc(p.libelle && p.libelle !== q.options[p.idx - 1] ? p.libelle : propLabel(q, p.idx))}</strong> · <a href="${safeUrl(p.url)}" target="_blank" rel="noopener">source ↗</a>${p.date ? " · " + formatDateFr(p.date) : ""}</small></div>
      <div class="fa-row"><span class="fa-row-lbl">🗳️ Mon vote</span> ${verdict}
        ${a && isAnswered(a) ? `<button type="button" class="link-btn" onclick="faSetAnswer('${esc(q.id)}',0)">effacer</button>` : ""}</div>
      <div class="fa-opts">${opts}</div>
      ${units[0].dir ? `<small class="rv-hint">Sens : « ${esc(units[u - 1].label)} » (${u} sur ${units.length}).</small>` : ""}
      <div class="fa-row"><span class="fa-row-lbl">❤️ Mon avis sur cette position</span>
        ${rvScaleHtml(eff && eff.src !== "estimé" ? eff.v : (eff ? Math.round(eff.v) : null), `faSetPos('${esc(c.id)}','${esc(q.id)}',${p.idx},$V)`, true)} ${tag}</div>
    </div>`;
  }).join("") : `<p class="panel-desc">Aucune position sourcée n'est encore saisie pour ce candidat : il n'y a rien sur quoi voter ou donner un avis pour l'instant.</p>`;

  const prog = rvProgPoints(c);
  const progHtml = prog.length ? prog.map((pt, i) => `<div class="rv-item"><div class="rv-q">${esc(pt)}</div>${rvScaleHtml(RV.prog[c.id + "|" + i], `faSetProg('${esc(c.id)}',${i},$V)`, true)}</div>`).join("")
    : `<p class="panel-desc">Points clés du programme non renseignés dans la base.</p>`;

  return `
    ${typeof choixSaveBarHtml === "function" ? choixSaveBarHtml() : ""}
    <p class="rv-hint">Ce sont <strong>les mêmes choix</strong> que dans « 🧭 Mon choix » : un vote ou un avis modifié ici est repris partout (classements, Départager), et inversement. Ils restent enregistrés dans ce navigateur.</p>
    <div class="rv-block"><h4>Mon avis sur ${esc(c.name)}</h4>${candBlock}<p class="rv-hint">${matchLine}</p></div>
    <div class="rv-block"><h4>Ses positions sourcées : mes votes et mes avis <small>(${positions.length})</small></h4>
      <p class="rv-hint">📍 = sa position, ✔ = votre vote. Cliquez sur une option pour voter (cela modifie votre réponse à la question pour tous les candidats). L'avis 😠…😍 porte sur sa proposition et est repris chez les candidats qui ont la même.</p>
      ${posHtml}</div>
    <div class="rv-block"><h4>Points clés de son programme</h4>${progHtml}</div>`;
}

/** Re-dessine la fiche ouverte en gardant la position de défilement. */
function faRefresh() {
  const modal = document.getElementById("cand-modal");
  if (!FA_CUR || !modal || !modal.classList.contains("open")) return;
  const scrollers = [modal, modal.querySelector(".modal-content"), document.getElementById("modal-body")].filter(Boolean);
  const pos = scrollers.map(el => el.scrollTop);
  openCandidateModal(FA_CUR.id, FA_CUR.sub, true);
  scrollers.forEach((el, i) => { el.scrollTop = pos[i]; });
}
function faAfter() { faRefresh(); if (typeof renderMatch === "function") renderMatch(); if (typeof renderFichesTab === "function") renderFichesTab(); }

function faSetCand(cid, v) { rvSetCand(cid, v); faAfter(); }
function faClearCand(cid) { rvClearCand(cid); faAfter(); }
function faSetPos(cid, qid, idx, v) { rvSetPos(cid, qid, idx, v); faAfter(); }
function faResetOvr(cid, qid) { rvResetOvr(cid, qid); faAfter(); }
function faSetProg(cid, i, v) { rvSetProg(cid, i, v); faAfter(); }
function faSetAnswer(qid, idx) {
  const a = QANSWERS[qid];
  if (idx && a && a.idx === idx) idx = 0; // re-clic sur son vote = effacer
  setAnswer(qid, idx);
  if (typeof renderRevue === "function") renderRevue();
  faAfter();
}

/** Petit indicateur d'avis pour les cartes de la grille « Fiches candidats ». */
function faBadge(c) {
  if (typeof RV === "undefined") return "";
  const manual = RV.cand[c.id];
  const auto = manual === undefined && QBANK.questions.length ? rvCandAuto(c) : null;
  const v = manual !== undefined ? manual : auto ? auto.v : null;
  if (v === null || v === undefined) return "";
  const s = RV_SCALE.find(x => x.v === v);
  return `<span class="fa-badge" title="Mon avis : ${esc(s.label)}${manual === undefined ? " (calculé)" : ""}">${s.ico}</span>`;
}
