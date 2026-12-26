/* =========================================================================
   v2.11 — Parrainages : validés (Conseil constitutionnel) + annoncés
   Les nombres « annoncés » viennent de data/parrainages_declares.json : une
   entrée = une citation exacte et sa source (déclaration du candidat ou de son
   équipe). Ils ne sont pas vérifiés et sont affichés comme tels.
   « Encore disponibles » = élus habilités − promesses annoncées − parrainages
   validés : une estimation fondée sur les seules déclarations publiques.
   ========================================================================= */
let PARR_DECL = null;
async function loadParrDecl() {
  if (PARR_DECL) return PARR_DECL;
  try { PARR_DECL = await (await fetch("data/parrainages_declares.json?t=" + Date.now())).json(); }
  catch (e) { PARR_DECL = { claims: [], total_elus: null }; }
  return PARR_DECL;
}
// v2.12 : la feuille (colonnes promesses_* de l'onglet Parrainages, exportées par
// l'Apps Script) prime ; le fichier JSON sert de repli tant que le script n'est pas redéployé.
const parrClaim = c => {
  const a = c.parrainagesAnnonce;
  if (a && Number(a.nombre) > 0) return { candidat_id: c.id, ...a, nombre: Number(a.nombre) };
  return (PARR_DECL?.claims || []).find(x => x.candidat_id === c.id) || null;
};
/* v2.21 — avant l'ouverture de la collecte (décret de convocation, fin janvier 2027),
   « 0 validés » laissait croire à un échec : on affiche la promesse annoncée, sinon « collecte non ouverte ». */
function parrCollecteOuverte() { return (APP_DATA?.candidates || []).some(c => Number(c.parrainagesValides) > 0); }
function parrCardText(c, long) {
  const v = Number(c.parrainagesValides) || 0;
  if (v > 0 || parrCollecteOuverte()) return `${fmtNum(v, 0)} validés${long ? " (Conseil constitutionnel)" : ""}`;
  const a = typeof PARR_DECL !== "undefined" ? parrClaim(c) : (c.parrainagesAnnonce && Number(c.parrainagesAnnonce.nombre) > 0 ? c.parrainagesAnnonce : null);
  if (a) return `${fmtNum(Number(a.nombre), 0)} annoncés`;
  return long ? "Collecte non ouverte (début février 2027)" : "Collecte non ouverte";
}
function parrCardTip(c) {
  if (parrCollecteOuverte()) return "";
  return tipAttr(esc("La collecte officielle des parrainages s'ouvre après la publication du décret de convocation (au plus tard le 31 janvier 2027) et se termine le 5 mars 2027 à 18 h. Un chiffre « annoncé » est une déclaration du candidat ou de son équipe, non vérifiée."));
}
function parrTotalElus() {
  const cfg = {};
  (APP_DATA?.config || []).forEach(r => { cfg[String(r.Parametre || "").trim()] = r.Valeur; });
  const n = Number(String(cfg.parrainages_total_elus || "").replace(/\s/g, ""));
  if (n > 0) return { nombre: n, citation_exacte: cfg.parrainages_total_elus_citation || "", source_url: cfg.parrainages_total_elus_source_url || "", date_source: cfg.parrainages_total_elus_date || "", note: cfg.parrainages_total_elus_note || "" };
  return PARR_DECL?.total_elus || null;
}

function parrClaimHtml(c) {
  const k = parrClaim(c);
  if (!k) return `<p><strong>Promesses annoncées :</strong> <span style="color:var(--ink-muted);">aucun nombre annoncé publiquement (source trouvée) à ce jour</span></p>`;
  return `<p><strong>Promesses annoncées :</strong> ${fmtNum(k.nombre, 0)} <small>selon ${esc(k.qui)}, ${formatDateFr(k.date_source)} — <a href="${safeUrl(k.source_url)}" target="_blank" rel="noopener">source ↗</a></small></p>`;
}

async function renderParrainages(sel) {
  const box = document.getElementById("parrainages-bars");
  if (!box) return;
  if (!sel.length) { box.innerHTML = emptySelectionHtml(); return; }
  await loadParrDecl();
  const tot = parrTotalElus();
  const all = allCandidates();
  const sumClaims = all.reduce((s, c) => s + (parrClaim(c)?.nombre || 0), 0);
  const sumValid = all.reduce((s, c) => s + (c.parrainagesValides || 0), 0);
  const dispo = tot ? Math.max(0, tot.nombre - sumClaims - sumValid) : null;
  const rows = [...sel].map(c => ({ c, k: parrClaim(c), v: c.parrainagesValides || 0 }))
    .sort((a, b) => Math.max(b.v, b.k?.nombre || 0) - Math.max(a.v, a.k?.nombre || 0));
  const bar = ({ c, k, v }) => {
    const n = k ? k.nombre : 0, pctC = Math.min(100, n / 5), pctV = Math.min(100, v / 5);
    const tip = k ? `<b>${esc(c.name)}</b><br>${fmtNum(n, 0)} promesses annoncées, selon ${esc(k.qui)} (${formatDateFr(k.date_source)}).<br><i>« ${esc(k.citation_exacte)} »</i><br><small>Non vérifié : les parrainages ne sont validés par le Conseil constitutionnel qu'à partir de février 2027.</small>`
      : `<b>${esc(c.name)}</b><br>Aucun nombre de promesses annoncé publiquement (aucune source trouvée à ce jour).`;
    return `<div class="bar-row parr-row"${tipAttr(tip, c.color)}>
      <div class="parr-name">${candChip(c, { short: true })}</div>
      <div class="bar-track parr-track"><div class="bar-fill parr-claim" style="width:${pctC}%; background:${esc(c.color)};"></div>${v ? `<div class="bar-fill parr-valid" style="width:${pctV}%;"></div>` : ""}<span class="parr-500" title="Seuil : 500"></span></div>
      <div class="parr-val">${k ? `<strong>${fmtNum(n, 0)}</strong> <small>annoncées${k.source_url ? ` · <a href="${safeUrl(k.source_url)}" target="_blank" rel="noopener">source</a>` : ""}</small>` : `<small class="muted">non annoncé</small>`}${v ? `<br><small>${fmtNum(v, 0)} validés (CC)</small>` : ""}</div>
    </div>`;
  };
  box.innerHTML = `
    <div class="parr-summary">
      <div${tot ? tipAttr(`<b>Élus habilités à parrainer</b><br><i>« ${esc(tot.citation_exacte)} »</i><br><small>${esc(tot.note || "")}</small>`) : ""}><span>Élus habilités</span><b>≈ ${tot ? fmtNum(tot.nombre, 0) : "—"}</b></div>
      <div${tipAttr("Somme des promesses annoncées publiquement par les candidats (ou leurs équipes) pour lesquels une source a été trouvée. Chaque élu ne peut parrainer qu'un seul candidat.")}><span>Promesses annoncées</span><b>${fmtNum(sumClaims, 0)}</b><small>${all.filter(c => parrClaim(c)).length} candidat(s)</small></div>
      <div${tipAttr("Élus habilités − promesses annoncées − parrainages validés. Estimation fondée sur les seules déclarations publiques : les autres candidats ont aussi des promesses non chiffrées, et beaucoup d'élus ne parrainent personne (en 2022, environ un tiers l'a fait).")}><span>Encore disponibles (estimation)</span><b>≈ ${dispo !== null ? fmtNum(dispo, 0) : "—"}</b></div>
    </div>
    <p class="parr-legend"><span class="parr-key claim"></span> promesses annoncées (déclarations, non vérifiées) · <span class="parr-key valid"></span> validés par le Conseil constitutionnel · trait = seuil de 500</p>
    ${rows.map(bar).join("")}
    <p class="polls-untested">Promesses : chiffres <strong>annoncés par les candidats ou leurs équipes</strong> (survolez pour la citation exacte), non vérifiés. Les parrainages officiels pourront être envoyés au Conseil constitutionnel après la publication du décret de convocation (au plus tard le 31 janvier 2027) et jusqu'au <strong>5 mars 2027 à 18 h</strong> ; 500 signatures d'élus d'au moins 30 départements sont nécessaires.</p>`;
}
document.addEventListener("DOMContentLoaded", () => { loadParrDecl(); });
