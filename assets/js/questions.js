/* ==========================================================================
   Observatoire Présidentielle 2027 — Questions & Mon match
   Version : v2.0 (2026-12-08)

   Données : onglets Questions / Positions / Mesures (Web App, champ
   `questions`…), sinon data/questions.json (instantané de la banque).
   Règles de neutralité :
     - une position n'est affichée que si elle est sourcée (source_url) ;
     - aucune position n'est déduite ni estimée par l'observatoire ;
     - accord sur une question = 1 − |réponse − position| / (nb options − 1) ;
     - score = moyenne pondérée par l'importance choisie par l'utilisateur,
       calculée uniquement sur les questions où le candidat a une position ;
     - la couverture (questions comparables / questions répondues) est
       toujours affichée ; en dessous de MIN_COMMON questions, pas de score.
   ========================================================================== */

const QSTORE_KEY = "obs2027.questionnaire.v1";
const MIN_COMMON = 3;
const Q_PRIOR = 2;
const AXE_LABELS = {
  Economie: "Économie", Retraites: "Retraites", Social: "Social", Ecologie: "Écologie",
  Securite: "Sécurité & justice", Immigration: "Immigration", Europe: "Europe & défense",
  Institutions: "Institutions", Sante_Education: "Santé & éducation"
};
const IMPORTANCE = [
  { v: 1, label: "Normal" },
  { v: 2, label: "Important" },
  { v: 3, label: "Très important" }
];

let QBANK = { questions: [], positions: [], mesures: [], source: "" };
let QANSWERS = {};      // { Q01: { idx: 2, w: 1 } }
let QFILTER_AXE = "";
let QMATCH_SCOPE = "all"; // all | selection
// v2.1 : « perso » = je réponds seul ; « eclaire » = je vois sous chaque option les candidats sélectionnés qui l'ont choisie
const QMODE_KEY = "obs2027.qmode.v1";
let QMODE = (() => { try { return localStorage.getItem(QMODE_KEY) === "eclaire" ? "eclaire" : "perso"; } catch (e) { return "perso"; } })();
let QBANK_FALLBACK = null;
// v2.4 : questionnaire rapide (12 questions : la plus documentée de chaque thème, puis les plus documentées) ou complet
const QLEN_KEY = "obs2027.qlen.v1";
const QUICK_N = 12;
const QLEN_MODES = ["express", "rapide", "long"];
let QLEN = (() => { try { const v = localStorage.getItem(QLEN_KEY); return QLEN_MODES.includes(v) ? v : "rapide"; } catch (e) { return "rapide"; } })();
/* v2.25 — Express : les 5 questions qui départagent le mieux les principaux candidats
   (recherche exhaustive sur les positions sourcées du 27/12/2026 : chacun des 10 principaux
   candidats positionné sur au moins 3 des 5, 40 paires sur 45 départagées).
   Si l'une manque dans la base, on complète avec les questions du mode rapide. */
const EXPRESS_IDS = ["Q04", "Q22", "Q27", "Q12", "Q50"];
function expressQuestionIds() {
  const have = new Set(QBANK.questions.map(q => q.id));
  const ids = EXPRESS_IDS.filter(id => have.has(id));
  [...quickQuestionIds()].forEach(id => { if (ids.length < 5 && !ids.includes(id)) ids.push(id); });
  return new Set(ids.slice(0, 5));
}
function quickQuestionIds() {
  // v2.8 : on garde les questions qui DIFFÉRENCIENT le plus les candidats (positionnés × écart entre leurs positions)
  const n = q => (typeof questionPower === "function" ? questionPower(q.id) : QBANK.positions.filter(p => p.qid === q.id).length);
  const byCov = [...QBANK.questions].sort((a, b) => n(b) - n(a) || a.id.localeCompare(b.id));
  const ids = [];
  [...new Set(QBANK.questions.map(q => q.axe))].forEach(ax => { const q = byCov.find(x => x.axe === ax); if (q) ids.push(q.id); });
  byCov.forEach(q => { if (ids.length < QUICK_N && !ids.includes(q.id)) ids.push(q.id); });
  return new Set(ids.slice(0, QUICK_N));
}
function activeQuestions() {
  if (QLEN === "long") return QBANK.questions;
  const ids = QLEN === "express" ? expressQuestionIds() : quickQuestionIds();
  return QBANK.questions.filter(q => ids.has(q.id));
}
function setQuestionLength(m) {
  QLEN = QLEN_MODES.includes(m) ? m : "rapide";
  try { localStorage.setItem(QLEN_KEY, QLEN); } catch (e) { /* */ }
  document.querySelectorAll(".q-len-btn").forEach(b => b.classList.toggle("on", b.dataset.len === QLEN));
  QFILTER_AXE = "";
  renderQuestionnaire(); updateAnswerCount();
}

function loadAnswers() {
  try { QANSWERS = JSON.parse(localStorage.getItem(QSTORE_KEY) || "{}") || {}; } catch (e) { QANSWERS = {}; }
}
function saveAnswers() {
  try { localStorage.setItem(QSTORE_KEY, JSON.stringify(QANSWERS)); } catch (e) { /* navigation privée */ }
}

function normalizeQuestion(q) {
  const opts = Array.isArray(q.options) ? q.options : String(q.options || "").split("|");
  return {
    id: String(q.question_id || q.id || "").trim(),
    axe: q.axe || "",
    theme: q.theme || "",
    intitule: q.intitule || "",
    enjeu: q.enjeu || "",
    options: opts.map(o => String(o).trim()).filter(Boolean)
  };
}

/** Assemble la banque : données en direct si présentes, sinon instantané data/questions.json. */
async function ensureQuestionBank() {
  const live = APP_DATA && Array.isArray(APP_DATA.questions) && APP_DATA.questions.length ? APP_DATA : null;
  let src = live;
  let label = "base en direct";
  if (!src) {
    if (!QBANK_FALLBACK) {
      try { QBANK_FALLBACK = await fetchJsonWithTimeout(APP_CONFIG.QUESTIONS_URL + "?t=" + Date.now(), 15000); }
      catch (e) { QBANK_FALLBACK = { questions: [], positions: [], mesures: [] }; }
    }
    src = QBANK_FALLBACK;
    label = "instantané de la banque de questions";
  }
  const questions = (src.questions || []).map(normalizeQuestion).filter(q => q.id && q.options.length >= 2);
  const nOpts = Object.fromEntries(questions.map(q => [q.id, q.options.length]));
  const positions = (src.positions || []).map(p => ({
    cid: String(p.candidat_id || "").trim(),
    qid: String(p.question_id || "").trim(),
    idx: Number(p.position_index),
    libelle: p.position_libelle || "",
    citation: p.citation_exacte || "",
    url: p.source_url || "",
    date: p.date_source || "",
    preuve: p.niveau_preuve || "",
    statut: p.statut_verification || ""
  })).filter(p => p.cid && nOpts[p.qid] && String(p.url).trim() && p.idx >= 1 && p.idx <= nOpts[p.qid]);
  const mesures = Array.isArray(src.mesures) ? src.mesures : [];
  QBANK = { questions, positions, mesures, source: label };
  if (typeof renderPageKpis === "function") setTimeout(() => renderPageKpis(), 0);
}

function positionOf(cid, qid) {
  return QBANK.positions.find(p => p.cid === cid && p.qid === qid) || null;
}
function axeLabel(a) { return AXE_LABELS[a] || a || "—"; }

/* ---------- Questionnaire ---------- */
function renderQuestionnaire() {
  const box = document.getElementById("q-list");
  if (!box) return;
  const QS = activeQuestions();
  document.querySelectorAll(".q-len-btn").forEach(b => b.classList.toggle("on", b.dataset.len === QLEN));
  const nAll = document.getElementById("q-len-all"); if (nAll) nAll.textContent = `(${QBANK.questions.length})`;
  const xh = document.getElementById("q-express-hint"); if (xh) xh.hidden = QLEN !== "express";
  const axes = [...new Set(QS.map(q => q.axe))];
  const sel = document.getElementById("q-axe-filter");
  if (sel) {
    sel.innerHTML = `<option value="">Tous les thèmes (${QS.length})</option>` +
      axes.map(a => `<option value="${esc(a)}" ${a === QFILTER_AXE ? "selected" : ""}>${esc(axeLabel(a))} (${QS.filter(q => q.axe === a).length})</option>`).join("");
  }
  const list = QS.filter(q => !QFILTER_AXE || q.axe === QFILTER_AXE);
  if (!list.length) { box.innerHTML = `<div class="empty-selection">Banque de questions indisponible.</div>`; return; }

  box.innerHTML = list.map(q => {
    const a = QANSWERS[q.id] || {};
    const nPos = QBANK.positions.filter(p => p.qid === q.id).length;
    const eclaire = QMODE === "eclaire";
    const selC = eclaire ? selectedCandidates() : [];
    // v2.9 : en mode rapide, on répond par SENS (ex. partir plus tôt / 64 ans / plus tard) quand la question en a
    const byDir = QLEN !== "long" && qHasDir(q);
    const units = qUnits(q);
    const items = byDir ? units.map((u, k) => ({ v: k + 1, txt: u.label, sub: u.idxs.length > 1 ? u.idxs.map(i => q.options[i - 1]).join(" · ") : "", idxs: u.idxs, on: answerUnit(q, a) === k + 1 }))
      : q.options.map((o, i) => ({ v: i + 1, txt: o, sub: "", idxs: [i + 1], on: a.idx === i + 1, part: !a.idx && a.g && units[a.g - 1]?.idxs.includes(i + 1) }));
    const opts = items.map(it => `
      <label class="q-opt ${it.on ? "on" : ""} ${it.part ? "part" : ""}">
        <input type="radio" name="q-${esc(q.id)}" value="${it.v}" ${it.on ? "checked" : ""} onchange="setAnswer('${esc(q.id)}', ${it.v}, ${byDir})" />
        <span>${esc(it.txt)}${it.sub ? `<small class="q-sub">${esc(it.sub)}</small>` : ""}</span>
      </label>${eclaire ? qCandPills(q, selC.filter(c => { const p = positionOf(c.id, q.id); return p && it.idxs.includes(p.idx); })) : ""}`).join("");
    const sansPos = eclaire ? selC.filter(c => !positionOf(c.id, q.id)) : [];
    return `
      <article class="q-card ${isAnswered(a) ? "answered" : ""}" id="qcard-${esc(q.id)}">
        <div class="q-head">
          <span class="q-id">${esc(q.id)}</span>
          <span class="q-axe">${typeof themeIco === "function" ? themeIco(q.axe) : ""}${esc(axeLabel(q.axe))} · ${esc(q.theme)}</span>
          <span class="q-npos" title="Nombre de candidats dont la position sur cette question est sourcée">${nPos} position(s) sourcée(s)</span>
          ${typeof questionPower === "function" && questionPower(q.id) >= 1.5 ? `<span class="q-diff" title="Les candidats positionnés sur cette question ont des positions très différentes : elle aide à les départager">🔀 différenciante</span>` : ""}
        </div>
        <h3 class="q-title">${esc(q.intitule)}</h3>
        <p class="q-enjeu">${esc(q.enjeu)}</p>
        ${byDir ? `<p class="q-dirnote">Mode rapide : répondez sur le <strong>sens</strong>. Le détail des options est en petit ; le mode complet permet de choisir l'option exacte.</p>` : (a.g && !a.idx ? `<p class="q-dirnote">Votre réponse en mode rapide : <strong>${esc(answerLabel(q, a))}</strong>. Choisissez une option exacte pour préciser.</p>` : "")}
        <div class="q-opts" role="radiogroup" aria-label="${esc(q.intitule)}">
          ${opts}
          <label class="q-opt q-none ${!isAnswered(a) ? "on" : ""}">
            <input type="radio" name="q-${esc(q.id)}" value="0" ${!isAnswered(a) ? "checked" : ""} onchange="setAnswer('${esc(q.id)}', 0)" />
            <span>Sans avis / passer</span>
          </label>
        </div>
        ${eclaire ? `<div class="q-quote" id="qquote-${esc(q.id)}" hidden></div>
        <div class="q-unknown">${sansPos.length ? `<span class="q-unknown-lbl" title="Aucune déclaration ou source vérifiable trouvée à ce jour pour ces candidats sur cette question. Rien n'est déduit.">❔ Position inconnue</span>
          <span class="q-cands">${sansPos.map(c => `${candChip(c, { short: true, cls: "unk" })}`).join("")}</span>` : `<span class="q-unknown-lbl ok">✓ Tous les candidats sélectionnés ont une position sourcée.</span>`}</div>` : ""}
        <div class="q-weight">
          Importance pour moi :
          ${IMPORTANCE.map(w => `<button type="button" class="q-w ${(a.w || 1) === w.v ? "on" : ""}" ${isAnswered(a) ? "" : "disabled"} onclick="setWeight('${esc(q.id)}', ${w.v})">${w.label}</button>`).join("")}
        </div>
      </article>`;
  }).join("");
  updateAnswerCount();
}

/* ---------- v2.1 : mode éclairé ---------- */
function shortName(c) {
  const parts = String(c.name || "").trim().split(/\s+/);
  return parts.length > 1 ? parts.slice(1).join(" ").replace(/^(de|d'|du)\s+/i, "") : c.name;
}
function qCandPills(q, cands) {
  if (!cands.length) return "";
  return `<div class="q-cands">${cands.map(c => `
    <button type="button" class="q-cand cand-chip" style="--cc:${esc(c.color)}; --cc-ink:${textOn(c.color)};"
            onmouseenter="showPositionCard('${esc(c.id)}','${esc(q.id)}', event)" onmousemove="moveHoverCard(event)" onmouseleave="hideHoverCard()"
            onclick="showPositionQuote('${esc(c.id)}','${esc(q.id)}')"
            aria-label="${esc(c.name)} : voir sa position et la source">${esc(shortName(c))}</button>`).join("")}</div>`;
}
function showPositionCard(cid, qid, ev) {
  const c = candById(cid), p = positionOf(cid, qid);
  const card = document.getElementById("hemicycleHoverCard");
  if (!c || !p || !card) return;
  card.style.borderLeftColor = c.color;
  card.innerHTML = `
    <div class="hemi-hover-head">${avatarHtml(c, 40)}
      <div><div style="font-weight:800; color:var(--navy);">${esc(c.name)}</div>
      <div style="font-size:0.76rem; color:var(--ink-soft);">${esc(c.parti)}</div></div></div>
    <div style="font-size:0.82rem; font-weight:700; margin:6px 0 4px;">${esc(p.libelle)}</div>
    <div style="font-size:0.78rem; font-style:italic; color:var(--ink-soft);">« ${esc(p.citation)} »</div>
    <div style="font-size:0.72rem; color:var(--ink-muted); margin-top:6px;">${p.date ? esc(formatDateFr(p.date)) + " · " : ""}Clic : afficher la citation et le lien vers la source</div>`;
  card.classList.add("visible");
  moveHoverCard(ev);
}
function showPositionQuote(cid, qid) {
  hideHoverCard();
  const c = candById(cid), p = positionOf(cid, qid);
  const box = document.getElementById("qquote-" + qid);
  if (!c || !p || !box) return;
  if (!box.hidden && box.dataset.cid === cid) { box.hidden = true; return; }
  box.dataset.cid = cid;
  box.style.borderLeftColor = c.color;
  box.innerHTML = `<strong>${esc(c.name)}</strong> — ${esc(p.libelle)}
    <blockquote>« ${esc(p.citation)} »</blockquote>
    <a href="${safeUrl(p.url)}" target="_blank" rel="noopener">Source</a>${p.date ? ` · ${formatDateFr(p.date)}` : ""}${p.preuve ? ` · ${esc(p.preuve)}` : ""}
    <button type="button" class="btn-small" style="float:right;" onclick="this.parentElement.hidden=true">Fermer</button>`;
  box.hidden = false;
}
function setQuestionMode(m) {
  QMODE = m === "eclaire" ? "eclaire" : "perso";
  try { localStorage.setItem(QMODE_KEY, QMODE); } catch (e) { /* navigation privée */ }
  document.querySelectorAll(".q-mode-btn").forEach(b => b.classList.toggle("on", b.dataset.mode === QMODE));
  const hint = document.getElementById("q-mode-hint");
  if (hint) hint.hidden = QMODE !== "eclaire";
  renderQuestionnaire();
}

function setAnswer(qid, idx, byDir) {
  const w = (QANSWERS[qid] && QANSWERS[qid].w) || 1;
  if (idx) QANSWERS[qid] = byDir ? { g: idx, w } : { idx, w };
  else delete QANSWERS[qid];
  saveAnswers();
  const card = document.getElementById("qcard-" + qid);
  if (card) {
    card.classList.toggle("answered", !!idx);
    card.querySelectorAll(".q-opt").forEach(l => { const on = Number(l.querySelector("input").value) === idx; l.classList.toggle("on", on); l.querySelector("input").checked = on; l.classList.remove("part"); });
    card.querySelectorAll(".q-w").forEach(b => { b.disabled = !idx; });
  }
  updateAnswerCount();
  renderMatch();
}

function setWeight(qid, w) {
  if (!QANSWERS[qid]) return;
  QANSWERS[qid].w = w;
  saveAnswers();
  const card = document.getElementById("qcard-" + qid);
  if (card) card.querySelectorAll(".q-w").forEach((b, i) => b.classList.toggle("on", IMPORTANCE[i].v === w));
  renderMatch();
}

function resetAnswers() {
  if (!confirm("Effacer toutes vos réponses ? (elles ne sont stockées que dans ce navigateur)")) return;
  QANSWERS = {};
  saveAnswers();
  renderQuestionnaire();
  renderMatch();
}

function updateAnswerCount() {
  const n = Object.keys(QANSWERS).filter(k => QBANK.questions.some(q => q.id === k)).length;
  const el = document.getElementById("q-count");
  const QS = activeQuestions();
  const nIn = Object.keys(QANSWERS).filter(k => QS.some(q => q.id === k)).length;
  if (el) el.textContent = QLEN === "long" ? `${n} / ${QBANK.questions.length} question(s) répondue(s)` : `${nIn} / ${QS.length} en mode ${QLEN === "express" ? "express" : "rapide"} (${n} au total)`;
}

/* ---------- Calcul de proximité ---------- */
function computeMatch(c) {
  const answered = QBANK.questions.filter(q => QANSWERS[q.id]);
  let sw = 0, sa = 0;
  const details = [];
  answered.forEach(q => {
    const a = QANSWERS[q.id];
    const p = positionOf(c.id, q.id);
    if (!p) { details.push({ q, a, p: null }); return; }
    const agree = matchAgree(q, a, p);
    sw += a.w; sa += a.w * agree;
    details.push({ q, a, p, agree });
  });
  // v2.23 : tendances (sens sur un axe, sans option précise) — poids ½, sans double compte
  const tends = typeof tendMatchParts === "function" ? tendMatchParts(c) : [];
  tends.forEach(x => { sw += TEND_W; sa += TEND_W * x.agree; });
  const common = details.filter(d => d.p).length + tends.length;
  return {
    c, answered: answered.length, common, tends,
    coverage: answered.length ? common / answered.length : 0,
    // v2.6 : lissage vers 50 % (Q_PRIOR questions fictives à 50 %) pour ne pas favoriser les candidats avec peu de positions comparables
    score: common >= MIN_COMMON && sw ? (sa + Q_PRIOR * 0.5) / (sw + Q_PRIOR) : null,
    raw: sw ? sa / sw : null,
    details
  };
}

function renderMatch() {
  const box = document.getElementById("q-match");
  if (typeof updateChoixCounts === "function") updateChoixCounts();
  if (!box) return;
  const nAnswered = QBANK.questions.filter(q => QANSWERS[q.id]).length;
  const pool = QMATCH_SCOPE === "selection" ? selectedCandidates() : allCandidates();
  const nPositions = QBANK.positions.length;

  if (!nAnswered) {
    box.innerHTML = `${typeof choixSaveBarHtml === "function" ? choixSaveBarHtml() : ""}<div class="empty-selection">Répondez à au moins ${MIN_COMMON} questions pour voir les candidats dont les positions sourcées sont les plus proches des vôtres.</div>`;
    return;
  }
  if (!nPositions) {
    box.innerHTML = `<div class="notice-box">
        <strong>Aucune position de candidat n'est encore sourcée dans la base.</strong>
        Vos ${nAnswered} réponse(s) sont enregistrées dans ce navigateur. Le classement s'affichera dès que des positions
        documentées (citation + lien vers le document) auront été saisies dans la base.
        L'observatoire ne déduit ni n'estime aucune position.
      </div>`;
    return;
  }

  const results = pool.map(computeMatch);
  const scored = results.filter(r => r.score !== null)
    .sort((a, b) => b.score - a.score || b.common - a.common || drawRank(a.c.id) - drawRank(b.c.id));
  QLAST_SCORED = scored;
  const insufficient = results.filter(r => r.score === null)
    .sort((a, b) => drawRank(a.c.id) - drawRank(b.c.id));

  const row = (r, rank) => {
    const pct = r.score !== null ? Math.round(r.score * 100) : null;
    const why = r.details.filter(d => d.p).sort((a, b) => b.a.w - a.a.w || (a.agree ?? 0) - (b.agree ?? 0)).map(d => `
        <tr>
          <td><strong>${esc(d.q.id)}</strong> ${esc(d.q.intitule)}</td>
          <td>${esc(answerLabel(d.q, d.a))}${d.a.w > 1 ? ` <small>(${esc(IMPORTANCE[d.a.w - 1].label.toLowerCase())})</small>` : ""}</td>
          <td>${esc(d.q.options[d.p.idx - 1])}${d.a.g ? ` <small>(${esc(qUnits(d.q)[qUnitOf(d.q, d.p.idx) - 1].short)})</small>` : ""}${d.p.citation ? `<br><small class="q-quote">« ${esc(d.p.citation)} »</small>` : ""}
              <br><a href="${safeUrl(d.p.url)}" target="_blank" rel="noopener">source</a>${d.p.date ? ` · ${formatDateFr(d.p.date)}` : ""}${d.p.statut ? ` · ${esc(d.p.statut)}` : ""}</td>
          <td class="num">${Math.round(d.agree * 100)} %</td>
        </tr>`).join("");
    return `
      <details class="match-row">
        <summary>
          <span class="match-rank">${rank ? rank : "–"}</span>
          ${avatarHtml(r.c, 34)}
          <span class="match-name">${candChip(r.c, { sub: r.c.parti })}</span>
          <span class="match-bar" title="Accord pondéré sur les questions comparables">
            ${pct !== null ? `<span class="match-fill" style="width:${pct}%"></span><b>${pct} %</b>` : `<b class="muted">données insuffisantes</b>`}
          </span>
          <span class="match-cov" title="Questions où le candidat a une position sourcée / questions auxquelles vous avez répondu">
            ${r.common}/${r.answered} comparables
          </span>
        </summary>
        ${r.common ? `<div class="table-wrap"><table class="q-why">
          <thead><tr><th>Question</th><th>Votre réponse</th><th>Position sourcée du candidat</th><th>Accord</th></tr></thead>
          <tbody>${why}</tbody></table></div>` : `<p class="panel-desc">Aucune position sourcée de ce candidat sur les questions auxquelles vous avez répondu.</p>`}
        ${r.tends && r.tends.length ? `<div class="q-why-tend"><strong>↗ Tendances déclarées prises en compte</strong> (poids ½, pas de position précise sur l'axe) :<ul>${r.tends.map(x => `<li>${x.ax.ico} ${esc(x.ax.label)} : <b>${x.side > 0 ? esc(x.ax.posS) : esc(x.ax.negS)}</b> — vous êtes ${x.u.v > 0.5 ? "côté « " + esc(x.ax.posS) + " »" : x.u.v < 0.5 ? "côté « " + esc(x.ax.negS) + " »" : "au milieu"} (${x.u.n} réponse(s)) → accord ${Math.round(x.agree * 100)} %<br><small class="q-quote">« ${esc(x.t.citation_exacte || "")} »</small> <a href="${safeUrl(x.t.source_url)}" target="_blank" rel="noopener">source</a></li>`).join("")}</ul></div>` : ""}
        ${r.details.some(d => !d.p) ? `<p class="q-why-unk">❔ <strong>Position inconnue</strong> (aucune source trouvée à ce jour, non comptée dans le %) : ${r.details.filter(d => !d.p).map(d => `<span title="${esc(d.q.intitule)}">${esc(d.q.id)} ${esc(d.q.theme || d.q.intitule)}</span>`).join(" · ")}</p>` : ""}
      </details>`;
  };

  box.innerHTML = `
    ${typeof choixSaveBarHtml === "function" ? choixSaveBarHtml() : ""}
    ${typeof podiumHtml === "function" ? podiumHtml(scored.map(r => ({ c: r.c, pct: Math.round(r.score * 100) }))) : ""}
    <p class="panel-desc">Classement calculé dans votre navigateur sur ${nAnswered} réponse(s), à partir de ${nPositions} position(s) sourcée(s).
      Un score n'est affiché qu'à partir de ${MIN_COMMON} questions comparables ; il est lissé vers 50 % (comme si ${Q_PRIOR} questions supplémentaires étaient à 50 %) pour qu'un candidat comparé sur peu de questions ne soit pas avantagé. À score égal : ordre tiré au sort.</p>
    ${(() => { // v2.21 — couverture : un candidat sans position sourcée ne peut pas être classé
      const decl = pool.filter(c => isDeclared(c)), none = decl.filter(c => !QBANK.positions.some(p => p.cid === c.id) && !(typeof tendancesOf === "function" && tendancesOf(c.id).length));
      return none.length ? `<div class="notice-box coverage-note">⚠️ <strong>${none.length} candidat(s) sur ${decl.length}</strong> n'ont encore aucune position sourcée dans la base : ils ne peuvent pas apparaître dans ce classement, ce qui ne dit rien de leurs idées. Leurs autres propositions éventuelles sont sur leur fiche. <details><summary>Voir lesquels</summary><div class="tw-chips">${none.map(c => candChip(c, { short: true })).join("")}</div></details></div>` : "";
    })()}
    ${scored.map((r, i) => row(r, i + 1)).join("")}
    ${renderQNext(scored)}
    ${insufficient.length ? `<h4 class="match-sub">Positions sourcées insuffisantes pour comparer (${insufficient.length})</h4>${insufficient.map(r => row(r, 0)).join("")}` : ""}`;
}

/** Passage à l'étape 2 : les N premiers du match deviennent la sélection, puis revue fiche par fiche. */
function renderQNext(scored) {
  if (!scored || scored.length < 2) return "";
  const ns = [3, 4, 5].filter(n => n <= scored.length);
  return `<div class="q-next-box"><strong>Et maintenant :</strong> départagez vos premiers en passant leurs fiches une par une.
    <div class="q-next-btns">${ns.map(n => `<button type="button" class="btn ${n === 3 ? "btn-primary" : ""}" onclick="goStep2(${n})">⚖️ Départager mes ${n} premiers</button>`).join("")}</div>
    <small>Votre sélection actuelle sera remplacée par ces candidats. Vos réponses servent de point de départ au départage.</small></div>`;
}
let QLAST_SCORED = [];
function goStep2(n) {
  const ids = QLAST_SCORED.slice(0, n).map(r => r.c.id);
  if (!ids.length) return;
  SELECTION.clear(); ids.forEach(id => SELECTION.add(id)); onSelectionChanged();
  if (typeof rvSetScope === "function") { RV.useQ = true; RV.order = null; rvSetScope("selection"); }
  goTab("revue");
}

function setMatchScope(v) { QMATCH_SCOPE = v; renderMatch(); }
function setQuestionAxe(v) { QFILTER_AXE = v; renderQuestionnaire(); }

/* ---------- Matrice questions × candidats sélectionnés ---------- */
const MATRIX_SHADES = ["#eff6ff", "#bfdbfe", "#60a5fa", "#2563eb", "#1e3a8a"];
function shadeFor(idx, n) {
  const t = n > 1 ? (idx - 1) / (n - 1) : 0;
  return MATRIX_SHADES[Math.round(t * (MATRIX_SHADES.length - 1))];
}

function renderPositionMatrix() {
  const box = document.getElementById("q-matrix");
  if (!box) return;
  const cands = sortCandidates(selectedCandidates(), document.getElementById("drawer-sort") ? document.getElementById("drawer-sort").value : "spectre");
  if (!cands.length) { box.innerHTML = emptySelectionHtml(0); return; }
  const qs = QBANK.questions.filter(q => !QFILTER_AXE || q.axe === QFILTER_AXE);
  const head = cands.map(c => `<th class="mx-cand" title="${esc(c.name)} — ${esc(c.parti)}">${esc(getInitials(c.name))}<small>${esc(c.name.split(" ").slice(-1)[0])}</small></th>`).join("");
  const rows = qs.map(q => {
    const cells = cands.map(c => {
      const p = positionOf(c.id, q.id);
      if (!p) return `<td class="mx-cell mx-empty" title="${esc(c.name)} : non renseigné">·</td>`;
      const bg = shadeFor(p.idx, q.options.length);
      const dark = p.idx / q.options.length > 0.5;
      return `<td class="mx-cell" style="background:${bg}; color:${dark ? "#fff" : "#0f172a"}" title="${esc(c.name)} : ${esc(q.options[p.idx - 1])}">
          <a href="${safeUrl(p.url)}" target="_blank" rel="noopener" style="color:inherit">${p.idx}</a></td>`;
    }).join("");
    return `<tr><th class="mx-q" title="${esc(q.options.map((o, i) => `${i + 1} = ${o}`).join("\n"))}"><span>${esc(q.id)}</span> ${esc(q.intitule)}</th>${cells}</tr>`;
  }).join("");
  box.innerHTML = `
    <div class="table-wrap"><table class="q-matrix-table">
      <thead><tr><th>Question (survoler pour l'échelle)</th>${head}</tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <p class="hemi-note">Chiffre = numéro de l'option retenue dans l'échelle de la question (1 = première option). Teinte unique, sans valeur de jugement · « · » = non renseigné · clic = source.</p>`;
}

/* ---------- Questions clivantes ---------- */
function renderClivantes() {
  const box = document.getElementById("q-clivantes");
  if (!box) return;
  const stats = QBANK.questions.map(q => {
    const ps = QBANK.positions.filter(p => p.qid === q.id);
    if (ps.length < 2) return { q, n: ps.length, disp: null };
    const xs = ps.map(p => (p.idx - 1) / (q.options.length - 1));
    const m = xs.reduce((s, x) => s + x, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length);
    const counts = q.options.map((_, i) => ps.filter(p => p.idx === i + 1).length);
    return { q, n: ps.length, disp: sd / 0.5, counts };
  });
  const ranked = stats.filter(s => s.disp !== null).sort((a, b) => b.disp - a.disp);
  if (!ranked.length) {
    box.innerHTML = `<div class="notice-box">Le classement des questions les plus clivantes se calcule à partir des positions sourcées
      (dispersion des réponses des candidats). Il faut au moins 2 positions sourcées par question ; aucune question n'atteint ce seuil pour l'instant.</div>`;
    return;
  }
  box.innerHTML = ranked.slice(0, 12).map(s => `
    <div class="cliv-row">
      <div class="cliv-head"><strong>${esc(s.q.id)}</strong> ${esc(s.q.intitule)} <small>(${s.n} positions)</small>
        <span class="cliv-score" title="Écart-type normalisé des positions (0 = consensus, 1 = partage maximal)">${fmtNum(Math.min(s.disp, 1), 2)}</span></div>
      <div class="cliv-dist">${s.q.options.map((o, i) => `<span class="cliv-seg" style="flex:${Math.max(s.counts[i], 0.0001)}; background:${shadeFor(i + 1, s.q.options.length)}" title="${esc(o)} : ${s.counts[i]}"></span>`).join("")}</div>
    </div>`).join("");
}

/* ---------- Mesures de programme ---------- */
function renderMesures() {
  const tbody = document.getElementById("q-mesures-tbody");
  if (!tbody) return;
  const ids = new Set(selectedCandidates().map(c => c.id));
  const list = QBANK.mesures.filter(m => ids.has(m.candidat_id));
  if (!ids.size) { tbody.innerHTML = emptySelectionHtml(5); return; }
  if (!list.length) { tbody.innerHTML = `<tr><td colspan="5" class="muted">Aucune mesure saisie pour la sélection.</td></tr>`; return; }
  tbody.innerHTML = list.map(m => {
    const c = candById(m.candidat_id) || { name: m.candidat_id };
    const st = String(m.statut_verification || "").toLowerCase();
    const cls = st.startsWith("vérifi") ? "badge-ok" : "badge-warn";
    return `<tr>
      <td>${candChip(c, { short: true })}</td>
      <td>${esc(m.theme)}</td>
      <td><strong>${esc(m.intitule)}</strong><br><small>${esc(m.description)}</small>${m.citation_exacte ? `<br><small class="q-quote">« ${esc(m.citation_exacte)} »</small>` : ""}</td>
      <td>${m.source_url ? `<a href="${safeUrl(m.source_url)}" target="_blank" rel="noopener">${isPreciseUrl(m.source_url) ? "document" : "site (page d'accueil)"}</a>` : "—"}${m.date_source ? `<br><small>${formatDateFr(m.date_source)}</small>` : ""}</td>
      <td><span class="badge ${cls}">${esc(m.statut_verification || "non renseigné")}</span></td>
    </tr>`;
  }).join("");
}

/* ---------- Point d'entrée ---------- */
async function renderQuestionsTab() {
  if (!document.getElementById("choix-trouver")) return;
  await ensureQuestionBank();
  const src = document.getElementById("q-source");
  document.querySelectorAll(".q-mode-btn").forEach(b => b.classList.toggle("on", b.dataset.mode === QMODE));
  const hint = document.getElementById("q-mode-hint");
  if (hint) hint.hidden = QMODE !== "eclaire";
  if (src) src.textContent = `Source : ${QBANK.source} · ${QBANK.questions.length} questions · ${QBANK.positions.length} position(s) sourcée(s) · ${QBANK.mesures.length} mesure(s)`;
  renderQuestionnaire();
  if (typeof renderFichesTab === "function") renderFichesTab(); // compteurs de positions sourcées
  renderMatch();
  renderPositionMatrix();
  renderClivantes();
  renderMesures();
}

function renderQuestionsSelectionDependent() {
  if (!QBANK.questions.length) return;
  if (QMODE === "eclaire") renderQuestionnaire();
  renderPositionMatrix();
  renderMesures();
  if (QMATCH_SCOPE === "selection") renderMatch();
}

loadAnswers();
