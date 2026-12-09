/* =========================================================================
   v2.13 — Patrimoine déclaré
   Chaque montant vient d'une déclaration publique (HATVP, Journal officiel)
   avec citation exacte et source. Ordre de priorité :
     1. la feuille (onglet Candidats, colonnes patrimoine_*), exportée par
        l'Apps Script dans c.patrimoine ;
     2. data/patrimoine_declares.json (repli tant que la feuille est vide).
   Aucun montant n'est estimé : un candidat sans déclaration publique trouvée
   est affiché « non publié ».
   ========================================================================= */
let PAT_DECL = null;
async function loadPatDecl() {
  if (PAT_DECL) return PAT_DECL;
  try { PAT_DECL = await (await fetch("data/patrimoine_declares.json?t=" + Date.now())).json(); }
  catch (e) { PAT_DECL = { items: [] }; }
  return PAT_DECL;
}
function patrimoineOf(c) {
  const p = c && c.patrimoine;
  if (p && Number(p.montant_eur) > 0) return { ...p, montant_eur: Number(p.montant_eur) };
  return (PAT_DECL?.items || []).find(x => x.candidat_id === c.id) || null;
}
function patrimoineText(p) {
  if (!p) return "";
  const v = p.montant_eur;
  const t = v >= 1e6 ? fmtNum(v / 1e6, 2) + " M€" : fmtNum(v / 1e3, 0) + " k€";
  return `${t} (${p.nature || "déclaré"}, ${String(p.date_declaration || "").slice(0, 4)})`;
}
async function renderPatrimoine(sel) {
  const box = document.getElementById("patrimoine-bars");
  if (!box) return;
  if (!sel.length) { box.innerHTML = emptySelectionHtml(); return; }
  await loadPatDecl();
  const rows = sel.map(c => ({ c, p: patrimoineOf(c) }));
  const known = rows.filter(r => r.p).sort((a, b) => b.p.montant_eur - a.p.montant_eur);
  const unknown = rows.filter(r => !r.p);
  const max = Math.max(...known.map(r => r.p.montant_eur), 1);
  box.innerHTML = `
    ${known.map(({ c, p }) => `<div class="pat-row"${tipAttr(`<b>${esc(c.name)}</b> — ${esc(p.nature || "patrimoine déclaré")}<br>${esc(p.contexte || "")}<br><i>« ${esc(p.citation_exacte || "")} »</i><br><small>Montant tel que déclaré, non vérifié par l'observatoire.</small>`, c.color)}>
        <div>${candChip(c, { short: true })}</div>
        <div class="pat-track"><div class="pat-fill" style="width:${Math.max(1.5, p.montant_eur / max * 100)}%; background:${esc(c.color)};"></div></div>
        <div class="pat-val"><strong>${esc(patrimoineText(p).split(" (")[0])}</strong> <small>${esc(String(p.date_declaration || "").slice(0, 4))} · <a href="${safeUrl(p.source_url)}" target="_blank" rel="noopener">source</a></small></div>
      </div>`).join("") || `<div class="empty-selection">Aucune déclaration de patrimoine publique trouvée pour la sélection.</div>`}
    ${unknown.length ? `<p class="polls-untested">Non publié ou non trouvé à ce jour : ${unknown.map(r => candChip(r.c, { short: true })).join(" ")}</p>` : ""}
    <p class="polls-untested">Montants <strong>tels que déclarés</strong> (patrimoine net sauf mention contraire), à des dates différentes : ils ne sont donc pas directement comparables. Les déclarations des candidats à la présidentielle 2027 seront rendues publiques par la HATVP avant le 1er tour ; elles remplaceront ces chiffres. Survolez une barre pour la citation exacte.</p>`;
}
document.addEventListener("DOMContentLoaded", () => { loadPatDecl(); });
