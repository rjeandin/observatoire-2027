/* ============================================================
   v2.16 — Outils transverses
   1. 🔍 Recherche globale (candidats, positions sourcées, questions, programmes, presse)
   2. 🆕 Nouveautés depuis votre dernière visite (positions, sondages, articles)
   3. 🔗 Lien de partage de « Mon choix » (les choix voyagent dans l'adresse, rien n'est envoyé à un serveur)
   ============================================================ */

const NEWS_KEY = "obs2027.derniereVisite.v1";
let NV_FIRST = false;

function normTxt(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
function hiTxt(s, terms) {
  let h = esc(s);
  terms.forEach(t => {
    if (t.length < 2) return;
    const src = normTxt(h); let out = "", i = 0, k;
    while ((k = src.indexOf(t, i)) !== -1) { out += h.slice(i, k) + "<mark>" + h.slice(k, k + t.length) + "</mark>"; i = k + t.length; }
    h = out + h.slice(i);
  });
  return h;
}
function snippet(text, terms, n = 150) {
  const s = String(text || ""), ns = normTxt(s);
  const k = Math.max(0, Math.min(...terms.map(t => { const i = ns.indexOf(t); return i < 0 ? Infinity : i; })));
  const start = isFinite(k) ? Math.max(0, k - 50) : 0;
  return (start ? "…" : "") + s.slice(start, start + n) + (s.length > start + n ? "…" : "");
}

/* ---------- 1. Recherche globale ---------- */
function openSearch() {
  const ov = document.getElementById("search-overlay");
  if (!ov) return;
  ov.hidden = false;
  const inp = document.getElementById("search-input");
  inp.focus(); inp.select();
  if (typeof ensureQuestionBank === "function" && !QBANK.questions.length) ensureQuestionBank().then(runSearch);
  runSearch();
}
function closeSearch() { const ov = document.getElementById("search-overlay"); if (ov) ov.hidden = true; }

function runSearch() {
  const box = document.getElementById("search-results");
  const q = document.getElementById("search-input").value;
  const terms = normTxt(q).split(/\s+/).filter(t => t.length >= 2);
  if (!APP_DATA) { box.innerHTML = `<p class="panel-desc">Données en cours de chargement…</p>`; return; }
  if (!terms.length) {
    box.innerHTML = `<p class="panel-desc">Tapez un nom, un thème ou un mot : « retraite », « nucléaire », « AME », « Lisnard », « référendum »… La recherche porte sur les candidats, leurs positions sourcées (avec la citation), les questions, les programmes et la revue de presse.</p>`;
    return;
  }
  const has = txt => { const n = normTxt(txt); return terms.every(t => n.includes(t)); };
  const groups = [];
  const cands = allCandidates();

  const rc = cands.filter(c => has([c.name, c.parti, c.nuance, c.mandats].join(" "))).slice(0, 8);
  if (rc.length) groups.push({ t: "👤 Candidats", items: rc.map(c => `<button type="button" class="sr-item" onclick="closeSearch(); openFiche('${esc(c.id)}')">${candChip(c)} <small>${hiTxt(c.parti || "", terms)}</small></button>`) });

  const qById = Object.fromEntries(QBANK.questions.map(x => [x.id, x]));
  const rp = QBANK.positions.map(p => ({ p, q: qById[p.qid], c: candById(p.cid) })).filter(x => x.q && x.c && has([x.q.intitule, x.q.axe, x.p.libelle, x.p.citation, x.c.name].join(" "))).slice(0, 25);
  if (rp.length) groups.push({ t: `📍 Positions sourcées (${rp.length}${rp.length === 25 ? "+" : ""})`, items: rp.map(({ p, q, c }) => `<button type="button" class="sr-item" onclick="closeSearch(); openFiche('${esc(c.id)}'); openCandidateModal('${esc(c.id)}','avis')">
      ${candChip(c, { short: true })} <span class="q-id">${esc(q.id)}</span> <strong>${hiTxt(p.libelle || q.options[p.idx - 1] || "", terms)}</strong>
      ${p.citation ? `<small class="sr-cit">« ${hiTxt(snippet(p.citation, terms), terms)} »</small>` : ""}</button>`) });

  const rq = QBANK.questions.filter(x => has([x.intitule, x.axe, (x.options || []).join(" ")].join(" "))).slice(0, 8);
  if (rq.length) groups.push({ t: "❓ Questions", items: rq.map(x => {
    const n = QBANK.positions.filter(p => p.qid === x.id).length;
    return `<button type="button" class="sr-item" onclick="closeSearch(); goTab('trouver')"><span class="q-id">${esc(x.id)}</span> ${hiTxt(x.intitule, terms)} <small>· ${n} candidat(s) positionné(s) · répondre dans Mon choix</small></button>`;
  }) });

  const rg = cands.filter(c => has([c.programme?.titre_programme, c.programme?.points_cles_court, c.programme?.programme_complet].join(" "))).slice(0, 10);
  if (rg.length) groups.push({ t: "📜 Programmes", items: rg.map(c => `<button type="button" class="sr-item" onclick="closeSearch(); openFiche('${esc(c.id)}'); openCandidateModal('${esc(c.id)}','programme')">
      ${candChip(c, { short: true })} <small class="sr-cit">${hiTxt(snippet([c.programme?.points_cles_court, c.programme?.programme_complet].join(" "), terms), terms)}</small></button>`) });

  const rn = cands.flatMap(c => (c.polemiques || []).map(n => ({ n, c }))).filter(x => has([x.n.titre, x.n.description, x.c.name].join(" ")))
    .sort((a, b) => String(b.n.date || "").localeCompare(String(a.n.date || ""))).slice(0, 12);
  if (rn.length) groups.push({ t: "📰 Déclarations & presse", items: rn.map(({ n, c }) => `<a class="sr-item" href="${safeUrl(n.source_url)}" target="_blank" rel="noopener">${candChip(c, { short: true })} <small>${formatDateFr(n.date)}</small> ${hiTxt(n.titre || "", terms)} ↗</a>`) });

  box.innerHTML = groups.length ? groups.map(g => `<div class="sr-group"><h4>${g.t}</h4>${g.items.join("")}</div>`).join("")
    : `<p class="panel-desc">Aucun résultat pour « ${esc(q)} ». Essayez un mot plus court ou sans accent.</p>`;
}

document.addEventListener("keydown", e => {
  const tag = (e.target && e.target.tagName) || "";
  if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tag)) { e.preventDefault(); openSearch(); }
  if (e.key === "Escape") closeSearch();
});

/* ---------- 2. Nouveautés depuis la dernière visite ---------- */
function visitSnapshot() {
  const pos = QBANK.positions.map(p => p.cid + "|" + p.qid);
  const news = allCandidates().flatMap(c => (c.polemiques || []).map(n => c.id + "|" + (n.source_url || n.titre)));
  const polls = allCandidates().flatMap(c => (c.sondagesHistorique || []).map(h => c.id + "|" + h.date_sondage + "|" + h.institut));
  const cands = allCandidates().filter(isDeclared).map(c => c.id);
  return { at: new Date().toISOString(), pos, news, polls, cands };
}
function loadVisit() { try { return JSON.parse(localStorage.getItem(NEWS_KEY) || "null"); } catch (e) { return null; } }
function markVisitSeen() {
  try { localStorage.setItem(NEWS_KEY, JSON.stringify(visitSnapshot())); } catch (e) { /* */ }
  renderNouveautes();
}
function nvAddToSelection() {
  const prev = loadVisit() || {};
  const prevC = new Set(prev.cands || Array.from({ length: 32 }, (_, i) => "cand_" + String(i + 1).padStart(2, "0")));
  allCandidates().filter(c => isDeclared(c) && !prevC.has(c.id)).forEach(c => SELECTION.add(c.id));
  onSelectionChanged();
  renderNouveautes();
}
async function renderNouveautes() {
  const box = document.getElementById("home-nouveautes");
  if (!box || !APP_DATA) return;
  if (typeof ensureQuestionBank === "function" && !QBANK.questions.length) await ensureQuestionBank();
  if (!QBANK.positions.length) return;
  const prev = loadVisit();
  // 1re visite : on mémorise sans rien afficher (et on remet à jour si les données en direct arrivent ensuite)
  if (!prev || NV_FIRST) { NV_FIRST = true; try { localStorage.setItem(NEWS_KEY, JSON.stringify(visitSnapshot())); } catch (e) { /* */ } box.hidden = true; return; }
  const P = new Set(prev.pos || []), N = new Set(prev.news || []), S = new Set(prev.polls || []);
  const qById = Object.fromEntries(QBANK.questions.map(x => [x.id, x]));
  const newPos = QBANK.positions.filter(p => !P.has(p.cid + "|" + p.qid));
  const newNews = allCandidates().flatMap(c => (c.polemiques || []).filter(n => !N.has(c.id + "|" + (n.source_url || n.titre))).map(n => ({ n, c })))
    .sort((a, b) => String(b.n.date || "").localeCompare(String(a.n.date || "")));
  const pollKeys = new Set();
  allCandidates().forEach(c => (c.sondagesHistorique || []).forEach(h => { if (!S.has(c.id + "|" + h.date_sondage + "|" + h.institut) && !/^Moyenne/.test(h.institut || "")) pollKeys.add(h.date_sondage + "|" + h.institut); }));
  // v2.20 — nouveaux candidats suivis. Les instantanés antérieurs à la v2.20 n'ont pas la liste :
  // on prend alors les 32 personnalités suivies jusque-là (cand_01 à cand_32).
  const prevC = new Set(prev.cands || Array.from({ length: 32 }, (_, i) => "cand_" + String(i + 1).padStart(2, "0")));
  const newCands = allCandidates().filter(c => isDeclared(c) && !prevC.has(c.id));
  const total = newPos.length + newNews.length + pollKeys.size + newCands.length;
  if (!total) { box.hidden = true; return; }
  const since = formatDateFr(String(prev.at).slice(0, 10));
  const byCand = {};
  newPos.forEach(p => { (byCand[p.cid] = byCand[p.cid] || []).push(p); });
  box.hidden = false;
  box.innerHTML = `<div class="nv-head"><h2>🆕 Depuis votre dernière visite <small>(${since})</small></h2>
      <button type="button" class="btn-small" onclick="markVisitSeen()">✔ Marquer comme vu</button></div>
    <div class="nv-cards">
      ${newCands.length ? `<details class="nv-card" open><summary><b>${newCands.length}</b> nouveau(x) candidat(s) suivi(s)</summary>
        <div class="nv-row">${newCands.map(c => candChip(c, { short: true })).join(" ")}</div>
        ${newCands.some(c => !isSelected(c.id)) ? `<button type="button" class="btn-small" onclick="nvAddToSelection()">➕ Les ajouter à ma sélection</button>` : ""}
        <p class="rv-hint">Leurs fiches sont encore peu remplies : seules les informations sourcées sont saisies.</p></details>` : ""}
      ${newPos.length ? `<details class="nv-card" open><summary><b>${newPos.length}</b> nouvelle(s) position(s) sourcée(s)</summary>
        ${Object.entries(byCand).map(([cid, ps]) => { const c = candById(cid); return c ? `<div class="nv-row">${candChip(c, { short: true })} ${ps.map(p => `<button type="button" class="link-btn" title="${esc(qById[p.qid]?.intitule || "")}" onclick="openFiche('${esc(cid)}'); openCandidateModal('${esc(cid)}','avis')">${esc(p.qid)} · ${esc(qById[p.qid]?.intitule || "")}</button>`).join(" · ")}</div>` : ""; }).join("")}
        <p class="rv-hint">Si vous avez déjà répondu aux questions, votre classement dans « Mon choix » en tient compte automatiquement.</p></details>` : ""}
      ${pollKeys.size ? `<details class="nv-card"><summary><b>${pollKeys.size}</b> nouveau(x) sondage(s)</summary>
        ${[...pollKeys].sort().reverse().map(k => { const [d, inst] = k.split("|"); return `<div class="nv-row"><small>${formatDateFr(d)}</small> ${esc(inst)}</div>`; }).join("")}
        <button type="button" class="link-btn" onclick="goTab('sondages')">Voir les sondages →</button></details>` : ""}
      ${newNews.length ? `<details class="nv-card"><summary><b>${newNews.length}</b> nouvel(s) article(s) ou déclaration(s)</summary>
        ${newNews.slice(0, 15).map(({ n, c }) => `<div class="nv-row">${candChip(c, { short: true })} <small>${formatDateFr(n.date)}</small> <a href="${safeUrl(n.source_url)}" target="_blank" rel="noopener">${esc(n.titre || "")} ↗</a></div>`).join("")}
        ${newNews.length > 15 ? `<button type="button" class="link-btn" onclick="goTab('actualites')">Voir tout →</button>` : ""}</details>` : ""}
    </div>`;
}

/* ---------- 3. Lien de partage de Mon choix ---------- */
function b64u(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64u(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return decodeURIComponent(escape(atob(s))); }

function shareChoix() {
  const payload = { v: 1, q: typeof QANSWERS !== "undefined" ? QANSWERS : {},
    rv: typeof RV !== "undefined" ? { cand: RV.cand, pos: RV.pos, posFrom: RV.posFrom, ovr: RV.ovr, prog: RV.prog } : {} };
  const nb = Object.keys(payload.q).length + Object.keys(payload.rv.cand || {}).length + Object.keys(payload.rv.pos || {}).length;
  if (!nb) { alert("Vous n'avez encore ni réponse ni avis à partager."); return; }
  const url = location.origin + location.pathname + "#partage=" + b64u(JSON.stringify(payload));
  const done = () => alert("Lien copié ✔\n\nIl contient vos réponses et vos avis (rien n'est envoyé à un serveur : tout est dans le lien). La personne qui l'ouvre pourra les charger dans son propre navigateur.\n\nAttention : quiconque a ce lien voit vos choix.");
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, () => prompt("Copiez ce lien :", url));
  else prompt("Copiez ce lien :", url);
}
function checkSharedLink() {
  const m = location.hash.match(/^#partage=([A-Za-z0-9_-]+)$/);
  if (!m) return;
  let p = null;
  try { p = JSON.parse(unb64u(m[1])); } catch (e) { p = null; }
  history.replaceState(null, "", location.pathname + location.search + "#choisir");
  if (!p || p.v !== 1 || typeof p.q !== "object") { alert("Ce lien de partage est incomplet ou abîmé."); return; }
  const nq = Object.keys(p.q || {}).length, na = Object.keys((p.rv && p.rv.cand) || {}).length + Object.keys((p.rv && p.rv.pos) || {}).length;
  if (!confirm(`Ce lien contient des choix partagés : ${nq} réponse(s) aux questions et ${na} avis.\n\nLes charger dans votre navigateur ? Cela REMPLACE vos propres réponses et avis (pensez à les sauvegarder avant si besoin).`)) return;
  const clean = o => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
  try {
    localStorage.setItem(QSTORE_KEY, JSON.stringify(clean(p.q)));
    const cur = JSON.parse(localStorage.getItem(RV_KEY) || "{}") || {};
    const rv = clean(p.rv);
    Object.assign(cur, { cand: clean(rv.cand), pos: clean(rv.pos), posFrom: clean(rv.posFrom), ovr: clean(rv.ovr), prog: clean(rv.prog), done: true });
    localStorage.setItem(RV_KEY, JSON.stringify(cur));
  } catch (e) { alert("Impossible d'enregistrer ces choix (navigation privée ?)."); return; }
  location.reload();
}
checkSharedLink();

/* ---------- Branchement après chargement des données ---------- */
const _onDataReadyOutils = onDataReady;
onDataReady = function () {
  _onDataReadyOutils(); renderNouveautes();
  if (typeof loadAlliancesFallback === "function") loadAlliancesFallback().then(() => { renderAlliancesTimeline(); if (typeof renderFichesTab === "function") renderFichesTab(); });
};
