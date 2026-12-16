/* ============================================================
   v2.17 — Alliances, ralliements et retraits
   Source : onglet « Alliances » de la feuille (exporté par l'Apps Script),
   repli : data/alliances.json. Chaque ligne a une citation exacte et sa source.
   Affiché des deux côtés : fiche du candidat qui se retire / rallie ET fiche du bénéficiaire.
   ============================================================ */
let ALLIANCES_FALLBACK = null;
async function loadAlliancesFallback() {
  if (ALLIANCES_FALLBACK) return ALLIANCES_FALLBACK;
  try { ALLIANCES_FALLBACK = (await (await fetch("data/alliances.json?t=" + Date.now())).json()).items || []; }
  catch (e) { ALLIANCES_FALLBACK = []; }
  return ALLIANCES_FALLBACK;
}
function allAlliances() {
  const live = APP_DATA && Array.isArray(APP_DATA.alliances) ? APP_DATA.alliances.filter(a => a.alliance_id && a.candidat_id) : [];
  const list = live.length ? live : (ALLIANCES_FALLBACK || []);
  return [...list].sort((a, b) => String(b.date_validation || b.date_annonce || "").localeCompare(String(a.date_validation || a.date_annonce || "")));
}
function alliancesOf(cid) { return allAlliances().filter(a => a.candidat_id === cid || a.partenaire_id === cid); }
const ALLY_ICON = { "Retrait au profit de": "↪", "Ralliement": "🤝", "Accord de coalition": "🤝", "Soutien": "👍", "Retrait sans soutien": "⏹", "Rupture": "💔" };

/** Phrase vue depuis la fiche de `cid` (les deux côtés). */
function allianceSentence(a, cid) {
  const c = candById(a.candidat_id), p = a.partenaire_id ? candById(a.partenaire_id) : null;
  const cn = c ? candChip(c, { short: true }) : esc(a.candidat_id), pn = p ? candChip(p, { short: true }) : "";
  const t = String(a.type || "");
  if (t === "Retrait sans soutien") return `${cn} retire sa candidature sans soutenir un autre candidat`;
  if (!p) return `${cn} : ${esc(t)}`;
  if (cid === a.partenaire_id) {
    if (t === "Retrait au profit de") return `${pn} est soutenu par ${cn}, qui retire sa candidature à son profit`;
    if (t === "Ralliement" || t === "Soutien") return `${pn} est soutenu par ${cn}`;
    return `${esc(t)} avec ${cn}`;
  }
  if (t === "Retrait au profit de") return `${cn} retire sa candidature au profit de ${pn}`;
  if (t === "Ralliement" || t === "Soutien") return `${cn} soutient ${pn}`;
  return `${cn} : ${esc(t.toLowerCase())} avec ${pn}`;
}
function allianceStatusBadge(a) {
  const s = String(a.statut || "");
  const cls = /Valid|Effectif/.test(s) ? "badge-ok" : /Rompu/.test(s) ? "badge-warn" : "badge-info";
  return `<span class="badge ${cls}">${esc(s || "Annoncé")}</span>`;
}
function allianceItemHtml(a, cid) {
  const dates = [a.date_annonce ? `annoncé le ${formatDateFr(a.date_annonce)}` : "", a.date_validation ? `validé le ${formatDateFr(a.date_validation)}` : ""].filter(Boolean).join(" · ");
  return `<div class="ally-item">
    <div class="ally-head"><span class="ally-ico" aria-hidden="true">${ALLY_ICON[a.type] || "🤝"}</span> ${allianceSentence(a, cid)} ${allianceStatusBadge(a)}</div>
    <div class="ally-meta">${esc(a.partis || "")}${dates ? " · " + dates : ""}</div>
    ${a.description ? `<div class="ally-desc">${esc(a.description)}</div>` : ""}
    <blockquote class="ally-cit">« ${esc(a.citation_exacte)} » <a href="${safeUrl(a.source_url)}" target="_blank" rel="noopener">source ↗</a>${a.date_source ? ` <small>(${formatDateFr(a.date_source)})</small>` : ""}</blockquote>
    ${a.citation_2 ? `<blockquote class="ally-cit">« ${esc(a.citation_2)} » ${a.source_url_2 ? `<a href="${safeUrl(a.source_url_2)}" target="_blank" rel="noopener">source ↗</a>` : ""}</blockquote>` : ""}
  </div>`;
}
/* v2.18 : signaux de presse détectés automatiquement (onglet Alertes_Statut), en attente de vérification */
function allAlertes() { return APP_DATA && Array.isArray(APP_DATA.alertesStatut) ? APP_DATA.alertesStatut.filter(a => a.candidat_id && a.source_url) : []; }
function alertesOf(cid) { return allAlertes().filter(a => a.candidat_id === cid).sort((a, b) => String(b.date_article || "").localeCompare(String(a.date_article || ""))); }
function alerteItemHtml(a) {
  const c = candById(a.candidat_id);
  return `<div class="alert-item">${c ? candChip(c, { short: true }) : ""} <strong>${esc(a.signal || "Signal")}</strong> · <span class="badge badge-warn">à vérifier</span>
    <div class="ally-cit">La presse titre : « ${esc(a.titre_article)} » ${a.date_article ? `<small>(${formatDateFr(a.date_article)})</small>` : ""} <a href="${safeUrl(a.source_url)}" target="_blank" rel="noopener">source ↗</a></div></div>`;
}
function alerteBoxHtml(list, title) {
  if (!list.length) return "";
  return `<div class="alert-box"><h4>${title || "⚠️ Changement de candidature signalé par la presse — en cours de vérification"}</h4>
    <p class="rv-hint">Détecté automatiquement dans la revue de presse. Tant que l’information n’est pas confirmée par l’équipe, le statut du candidat reste celui de la base.</p>
    ${list.slice(0, 4).map(alerteItemHtml).join("")}</div>`;
}
/** Bloc en haut de la fiche candidat. */
function allianceBlockHtml(c) {
  const list = alliancesOf(c.id);
  const al = alerteBoxHtml(alertesOf(c.id));
  if (!list.length) return al;
  return al + `<div class="ally-box"><h4>🤝 Alliances, ralliements et retraits</h4>${list.map(a => allianceItemHtml(a, c.id)).join("")}</div>`;
}
/** Ligne courte (mini-fiche au survol, cartes). */
function allianceShort(c) {
  const list = alliancesOf(c.id);
  const al = alertesOf(c.id).length ? "⚠️ retrait ou ralliement signalé (à vérifier)" : "";
  if (!list.length) return al;
  return (al ? al + " · " : "") + list.map(a => {
    const p = a.partenaire_id ? candById(a.partenaire_id) : null, o = candById(a.candidat_id);
    if (a.candidat_id === c.id) return a.type === "Retrait sans soutien" ? "⏹ retrait sans consigne" : `${ALLY_ICON[a.type] || "🤝"} ${a.type === "Retrait au profit de" ? "retrait au profit de" : "soutient"} ${p ? esc(shortName(p)) : ""}`;
    return `🤝 soutenu par ${o ? esc(shortName(o)) : ""}`;
  }).join(" · ");
}
/** Chronologie sur l'accueil. */
function renderAlliancesTimeline() {
  const box = document.getElementById("home-alliances");
  if (!box) return;
  const list = allAlliances();
  const alertes = allAlertes();
  if (!list.length && !alertes.length) { box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = alerteBoxHtml(alertes, `⚠️ ${alertes.length} changement(s) de candidature signalé(s) par la presse — en cours de vérification`) + `<details open><summary><h2 style="display:inline">🤝 Alliances, ralliements et retraits</h2> <small>(${list.length})</small></summary>
    <p class="panel-desc">Chaque accord est affiché sur la fiche des deux candidats concernés, avec la citation exacte et sa source. Onglet <code>Alliances</code> de la base.</p>
    <ol class="ally-timeline">${list.map(a => `<li><span class="ally-date">${formatDateFr(a.date_validation || a.date_annonce)}</span>${allianceItemHtml(a)}</li>`).join("")}</ol></details>`;
}
