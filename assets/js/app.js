/* ==========================================================================
   Observatoire Présidentielle 2027 — Rendu des onglets
   Version : v1.5 (2026-12-08)

   Historique :
   - v1.6 : neutralité — suppression des notes internes (score éco, verdict,
            risque de censure, étiquette « Polémique » automatique, projection de
            2nd tour), ordre tiré au sort par défaut, « non renseigné » au lieu de 0,
            charte et complétude des sources, signalement d'erreur.
   - v1.5 : code sorti de index.html (fichiers séparés), données chargées depuis
            data/Export_Public.json puis la Web App ; barre de sélection globale
            appliquée à tous les onglets ; hémicycle 5 arcs ; menu défilable ;
            échappement HTML des données externes ; dates en heure de Paris.
   - v1.4 : version monolithique (données intégrées dans la page).
   ========================================================================== */

/* ---------- En-tête & indicateurs ---------- */
function initHeaderAndKPIs() {
  const t1Str = String(getConfigVal("date_tour_1") || "2027-04-18").slice(0, 10);
  const t1 = new Date(t1Str + "T08:00:00");
  const diffDays = Math.max(0, Math.ceil((t1 - new Date()) / 86400e3));
  document.getElementById("countdown-label").textContent = `1er tour (${formatDateFr(t1Str)}) :`;
  document.getElementById("countdown-days").textContent = `J-${diffDays}`;
  document.getElementById("last-sync-label").textContent = formatDateFr(APP_DATA.meta?.generated_at || getConfigVal("derniere_maj"));

  const silence = isElectoralSilenceActive();
  document.getElementById("silence-banner").classList.toggle("visible", silence);

  const cands = allCandidates();
  const declared = cands.filter(isDeclared);
  const retired = cands.filter(c => !isDeclared(c));
  const totalNews = cands.reduce((acc, c) => acc + c.polemiques.length, 0);
  const totalMarqueurs = cands.reduce((acc, c) => acc + c.axes.length, 0);

  document.getElementById("header-subtitle").textContent =
    `${cands.length} personnalités suivies · données issues de la base BDD_Candidats_2027`;
  document.getElementById("badge-cand").textContent = cands.length;
  document.getElementById("badge-news").textContent = totalNews;
  document.getElementById("retired-label").textContent =
    retired.length ? `Inclure candidatures retirées (${retired.map(c => c.name).join(", ")})` : "Inclure candidatures retirées";

  const leader = [...declared].sort((a, b) => (b.poll || 0) - (a.poll || 0))[0];
  const allMarq = cands.flatMap(c => c.axes);
  const precise = allMarq.filter(a => isPreciseUrl(a.source_url)).length;
  const pctPrecise = allMarq.length ? Math.round((precise / allMarq.length) * 100) : 0;

  document.getElementById("kpi-grid").innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Personnalités suivies</div>
      <div class="kpi-value">${declared.length} <span style="font-size:0.95rem; font-weight:600; color:var(--ink-muted);">déclarés</span></div>
      <div class="kpi-sub">+ ${retired.length} retiré(s)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">En tête (Sondages T1)</div>
      <div class="kpi-value">${silence ? "Masqué" : (leader ? fmtNum(leader.poll) + " %" : "—")}</div>
      <div class="kpi-sub">${silence ? "Silence électoral actif" : (leader ? esc(leader.name) + " · " + esc(shortInstitut(leader.pollInstitut)) : "")}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Sources précises</div>
      <div class="kpi-value">${pctPrecise} %</div>
      <div class="kpi-sub">${precise} marqueurs sur ${allMarq.length} renvoient à un document précis (et non à une page d'accueil)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Corpus documentaire</div>
      <div class="kpi-value">${totalMarqueurs} <span style="font-size:0.9rem; font-weight:600; color:var(--ink-muted);">marqueurs</span></div>
      <div class="kpi-sub">${totalNews} déclarations & articles indexés</div>
    </div>`;
}

function emptySelectionHtml(colspan) {
  const msg = `Aucun candidat dans la sélection. Utilisez la barre de sélection ci-dessus (Top 8 / Tous).`;
  return colspan ? `<tr><td colspan="${colspan}"><div class="empty-selection">${msg}</div></td></tr>` : `<div class="empty-selection">${msg}</div>`;
}

/* ---------- Onglet 1 : Candidats ---------- */
function renderCandidates() {
  const q = (document.getElementById("search-cand").value || "").toLowerCase().trim();
  const sortBy = document.getElementById("sort-cand").value;
  const showRetired = document.getElementById("show-retired").checked;

  let list = selectedCandidates().filter(c => {
    if (!showRetired && !isDeclared(c)) return false;
    if (!q) return true;
    const hay = [c.name, c.parti, c.metier, c.mandats, c.formation,
      c.programme?.titre_programme, c.programme?.points_cles_court, c.programme?.programme_complet].join(" ").toLowerCase();
    return hay.includes(q);
  });

  list.sort((a, b) => {
    if (sortBy === "poll") return (b.poll || 0) - (a.poll || 0);
    if (sortBy === "draw") return drawRank(a.id) - drawRank(b.id);
    if (sortBy === "parrainages") return (b.parrainagesValides || 0) - (a.parrainagesValides || 0);
    if (sortBy === "parole") return (b.tempsParole || 0) - (a.tempsParole || 0);
    if (sortBy === "spectre") return (a.spectre || 0) - (b.spectre || 0);
    return a.name.localeCompare(b.name, "fr");
  });

  document.getElementById("comp-count").textContent = SELECTION.size;

  const grid = document.getElementById("candidates-grid");
  if (!SELECTION.size) { grid.innerHTML = `<div style="grid-column:1/-1;">${emptySelectionHtml()}</div>`; return; }
  if (!list.length) {
    grid.innerHTML = `<div class="panel-box" style="grid-column:1/-1; text-align:center;">Aucun candidat de la sélection ne correspond à votre recherche.</div>`;
    return;
  }

  grid.innerHTML = list.map(c => {
    const isRet = !isDeclared(c);
    const jInfo = c.juridique[0] || {};
    const inelig = jInfo.ineligibilite && jInfo.ineligibilite !== "Non";
    const points = esc(c.programme?.points_cles_court || "").replace(/•/g, "<br>•").replace(/^<br>/, "");
    return `
      <div class="cand-card ${isRet ? "retired" : ""}">
        <div class="cand-stripe" style="background:${esc(c.color)};"></div>
        <div class="cand-head">
          ${avatarHtml(c, 56)}
          <div class="cand-title">
            <h3>
              ${esc(c.name)}
              <span class="badge ${isRet ? "badge-neutral" : "badge-ok"}">${esc(c.statut)}</span>
              ${inelig ? `<span class="badge badge-warn">⚖️ ${esc(jInfo.ineligibilite)}</span>` : ""}
            </h3>
            <div class="cand-parti">${esc(c.parti)}${c.age ? " · " + esc(c.age) + " ans" : ""}</div>
          </div>
        </div>
        <div style="font-size:0.8rem; color:var(--ink-soft);">
          <strong>Mandats / Fonction :</strong> ${esc(c.mandats || c.metier)}
        </div>
        <div class="metrics-row">
          <div class="metric-box"><span>Sondage T1</span><b>${pollText(c)}</b></div>
          <div class="metric-box"><span>Temps de parole</span><b>${paroleText(c)}</b></div>
          <div class="metric-box"><span>Parrainages</span><b>${fmtNum(c.parrainagesValides, 0)} validés</b></div>
        </div>
        <div class="prog-snippet">
          <div style="font-weight:700; color:var(--navy); margin-bottom:3px;">${esc(c.programme?.titre_programme || "Programme 2027")}</div>
          <div>${points}</div>
        </div>
        <div class="card-actions">
          <button class="btn btn-primary" onclick="openCandidateModal('${esc(c.id)}')">Fiche complète</button>
          <button class="btn btn-comp selected" onclick="toggleCandidateSelection('${esc(c.id)}')" title="Retirer de la sélection globale">✕ Retirer</button>
        </div>
      </div>`;
  }).join("");
}

/* ---------- Fiche candidat (modale) ---------- */
function openCandidateModal(id, activeSub = "programme") {
  hideHoverCard();
  const c = candById(id);
  if (!c) return;
  const ext = (APP_DATA.axesEtendus || []).find(x => x.candidat_id === id) || {};

  document.getElementById("modal-avatar").innerHTML = avatarHtml(c, 50);
  document.getElementById("modal-title").textContent = c.age ? `${c.name} (${c.age} ans)` : c.name;
  document.getElementById("modal-subtitle").textContent = `${c.parti} · Statut : ${c.statut} · Temps de parole Arcom : ${c.tempsParole ? c.tempsParole + " min" : "—"}`;

  const subTabs = [
    { id: "programme", label: "📜 Programme" },
    { id: "axes", label: "🧭 Axes & marqueurs" },
    { id: "budget", label: "💶 Audit budgétaire" },
    { id: "juridique", label: "⚖️ Stress-test & judiciaire" },
    { id: "equipe", label: "🤝 Équipe & HATVP" },
    { id: "actus", label: `📰 Actus & déclarations (${c.polemiques.length})` }
  ];

  let html = "";
  if (activeSub === "programme") {
    const fullText = esc(c.programme?.programme_complet || "").replace(/(\d+\.\s+[^:]+:)/g, "<br><strong style='color:var(--navy);'>$1</strong>").replace(/^<br>/, "");
    html = `
      ${typeof profileHtml === "function" ? `<div class="panel-box" style="box-shadow:none;">${profileHtml(c)}</div>` : ""}
      <div class="panel-box" style="box-shadow:none; background:var(--surface-alt);">
        <h3 style="margin-top:0; color:var(--navy);">${esc(c.programme?.titre_programme || "")}</h3>
        <p style="font-size:0.82rem; color:var(--ink-muted);">Mise à jour : ${formatDateFr(c.programme?.date_maj)} · <a href="${safeUrl(c.programme?.source_url)}" target="_blank" rel="noopener">Source ↗</a></p>
        <div style="margin-bottom:12px; padding:10px; background:#fff; border-radius:8px; border:1px solid var(--line);">
          <strong>Synthèse des mesures phares :</strong><br>${esc(c.programme?.points_cles_court || "").replace(/•/g, "<br>•").replace(/^<br>/, "")}
        </div>
        <div style="line-height:1.65;">${fullText || "Programme non renseigné dans la BDD."}</div>
      </div>
      <div class="grid-2">
        <div class="panel-box" style="box-shadow:none;">
          <h4 style="margin-top:0;">Biographie & parcours</h4>
          <p><strong>Formation :</strong> ${dash(c.formation)}</p>
          <p><strong>Profession d'origine :</strong> ${dash(c.metier)}</p>
          <p><strong>Mandats clés :</strong> ${dash(c.mandats)}</p>
          <p><strong>Assiduité parlementaire :</strong> ${c.assiduite ? fmtNum(c.assiduite) + " %" : "Non renseignée"}</p>
          <p><a href="${safeUrl(c.hatvpUrl)}" target="_blank" rel="noopener">Portail HATVP ↗</a></p>
        </div>
        <div class="panel-box" style="box-shadow:none;">
          <h4 style="margin-top:0;">Sondages & parrainages</h4>
          <p><strong>Intentions de vote T1 :</strong> ${pollText(c, true)}</p>
          <p><strong>Institut / date :</strong> ${dash(c.pollInstitut)} (${formatDateFr(c.pollDate)})</p>
          <p><strong>Parrainages validés CC :</strong> ${fmtNum(c.parrainagesValides, 0)} / 500 (${dash(c.parrainagesStatut)})</p>
          <p><strong>Parrainages validés (Conseil constitutionnel) :</strong> ${fmtNum(c.parrainagesValides, 0)}</p>
        </div>
      </div>`;
  } else if (activeSub === "axes") {
    html = `
      <h4>Positionnement sur les 9 axes étendus (-2 à +2)</h4>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px,1fr)); gap:8px; margin-bottom:16px;">
        ${AXES_9_KEYS.map(k => `<div style="padding:8px 10px; background:var(--surface-alt); border:1px solid var(--line); border-radius:8px; display:flex; justify-content:space-between;">
          <span>${k.replace("_", " & ")}</span><strong>${ext[k] !== undefined && ext[k] !== "" ? signed(ext[k]) : "—"}</strong></div>`).join("")}
      </div>
      <h4>Marqueurs détaillés (onglet <code>Axes_Marqueurs</code>)</h4>
      <div class="table-wrap"><table>
        <thead><tr><th>Axe</th><th>Marqueur</th><th>Scores (A1 / A2)</th><th>Preuve</th><th>Justification</th></tr></thead>
        <tbody>${c.axes.map(a => `<tr>
          <td><strong>${esc(a.axe)}</strong></td>
          <td>#${esc(a.marqueur_num)} ${esc(a.marqueur_nom)}</td>
          <td>${esc(a.score_analyste_1)} / ${esc(a.score_analyste_2)}</td>
          <td><span class="badge badge-info">${esc(a.niveau_preuve)}</span></td>
          <td>${esc(a.justification_courte)} <a href="${safeUrl(a.source_url)}" target="_blank" rel="noopener">[source ↗]</a></td>
        </tr>`).join("")}</tbody>
      </table></div>`;
  } else if (activeSub === "budget") {
    html = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Solde net annuel</div><div class="kpi-value">${signed(c.solde)} Md€</div><div class="kpi-sub">Dépenses : ${fmtNum(c.depenses)} Md€ · Recettes : ${fmtNum(c.recettes)} Md€</div></div>
        <div class="kpi-card"><div class="kpi-label">Économies documentées</div><div class="kpi-value">${fmtNum(c.economies)} Md€</div><div class="kpi-sub">Par an</div></div>
        <div class="kpi-card"><div class="kpi-label">Dette / PIB 2032</div><div class="kpi-value">${fmtNum(c.dette2032)} %</div><div class="kpi-sub">Hyp. croiss. ${fmtNum(c.croissanceHyp)} % · infl. ${fmtNum(c.inflationHyp)} %</div></div>
      </div>
      <p style="font-size:0.8rem; color:var(--ink-muted);">Montants de l'onglet <code>Audit_Budgetaire</code>. Source du chiffrage (candidat ou organisme tiers) : non renseignée dans la base à ce stade.</p>`;
  } else if (activeSub === "juridique") {
    html = `
      <h4>Propositions phares & stress-test constitutionnel</h4>
      ${c.stressTestJuridique.map(st => `
        <div class="panel-box" style="box-shadow:none; background:var(--surface-alt);">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
            <strong>${esc(st.titre_mesure)} (${esc(st.theme)})</strong>
            <span class="badge badge-neutral">Véhicule juridique : ${dash(st.statut_juridique)}</span>
          </div>
          <p style="margin:6px 0;"><strong>Statut juridique :</strong> ${esc(st.statut_juridique)} — ${esc(st.base_legale_ou_constit)}</p>
          <p style="margin:0; font-size:0.84rem; color:var(--ink-soft);"><strong>Analyse :</strong> ${esc(st.analyse_juridique)} · <a href="${safeUrl(st.source_url)}" target="_blank" rel="noopener">Source ↗</a></p>
        </div>`).join("") || "<p>Aucune entrée.</p>"}
      <h4>Situation judiciaire & comptes de campagne CNCCFP</h4>
      ${c.juridique.map(j => `
        <div class="panel-box" style="box-shadow:none;">
          <p><strong>Type :</strong> ${esc(j.type_info)} · <strong>Statut exact :</strong> ${esc(j.statut_exact)} (${formatDateFr(j.date_fait)})</p>
          <p><strong>Résumé factuel :</strong> ${esc(j.resume_factuel)}</p>
          <p><strong>Inéligibilité :</strong> <span class="badge ${j.ineligibilite === "Non" ? "badge-ok" : "badge-warn"}">${dash(j.ineligibilite)}</span> · <strong>Plafond CNCCFP :</strong> ${dash(j.cnccfp_plafond_ok)} · <a href="${safeUrl(j.source_url)}" target="_blank" rel="noopener">Référence ↗</a></p>
        </div>`).join("") || "<p>Aucune entrée.</p>"}`;
  } else if (activeSub === "equipe") {
    html = `<div class="table-wrap"><table>
      <thead><tr><th>Rôle</th><th>Personnalité</th><th>Fonction d'origine</th><th>Transparence HATVP</th></tr></thead>
      <tbody>${c.equipeCampagne.map(e => `<tr>
        <td><strong>${esc(e.role)}</strong></td><td>${esc(e.nom_personne)}</td><td>${esc(e.fonction_origine)}</td>
        <td><span class="badge badge-info">${esc(e.lien_interet_hatvp)}</span></td></tr>`).join("")}</tbody>
    </table></div>`;
  } else if (activeSub === "actus") {
    html = [...c.polemiques].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)).map(newsItemHtml).join("") || "<p>Aucune entrée.</p>";
  }

  document.getElementById("modal-body").innerHTML = `
    <div class="sub-tabs">
      ${subTabs.map(t => `<button class="sub-tab ${t.id === activeSub ? "active" : ""}" onclick="openCandidateModal('${esc(c.id)}', '${t.id}')">${t.label}</button>`).join("")}
    </div>
    ${html}
    <p style="margin-top:16px; font-size:0.8rem; color:var(--ink-muted); border-top:1px solid var(--line); padding-top:10px;">
      Une information est inexacte ou mal sourcée ? <a href="#" onclick="openReport('${esc(c.id)}'); return false;">Signaler une erreur sur cette fiche</a>
    </p>`;
  document.getElementById("cand-modal").classList.add("open");
}

function closeModal() {
  document.getElementById("cand-modal").classList.remove("open");
}

/* ---------- Comparateur (utilise la sélection globale) ---------- */
function openComparatorModal() {
  let cands = sortCandidates(selectedCandidates(), "draw");
  if (!cands.length) {
    alert("Sélectionnez au moins un candidat dans la barre de sélection.");
    return;
  }
  let note = "";
  if (cands.length > MAX_COMPARE) {
    cands = cands.slice(0, MAX_COMPARE);
    note = `<p style="font-size:0.82rem; color:var(--ink-muted);">Affichage limité à ${MAX_COMPARE} candidats (tirés au sort dans la sélection). Réduisez la sélection pour choisir lesquels comparer.</p>`;
  }
  const rows = [
    { label: "Parti / mouvement", fn: c => esc(c.parti) },
    { label: "Statut & âge", fn: c => `${esc(c.statut)}${c.age ? " (" + esc(c.age) + " ans)" : ""}` },
    { label: "Sondage 1er tour", fn: c => pollText(c, true) },
    { label: "Parrainages", fn: c => `${fmtNum(c.parrainagesValides, 0)} validés (Conseil constitutionnel)` },
    { label: "Temps de parole Arcom", fn: c => c.tempsParole ? `${fmtNum(c.tempsParole, 0)} min` : "—" },
    { label: "Dépenses / recettes / économies", fn: c => `${fmtNum(c.depenses)} / ${fmtNum(c.recettes)} / ${fmtNum(c.economies)} Md€` },
    { label: "Solde annuel & dette 2032", fn: c => `${signed(c.solde)} Md€ · <strong>${fmtNum(c.dette2032)} % PIB</strong>` },
    { label: "Programme", fn: c => `<strong>${esc(c.programme?.titre_programme || "—")}</strong><br><span style="font-size:0.8rem;">${esc(c.programme?.points_cles_court || "")}</span>` },
    { label: "Mesure phare & véhicule juridique", fn: c => {
      const st = c.stressTestJuridique[0] || {};
      return `${dash(st.titre_mesure)}<br><span class="badge badge-neutral">${dash(st.statut_juridique)}</span>`;
    } },
    { label: "Situation judiciaire / CNCCFP", fn: c => {
      const j = c.juridique[0] || {};
      return `${dash(j.statut_exact)} (Inéligibilité : ${dash(j.ineligibilite)})`;
    } }
  ];
  document.getElementById("comp-modal-body").innerHTML = `${note}
    <div class="table-wrap"><table>
      <thead><tr><th style="width:180px;">Critère</th>${cands.map(c => `<th style="border-top:4px solid ${esc(c.color)};">${esc(c.name)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r => `<tr><td><strong>${r.label}</strong></td>${cands.map(c => `<td>${r.fn(c)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
  document.getElementById("comp-modal").classList.add("open");
}

function closeCompModal() {
  document.getElementById("comp-modal").classList.remove("open");
}

/* ---------- Onglet 2 : Sondages & parrainages ---------- */
function renderPollsAndParrainages() {
  const silence = isElectoralSilenceActive();
  const sel = selectedCandidates();
  const tested = [...sel].filter(c => c.poll !== null && c.poll !== undefined).sort((a, b) => b.poll - a.poll);
  const untested = sel.filter(c => c.poll === null || c.poll === undefined);
  const cands = tested;
  const maxPoll = Math.max(...cands.map(c => c.poll || 0), 35);

  document.getElementById("polls-bars").innerHTML = !sel.length ? emptySelectionHtml() : silence
    ? `<div class="panel-box" style="background:var(--amber-soft);">Publication des sondages suspendue pendant le silence électoral.</div>`
    : cands.map(c => `
      <div class="bar-row">
        <div style="font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${esc(c.name)} (${esc(c.parti)}) — ${esc(c.pollInstitut)}">
          ${esc(c.name)} ${!isDeclared(c) ? "<span style='color:var(--ink-muted); font-size:0.72rem;'>(Retiré)</span>" : ""}
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${((c.poll || 0) / maxPoll) * 100}%; background:${esc(c.color)};"></div></div>
        <div style="text-align:right; font-variant-numeric:tabular-nums;">
          <strong>${fmtNum(c.poll)} %</strong> <span style="font-size:0.72rem; color:var(--ink-muted);">${c.pollMarge !== null ? "±" + fmtNum(c.pollMarge) : ""}</span>
        </div>
      </div>`).join("") + (untested.length ? `<p class="polls-untested">Non testés par les instituts dans les sondages retenus : ${untested.map(c => esc(c.name)).join(", ")}.</p>` : "")
      + (tested[0] ? `<p class="polls-untested">Source : ${esc(tested[0].pollInstitut)} — <a href="${safeUrl((tested[0].sondagesHistorique[0] || {}).notice_commission_url || "")}" target="_blank" rel="noopener">liste des sondages ↗</a></p>` : "");
  renderPollDetail(sel, silence);

  // v2.3 : seuls les parrainages validés et publiés par le Conseil constitutionnel sont affichés
  // (les chiffres « revendiqués » par les équipes n'ont pas de source vérifiable).
  const byParr = [...sel].sort((a, b) => (b.parrainagesValides || 0) - (a.parrainagesValides || 0));
  const anyOfficial = allCandidates().some(c => (c.parrainagesValides || 0) > 0);
  if (sel.length && !anyOfficial) {
    document.getElementById("parrainages-bars").innerHTML = `<div class="parr-info">
      <p><strong>Aucun parrainage n'est encore publié.</strong> Les élus pourront envoyer leur présentation au Conseil constitutionnel après la publication du décret de convocation des électeurs (au plus tard le 7 février 2027).</p>
      <ul>
        <li>Seuil : <strong>500 signatures</strong> d'élus, issus d'au moins 30 départements ou collectivités d'outre-mer, sans plus d'un dixième dans un même département.</li>
        <li>Date limite de réception : <strong>vendredi 12 mars 2027 à 18 h</strong>.</li>
        <li>Liste officielle des candidats : au plus tard le <strong>26 mars 2027</strong>.</li>
      </ul>
      <p class="polls-untested">Les nombres de parrainages « revendiqués » par les équipes de campagne ne sont pas affichés : ils ne sont pas vérifiables. Les chiffres officiels apparaîtront ici dès leur publication par le Conseil constitutionnel. <a href="https://blog.landot-avocats.net/2026/11/30/parrainages-2027-la-chasse-aux-500-signatures-est-ouverte-ou-presque-2/" target="_blank" rel="noopener">calendrier des parrainages ↗</a></p>
    </div>`;
    return;
  }
  document.getElementById("parrainages-bars").innerHTML = !sel.length ? emptySelectionHtml() : byParr.map(c => {
    const pct = Math.min(100, ((c.parrainagesValides || 0) / 500) * 100);
    return `
      <div class="bar-row">
        <div style="font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(c.name)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:${pct >= 100 ? "#15803d" : "#0284c7"};"></div></div>
        <div style="text-align:right; font-variant-numeric:tabular-nums;">
          <strong>${fmtNum(c.parrainagesValides, 0)}</strong> <span style="font-size:0.72rem; color:var(--ink-muted);">/ 500 validés (CC)</span>
        </div>
      </div>`;
  }).join("");
}

function renderTour2Sim() {
  const cands = allCandidates();
  const cA = candById(document.getElementById("t2-cand-a").value) || cands[0];
  const cB = candById(document.getElementById("t2-cand-b").value) || cands[1];
  const out = document.getElementById("t2-result");
  if (!cA || !cB) return;
  if (cA.id === cB.id) { out.innerHTML = `<p style="color:var(--ink-muted);">Choisissez deux candidats différents.</p>`; return; }
  if (isElectoralSilenceActive()) { out.innerHTML = `<div class="panel-box" style="background:var(--amber-soft);">Masqué pendant le silence électoral.</div>`; return; }

  // v1.6 : uniquement des sondages publiés (onglet Sondages_Tour2) — plus de projection calculée
  const polls = (APP_DATA.sondagesTour2 || []).filter(s =>
    (s.candidat_a_id === cA.id && s.candidat_b_id === cB.id) || (s.candidat_a_id === cB.id && s.candidat_b_id === cA.id))
    .sort((a, b) => new Date(b.date_sondage || 0) - new Date(a.date_sondage || 0));

  renderTour2Duels(cA, cB);
  if (!polls.length) {
    const total = (APP_DATA.sondagesTour2 || []).length;
    out.innerHTML = `<div class="empty-selection">Aucun sondage de second tour publié pour le duel ${esc(cA.name)} / ${esc(cB.name)} dans la base
      (${total} duel(s) enregistré(s) au total dans l'onglet <code>Sondages_Tour2</code>).</div>`;
    return;
  }
  out.innerHTML = polls.map(p => {
    const scoreA = Number(p.candidat_a_id === cA.id ? p.score_a_pct : p.score_b_pct);
    const scoreB = Number(p.candidat_a_id === cA.id ? p.score_b_pct : p.score_a_pct) || 100 - scoreA;
    return `
      <div style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; font-weight:800; font-size:1.05rem; margin-bottom:6px;">
          <span style="color:${esc(cA.color)};">${esc(cA.name)} : ${fmtNum(scoreA)} %</span>
          <span style="color:${esc(cB.color)};">${esc(cB.name)} : ${fmtNum(scoreB)} %</span>
        </div>
        <div style="height:22px; border-radius:8px; overflow:hidden; display:flex; background:#e2e8f0;">
          <div style="width:${scoreA}%; background:${esc(cA.color)};"></div>
          <div style="width:${scoreB}%; background:${esc(cB.color)};"></div>
        </div>
        <p style="font-size:0.8rem; color:var(--ink-muted); margin:6px 0 0;">${esc(p.institut_source)} · ${formatDateFr(p.date_sondage)}
          ${p.notice_commission_url ? ` · <a href="${safeUrl(p.notice_commission_url)}" target="_blank" rel="noopener">notice ↗</a>` : ""}</p>
      </div>`;
  }).join("");
}

/* ---------- Onglet 3 : Budget ---------- */
function renderBudgetTable() {
  const gSim = parseFloat(document.getElementById("sim-growth").value);
  const oatSim = parseFloat(document.getElementById("sim-oat").value);
  document.getElementById("sim-growth-val").textContent = BUDGET_MODE === "candidat" ? "celle du candidat" : fmtNum(gSim) + " %";
  document.getElementById("sim-growth").classList.toggle("dimmed", BUDGET_MODE === "candidat");
  document.getElementById("bi-preset-cand")?.classList.toggle("active", BUDGET_MODE === "candidat");
  document.getElementById("bi-preset-ref")?.classList.toggle("active", BUDGET_MODE === "slider" && gSim === benchVal("UE_CROISS", 1.2) && oatSim === benchVal("OAT_10A", 3.1));
  document.getElementById("sim-oat-val").textContent = fmtNum(oatSim) + " %";

  const refOat = 3.1;
  const cands = sortCandidates(selectedCandidates(), "draw");
  if (!cands.length) { document.getElementById("budget-tbody").innerHTML = emptySelectionHtml(8); return; }

  renderBudgetInsights(cands, gSim, oatSim, refOat);
  document.getElementById("budget-tbody").innerHTML = cands.map(c => {
    const hasDebt = c.dette2032 !== null;
    // Sensibilité mécanique (coefficients affichés dans la description du panneau)
    const gUse = BUDGET_MODE === "candidat" ? (c.croissanceHyp ?? gSim) : gSim;
    const growthDelta = (c.croissanceHyp ?? gUse) - gUse;
    const oatDelta = oatSim - refOat;
    const simDette = hasDebt ? c.dette2032 + growthDelta * 3.2 + oatDelta * 2.5 : null;
    const deltaPts = hasDebt ? simDette - c.dette2032 : null;
    return `
      <tr>
        <td><strong>${esc(c.name)}</strong><br><span style="font-size:0.75rem; color:var(--ink-muted);">${esc(c.parti)}</span></td>
        <td>${fmtNum(c.depenses)} Md€</td>
        <td>${fmtNum(c.recettes)} Md€</td>
        <td>${fmtNum(c.economies)} Md€</td>
        <td><strong>${signed(c.solde)} Md€</strong></td>
        <td>${fmtNum(c.croissanceHyp)} % / ${fmtNum(c.inflationHyp)} %</td>
        <td>${fmtNum(c.dette2032)} %</td>
        <td>${hasDebt ? `<strong>${fmtNum(simDette)} %</strong> <span style="font-size:0.74rem; color:var(--ink-muted);">(${signed(deltaPts)} pt)</span>` : "—"}</td>
      </tr>`;
  }).join("");
}

/* ---------- v2.2 : lecture rapide des chiffrages ----------
   1. Écart des hypothèses de croissance et d'inflation aux références (Benchmarks_Macros).
   2. Dette 2032 annoncée vs recalculée avec la croissance et le taux OAT des curseurs
      (mêmes coefficients de sensibilité que le tableau : 3,2 pts / pt de croissance, 2,5 pts / pt d'OAT).
   3. Solde net annuel : aggrave ou réduit le déficit.
   Aucun jugement : seuls des écarts chiffrés à des références publiques sont affichés. */
function benchVal(code, fallback) {
  const b = (APP_DATA.benchmarks || []).find(x => x.code === code);
  const v = b ? Number(b.valeur_reference) : NaN;
  return Number.isFinite(v) ? v : fallback;
}
function renderBudgetInsights(cands, gSim, oatSim, refOat) {
  const boxHyp = document.getElementById("bi-hyp");
  if (!boxHyp) return;
  const refG = benchVal("UE_CROISS", 1.2), refI = benchVal("UE_INFL", 1.9);
  const SEUIL_VOLONTARISTE = 1.8; // seuil cité dans la fiche UE_CROISS (Commission / HCFP)
  const rows = cands.filter(c => c.croissanceHyp !== null && c.croissanceHyp !== undefined && c.croissanceHyp !== "");
  if (!rows.length) { ["bi-hyp", "bi-debt", "bi-solde", "bi-summary"].forEach(id => { document.getElementById(id).innerHTML = ""; }); return; }

  // 1. Hypothèses
  const gapMax = Math.max(1, ...rows.map(c => Math.abs(c.croissanceHyp - refG)));
  const byGap = [...rows].sort((a, b) => (b.croissanceHyp - refG) - (a.croissanceHyp - refG));
  const hyp = byGap.map(c => {
    const g = c.croissanceHyp - refG, inf = (c.inflationHyp ?? refI) - refI;
    const w = Math.abs(g) / gapMax * 50;
    const flag = c.croissanceHyp > SEUIL_VOLONTARISTE
      ? `<span class="bi-flag" title="Au-dessus de ${fmtNum(SEUIL_VOLONTARISTE)} % : hypothèse qualifiée de volontariste et non consensuelle dans la fiche de référence UE_CROISS">⚠ au-dessus de ${fmtNum(SEUIL_VOLONTARISTE)} %</span>` : "";
    return `<div class="bi-row" title="${esc(c.name)} : croissance ${fmtNum(c.croissanceHyp)} % (réf. ${fmtNum(refG)} %), inflation ${fmtNum(c.inflationHyp)} % (réf. ${fmtNum(refI)} %)">
      <span class="bi-name"><span class="legend-dot" style="background:${esc(c.color)};"></span>${esc(c.name)}</span>
      <span class="bi-track bi-div"><span class="bi-zero"></span>
        <span class="bi-bar ${g >= 0 ? "pos" : "neg"}" style="${g >= 0 ? "left:50%" : `left:${50 - w}%`}; width:${w}%;"></span></span>
      <span class="bi-val">${fmtNum(c.croissanceHyp)} % <small>(${signed(g)} pt)</small> ${flag}
        <small class="bi-sub">inflation ${fmtNum(c.inflationHyp)} % (${signed(inf)} pt)</small></span>
    </div>`;
  }).join("");

  // 2. Dette 2032
  const debt = rows.filter(c => c.dette2032 !== null).map(c => {
    const g = BUDGET_MODE === "candidat" ? c.croissanceHyp : gSim;
    const recal = c.dette2032 + (c.croissanceHyp - g) * 3.2 + (oatSim - refOat) * 2.5;
    return { c, ann: c.dette2032, recal };
  }).sort((a, b) => b.recal - a.recal);
  const lo = Math.floor(Math.min(...debt.flatMap(d => [d.ann, d.recal])) / 5) * 5;
  const hi = Math.ceil(Math.max(...debt.flatMap(d => [d.ann, d.recal])) / 5) * 5;
  const X = v => ((v - lo) / Math.max(1, hi - lo)) * 100;
  const dette = debt.map(d => {
    const a = X(d.ann), r = X(d.recal), l = Math.min(a, r), w = Math.abs(r - a);
    return `<div class="bi-row" title="${esc(d.c.name)} : ${fmtNum(d.ann)} % annoncé → ${fmtNum(d.recal)} % avec croissance ${fmtNum(gSim)} % et OAT ${fmtNum(oatSim)} %">
      <span class="bi-name"><span class="legend-dot" style="background:${esc(d.c.color)};"></span>${esc(d.c.name)}</span>
      <span class="bi-track"><span class="bi-link" style="left:${l}%; width:${w}%;"></span>
        <span class="bi-dot ann" style="left:${a}%;"></span><span class="bi-dot rec" style="left:${r}%;"></span></span>
      <span class="bi-val"><strong>${fmtNum(d.recal)} %</strong> <small>(annoncé ${fmtNum(d.ann)} %, ${signed(d.recal - d.ann)} pt)</small></span>
    </div>`;
  }).join("");

  // 3. Solde net annuel
  const sol = rows.filter(c => c.solde !== null && c.solde !== "").sort((a, b) => b.solde - a.solde);
  const sMax = Math.max(1, ...sol.map(c => Math.abs(c.solde)));
  const solde = sol.map(c => {
    const w = Math.abs(c.solde) / sMax * 50;
    return `<div class="bi-row" title="${esc(c.name)} : dépenses ${fmtNum(c.depenses)} Md€, recettes ${fmtNum(c.recettes)} Md€, économies ${fmtNum(c.economies)} Md€ → solde ${signed(c.solde)} Md€/an">
      <span class="bi-name"><span class="legend-dot" style="background:${esc(c.color)};"></span>${esc(c.name)}</span>
      <span class="bi-track bi-div"><span class="bi-zero"></span>
        <span class="bi-bar ${c.solde > 0 ? "worse" : "better"}" style="${c.solde >= 0 ? "left:50%" : `left:${50 - w}%`}; width:${w}%;"></span></span>
      <span class="bi-val"><strong>${signed(c.solde)} Md€/an</strong> <small>${c.solde > 0 ? "creuse le déficit" : c.solde < 0 ? "réduit le déficit" : "neutre"}</small></span>
    </div>`;
  }).join("");

  const gTxt = BUDGET_MODE === "candidat" ? "la croissance supposée par chaque candidat" : `${fmtNum(gSim)} % de croissance`;
  const recs = debt.map(d => d.recal), deltas = debt.map(d => d.recal - d.ann);
  const avg = deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length);
  const worst = debt.reduce((m, d) => (d.recal - d.ann > m.recal - m.ann ? d : m), debt[0]);
  document.getElementById("bi-summary").innerHTML = debt.length ? `
    <strong>Avec ${gTxt} et un taux OAT de ${fmtNum(oatSim)} %</strong> : dette 2032 de
    <strong>${fmtNum(Math.min(...recs))} %</strong> à <strong>${fmtNum(Math.max(...recs))} %</strong> du PIB selon les candidats ;
    écart moyen avec les annonces : <strong>${signed(avg)} pt</strong>${Math.abs(worst.recal - worst.ann) > 0.05 ? ` (écart le plus fort : ${esc(worst.c.name)}, ${signed(worst.recal - worst.ann)} pt)` : ""}.` : "";
  document.getElementById("bi-hyp").innerHTML = `
    <h3>1. Hypothèse de croissance vs référence (${fmtNum(refG)} %/an)</h3>
    <p class="bi-note">Écart en points à la croissance tendancielle de référence (Commission européenne / HCFP, fiche <code>UE_CROISS</code>).
      Plus la barre part à droite, plus le chiffrage suppose une croissance élevée. ⚠ = au-dessus du seuil de ${fmtNum(SEUIL_VOLONTARISTE)} % cité par cette référence.</p>
    ${hyp}`;
  document.getElementById("bi-debt").innerHTML = `
    <p class="bi-note"><span class="bi-dot ann inline"></span> annoncée dans le chiffrage · <span class="bi-dot rec inline"></span> recalculée.
      Calcul mécanique : −1 pt de croissance = +3,2 pts de dette ; +1 pt de taux OAT au-dessus de ${fmtNum(refOat)} % = +2,5 pts. Ordre de grandeur, pas une prévision.
      Axe : ${lo} % à ${hi} % du PIB (référence Maastricht : ${fmtNum(benchVal("UE_DETTE", 60))} %).</p>
    ${dette}`;
  document.getElementById("bi-solde").innerHTML = `
    <h3>3. Solde net annuel des mesures</h3>
    <p class="bi-note">Dépenses nouvelles − recettes nouvelles − économies documentées, en Md€ par an, selon l'onglet <code>Audit_Budgetaire</code>.
      À droite : le programme creuse le déficit ; à gauche : il le réduit.</p>
    ${solde}`;
  document.getElementById("bi-warn").innerHTML = `ℹ️ Les montants proviennent de l'onglet <code>Audit_Budgetaire</code> ; la source de chaque chiffrage (colonne <code>source_chiffrage_url</code>)
    renvoie encore à la page d'accueil d'un organisme et doit être précisée. À lire comme des ordres de grandeur.`;
}

let BUDGET_MODE = "slider"; // slider | candidat
function setBudgetPreset(p) {
  if (p === "candidat") BUDGET_MODE = "candidat";
  else { BUDGET_MODE = "slider"; document.getElementById("sim-growth").value = benchVal("UE_CROISS", 1.2); }
  document.getElementById("sim-oat").value = benchVal("OAT_10A", 3.1);
  renderBudgetTable();
}

/* ---------- Onglet 4 : Radar, boussole, marqueurs ---------- */
function renderRadarChart() {
  const ids = ["radar-c1", "radar-c2", "radar-c3"].map(id => document.getElementById(id).value).filter(Boolean);
  const extMap = Object.fromEntries((APP_DATA.axesEtendus || []).map(e => [e.candidat_id, e]));
  const size = 400, cx = 200, cy = 200, maxR = 140, n = AXES_9_KEYS.length;
  const pt = (i, rad) => {
    const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad];
  };

  let svg = "";
  [0.25, 0.5, 0.75, 1].forEach((lvl, idx) => {
    svg += `<polygon points="${AXES_9_KEYS.map((_, i) => pt(i, maxR * lvl).join(",")).join(" ")}" fill="none" stroke="${idx === 1 ? "#94a3b8" : "#e2e8f0"}" stroke-width="${idx === 1 ? 1.5 : 1}" />`;
  });
  AXES_9_KEYS.forEach((key, i) => {
    const [x2, y2] = pt(i, maxR);
    const [lx, ly] = pt(i, maxR + 24);
    svg += `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="#cbd5e1" />`;
    svg += `<text x="${lx}" y="${ly}" font-size="10.5" font-weight="600" fill="#334155" text-anchor="middle" dominant-baseline="middle">${key.replace("_", "/")}</text>`;
  });
  const legend = [];
  ids.forEach(id => {
    const c = candById(id), ext = extMap[id];
    if (!c || !ext) return;
    const pts = AXES_9_KEYS.map((k, i) => pt(i, maxR * (((Number(ext[k]) || 0) + 2) / 4)).join(",")).join(" ");
    svg += `<polygon points="${pts}" fill="${esc(c.color)}" fill-opacity="0.16" stroke="${esc(c.color)}" stroke-width="2.5" />`;
    legend.push(`<span style="display:inline-flex; align-items:center; gap:5px; font-size:0.8rem;"><span class="legend-dot" style="background:${esc(c.color)};"></span>${esc(c.name)}</span>`);
  });
  document.getElementById("radar-svg-container").innerHTML = `
    <div style="width:100%; text-align:center;">
      <svg viewBox="0 0 ${size} ${size}" style="width:100%; max-width:420px; height:auto;" role="img" aria-label="Radar 9 axes">${svg}</svg>
      <div style="display:flex; gap:14px; justify-content:center; flex-wrap:wrap;">${legend.join("")}</div>
    </div>`;
}

function initCompassSliders() {
  document.getElementById("compass-sliders").innerHTML = AXES_9_KEYS.map(k => `
    <div class="slider-group" style="padding:6px 10px; margin-bottom:8px;">
      <div class="slider-header" style="font-size:0.79rem;"><span>${AXES_9_LABELS[k]}</span><span id="comp-val-${k}">0</span></div>
      <input type="range" id="comp-in-${k}" min="-2" max="2" step="0.5" value="0" oninput="updateCompassMatch()" aria-label="${AXES_9_LABELS[k]}" />
    </div>`).join("");
}

function updateCompassMatch() {
  if (!APP_DATA) return;
  const userVec = {};
  AXES_9_KEYS.forEach(k => {
    const v = parseFloat(document.getElementById(`comp-in-${k}`).value);
    userVec[k] = v;
    document.getElementById(`comp-val-${k}`).textContent = v > 0 ? "+" + v : v;
  });
  const cands = selectedCandidates().filter(isDeclared);
  if (!cands.length) { document.getElementById("compass-results").innerHTML = emptySelectionHtml(); return; }
  const extMap = Object.fromEntries((APP_DATA.axesEtendus || []).map(e => [e.candidat_id, e]));
  const maxDist = Math.sqrt(AXES_9_KEYS.length * 16);
  const ranked = cands.map(c => {
    const ext = extMap[c.id] || {};
    const dist = Math.sqrt(AXES_9_KEYS.reduce((s, k) => s + Math.pow((userVec[k] || 0) - (Number(ext[k]) || 0), 2), 0));
    return { c, affinity: Math.max(0, Math.round((1 - dist / maxDist) * 100)) };
  }).sort((a, b) => b.affinity - a.affinity).slice(0, 5);

  document.getElementById("compass-results").innerHTML = `
    <h4 style="margin:0 0 8px; color:var(--navy);">Proximité calculée (5 premiers parmi la sélection) :</h4>
    ${ranked.map((r, i) => `
      <div class="bar-row" style="grid-template-columns: 165px 1fr 60px;">
        <div style="font-weight:700;">#${i + 1} ${esc(r.c.name)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${r.affinity}%; background:${esc(r.c.color)};"></div></div>
        <div style="text-align:right; font-weight:800; color:var(--navy);">${r.affinity} %</div>
      </div>`).join("")}
    <p style="font-size:0.75rem; color:var(--ink-muted); margin:6px 0 0;">Distance euclidienne entre vos réglages et les scores de l'onglet Axes_Etendus. Outil de lecture, pas une consigne de vote.</p>`;
}

function renderMarqueursTable() {
  const candFilter = document.getElementById("filter-marqueur-cand").value;
  const axeFilter = document.getElementById("filter-marqueur-axe").value;
  const sel = selectedCandidates();
  if (!sel.length) { document.getElementById("marqueurs-tbody").innerHTML = emptySelectionHtml(7); return; }
  const rows = [];
  sel.forEach(c => {
    if (candFilter !== "ALL" && c.id !== candFilter) return;
    c.axes.forEach(a => {
      if (axeFilter !== "ALL" && a.axe !== axeFilter) return;
      rows.push({ cand: c, ...a });
    });
  });
  document.getElementById("marqueurs-tbody").innerHTML = rows.map(r => `
    <tr>
      <td><strong>${esc(r.cand.name)}</strong></td>
      <td><span class="badge badge-neutral">${esc(r.axe)}</span></td>
      <td>#${esc(r.marqueur_num)} ${esc(r.marqueur_nom)}</td>
      <td style="text-align:center; font-weight:700;">${esc(r.score_analyste_1)}</td>
      <td style="text-align:center; font-weight:700;">${esc(r.score_analyste_2)}</td>
      <td><span class="badge badge-info">${esc(r.niveau_preuve)}</span></td>
      <td style="font-size:0.81rem;">${esc(r.justification_courte)} <a href="${safeUrl(r.source_url)}" target="_blank" rel="noopener">[source ↗]</a></td>
    </tr>`).join("") || `<tr><td colspan="7" style="text-align:center; color:var(--ink-muted);">Aucun marqueur pour ce filtre.</td></tr>`;
}

/* ---------- Onglet 5 : Juridique & équipes ---------- */
function renderJuridiqueAndEquipes() {
  const sel = selectedCandidates();
  if (!sel.length) {
    document.getElementById("juridique-tbody").innerHTML = emptySelectionHtml(5);
    document.getElementById("equipe-tbody").innerHTML = emptySelectionHtml(5);
    return;
  }
  document.getElementById("juridique-tbody").innerHTML = sel.map(c => {
    const st = c.stressTestJuridique[0] || {};
    const j = c.juridique[0] || {};
    return `
      <tr>
        <td><strong>${esc(c.name)}</strong><br><span style="font-size:0.75rem; color:var(--ink-muted);">${esc(c.parti)}</span></td>
        <td><strong>${dash(st.titre_mesure)}</strong><br><span class="badge badge-neutral">${dash(st.theme)}</span></td>
        <td style="font-size:0.81rem;"><strong>${dash(st.statut_juridique)}</strong><br>${esc(st.base_legale_ou_constit)}</td>
        <td style="font-size:0.81rem;">
          <strong>${dash(j.statut_exact)}</strong> (${formatDateFr(j.date_fait)})<br>${esc(j.resume_factuel)}<br>
          <span>Inéligibilité : <strong>${dash(j.ineligibilite)}</strong> · CNCCFP : <strong>${dash(j.cnccfp_plafond_ok)}</strong></span>
        </td>
      </tr>`;
  }).join("");

  const eqRows = [];
  sel.forEach(c => c.equipeCampagne.forEach(e => eqRows.push({ cand: c, ...e })));
  document.getElementById("equipe-count").textContent = eqRows.length;
  document.getElementById("equipe-tbody").innerHTML = eqRows.map(r => `
    <tr>
      <td><strong>${esc(r.cand.name)}</strong></td>
      <td>${esc(r.role)}</td>
      <td><strong>${esc(r.nom_personne)}</strong></td>
      <td>${esc(r.fonction_origine)}</td>
      <td><span class="badge badge-info">${esc(r.lien_interet_hatvp)}</span></td>
    </tr>`).join("");
}

/* ---------- Onglet 6 : Actualités ---------- */
function newsItemHtml(it) {
  return `
    <div class="news-item">
      <div class="news-item-head">
        ${it.cand ? `<strong style="color:${esc(it.cand.color)};">${esc(it.cand.name)}</strong>` : ""}
        <span class="badge ${newsOrigin(it) === "auto" ? "badge-neutral" : "badge-info"}">${newsOriginLabel(it)}</span>
        <span>${formatDateFr(it.date)}</span>
        <span>· ${esc(it.contexte_source)}</span>
      </div>
      <div style="font-weight:700; margin-bottom:4px;">${esc(it.titre)}</div>
      <div style="font-size:0.84rem; color:var(--ink-soft);">${esc(it.description)} <a href="${safeUrl(it.source_url)}" target="_blank" rel="noopener">[Source ↗]</a></div>
    </div>`;
}

function renderNewsFeed() {
  const q = (document.getElementById("news-search").value || "").toLowerCase().trim();
  const candFilter = document.getElementById("news-cand").value;
  const typeFilter = document.getElementById("news-type").value;
  const sel = selectedCandidates();
  if (!sel.length) { document.getElementById("news-feed-list").innerHTML = emptySelectionHtml(); return; }

  const items = [];
  sel.forEach(c => {
    if (candFilter !== "ALL" && c.id !== candFilter) return;
    c.polemiques.forEach(p => {
      if (typeFilter !== "ALL" && newsOrigin(p) !== typeFilter) return;
      if (q && !`${p.titre} ${p.description} ${p.contexte_source} ${c.name}`.toLowerCase().includes(q)) return;
      items.push({ cand: c, ...p });
    });
  });
  items.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  document.getElementById("news-feed-list").innerHTML = items.length
    ? items.map(newsItemHtml).join("")
    : `<p style="text-align:center; color:var(--ink-muted);">Aucune entrée trouvée.</p>`;
}

/* ---------- Onglet 7 : Méthodologie ---------- */
function renderMethodologie() {
  const candMap = Object.fromEntries(allCandidates().map(c => [c.id, c.name]));

  document.getElementById("benchmarks-tbody").innerHTML = (APP_DATA.benchmarks || []).map(b => `
    <tr>
      <td><code>${esc(b.code)}</code></td>
      <td>${esc(b.categorie)}</td>
      <td><strong>${esc(b.indicateur)}</strong></td>
      <td><strong>${esc(b.valeur_reference)} ${esc(b.unite)}</strong></td>
      <td>${esc(b.horizon)}</td>
      <td><a href="${safeUrl(b.source_url)}" target="_blank" rel="noopener">${esc(b.organisme_source)} ↗</a></td>
      <td style="font-size:0.81rem; color:var(--ink-soft);">${esc(b.explication_aide)}</td>
    </tr>`).join("");

  document.getElementById("thinktanks-tbody").innerHTML = (APP_DATA.thinkTanks || []).map(t => `
    <tr>
      <td><a href="${safeUrl(t.site_url)}" target="_blank" rel="noopener"><strong>${esc(t.nom)} ↗</strong></a></td>
      <td>${esc(t.modele_macro)}</td>
      <td style="font-size:0.8rem;">${esc(t.financement)}</td>
      <td><span class="badge badge-info">${esc(t.orientation_reconnue)}</span></td>
    </tr>`).join("");

  document.getElementById("changelog-tbody").innerHTML = (APP_DATA.changelog || []).map(ch => `
    <tr>
      <td>${formatDateFr(ch.date_changement)}</td>
      <td><strong>${esc(candMap[ch.candidat_id] || ch.candidat_id)}</strong></td>
      <td><span class="badge badge-neutral">${esc(ch.type_evolution)}</span></td>
      <td style="font-size:0.81rem;">
        <span style="text-decoration:line-through; color:var(--ink-muted);">${esc(ch.ancienne_position)}</span><br>
        → <strong>${esc(ch.nouvelle_position)}</strong> <a href="${safeUrl(ch.source_url)}" target="_blank" rel="noopener">[↗]</a>
      </td>
    </tr>`).join("");

  document.getElementById("config-tbody").innerHTML = (APP_DATA.config || []).map(cf => `
    <tr>
      <td><code>${esc(cf.Parametre)}</code></td>
      <td style="word-break:break-all; font-weight:600;">${esc(cf.Valeur)}</td>
      <td style="font-size:0.8rem; color:var(--ink-soft);">${esc(cf.Description)}</td>
    </tr>`).join("") + `
    <tr><td><code>site_version</code></td><td style="font-weight:600;">${APP_CONFIG.VERSION} (${APP_CONFIG.BUILD_DATE})</td><td style="font-size:0.8rem; color:var(--ink-soft);">Version du site (GitHub)</td></tr>
    <tr><td><code>source_donnees</code></td><td style="font-weight:600;">${esc(statusLabel())}</td><td style="font-size:0.8rem; color:var(--ink-soft);">${DATA_STATE.liveError ? "Web App : " + esc(DATA_STATE.liveError) : "Web App joignable"}</td></tr>`;

  renderCompletude();

  // v2.2.2 : seules les demandes relues (statut ≠ « En attente ») sont affichées, même depuis un ancien instantané
  document.getElementById("features-list").innerHTML = (APP_DATA.features || []).filter(f => String(f.statut || "En attente").trim() !== "En attente").map(f => `
    <div style="padding:10px; background:var(--surface-alt); border:1px solid var(--line); border-radius:8px; margin-bottom:8px;">
      <div style="display:flex; justify-content:space-between; gap:8px;">
        <strong>${esc(f.id_demande)} — ${esc(f.titre)}</strong>
        <span class="badge badge-ok">${esc(f.statut)}</span>
      </div>
      <div style="font-size:0.82rem; color:var(--ink-soft); margin-top:4px;">${esc(f.description)}</div>
      ${f.reponse_admin ? `<div style="font-size:0.76rem; color:var(--green); margin-top:3px;">✓ ${esc(f.reponse_admin)}</div>` : ""}
    </div>`).join("") || "<p>Aucune demande.</p>";
}

/* ---------- v1.6 : complétude des sources (indicateurs factuels, aucune note) ---------- */
function renderCompletude() {
  const tbody = document.getElementById("completude-tbody");
  if (!tbody) return;
  const cands = sortCandidates(allCandidates(), "name");
  const yes = ok => ok ? `<span class="badge badge-ok">oui</span>` : `<span class="badge badge-neutral">non</span>`;
  tbody.innerHTML = cands.map(c => {
    const n = c.axes.length;
    const precise = c.axes.filter(a => isPreciseUrl(a.source_url)).length;
    return `<tr>
      <td><strong>${esc(c.name)}</strong>${isDeclared(c) ? "" : ` <span class="badge badge-neutral">${esc(c.statut)}</span>`}</td>
      <td style="text-align:center;">${c.propositions.length}</td>
      <td style="text-align:center;">${n ? `${precise} / ${n}` : "0"}</td>
      <td style="text-align:center;">${yes(isPreciseUrl(c.programme?.source_url))}</td>
      <td style="text-align:center;">${yes(isPreciseUrl(c.hatvpUrl))}</td>
      <td style="text-align:center;">${c.sondagesHistorique.length}</td>
      <td style="text-align:center;">${c.equipeCampagne.length}</td>
      <td style="text-align:center;">${c.polemiques.filter(p => newsOrigin(p) === "manuel").length} / ${c.polemiques.length}</td>
    </tr>`;
  }).join("");
}

/* ---------- v1.6 : signalement d'erreur (envoyé à l'onglet Demandes_Features) ---------- */
function openReport(candId) {
  closeModal();
  const tabBtn = document.querySelector('.nav-tab[data-tab="methodologie"]');
  if (tabBtn) tabBtn.click();
  const sel = document.getElementById("report-cand");
  if (sel && candId) sel.value = candId;
  document.getElementById("report-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  document.getElementById("report-desc")?.focus();
}

async function submitErrorReport(ev) {
  ev.preventDefault();
  const form = ev.target;
  const status = document.getElementById("report-status");
  const cand = candById(form.cand.value);
  const desc = form.desc.value.trim();
  if (desc.length < 10) { status.textContent = "Merci de décrire l'erreur (10 caractères minimum)."; return; }
  const payload = {
    action: "add_feature",
    categorie: "Signalement d'erreur",
    titre: `[${form.rubrique.value}] ${cand ? cand.name : "Général"}`.slice(0, 120),
    description: (desc + (form.source.value.trim() ? `\nSource proposée : ${form.source.value.trim()}` : "")).slice(0, 2000)
  };
  form.querySelector("button[type=submit]").disabled = true;
  status.textContent = "Envoi…";
  try {
    // text/plain évite la requête préalable CORS ; la réponse d'Apps Script n'est pas lisible (mode no-cors)
    await fetch(APP_CONFIG.WEBAPP_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
    status.textContent = "Merci, votre signalement a été transmis. Il sera relu avant toute publication.";
    form.reset();
  } catch (e) {
    status.textContent = "Envoi impossible (" + e.message + "). Réessayez plus tard.";
  } finally {
    form.querySelector("button[type=submit]").disabled = false;
  }
}

/* ---------- Listes déroulantes ---------- */
function optionsHtml(list) {
  return list.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (${esc(c.parti)})</option>`).join("");
}

function keepValue(el, fallback) {
  const v = el.value;
  return v && [...el.options].some(o => o.value === v) ? v : fallback;
}

function populateSelects() {
  const all = sortCandidates(allCandidates(), "spectre");
  const opts = optionsHtml(all);
  const byPoll = sortCandidates(allCandidates().filter(isDeclared), "draw");
  const selByPoll = sortCandidates(selectedCandidates(), "draw");

  ["t2-cand-a", "t2-cand-b"].forEach((id, i) => {
    const el = document.getElementById(id);
    const prev = el.value;
    el.innerHTML = optionsHtml(sortCandidates(allCandidates().filter(isDeclared), "spectre"));
    el.value = keepValue(Object.assign(el, { value: prev }), (byPoll[i] || {}).id || "");
  });

  ["radar-c1", "radar-c2", "radar-c3"].forEach((id, i) => {
    const el = document.getElementById(id);
    const prev = el.value;
    el.innerHTML = (i === 2 ? `<option value="">(3e candidat optionnel)</option>` : "") + opts;
    const fallback = (selByPoll[i] || byPoll[i] || {}).id || "";
    el.value = prev && [...el.options].some(o => o.value === prev) ? prev : fallback;
  });

  const selOpts = optionsHtml(sortCandidates(selectedCandidates(), "spectre"));
  ["filter-marqueur-cand", "news-cand"].forEach(id => {
    const el = document.getElementById(id);
    const prev = el.value;
    el.innerHTML = `<option value="ALL">Tous les candidats de la sélection (${SELECTION.size})</option>` + selOpts;
    el.value = prev && [...el.options].some(o => o.value === prev) ? prev : "ALL";
  });

  const rep = document.getElementById("report-cand");
  if (rep) {
    const prevRep = rep.value;
    rep.innerHTML = `<option value="">Général / plusieurs candidats</option>` + optionsHtml(sortCandidates(allCandidates(), "name"));
    rep.value = prevRep;
  }

  const axeSel = document.getElementById("filter-marqueur-axe");
  const prevAxe = axeSel.value;
  const axes = [...new Set(allCandidates().flatMap(c => c.axes.map(a => a.axe)).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"));
  axeSel.innerHTML = `<option value="ALL">Tous les axes</option>` + axes.map(a => `<option value="${esc(a)}">${esc(a)}</option>`).join("");
  axeSel.value = axes.includes(prevAxe) ? prevAxe : "ALL";
}

/* ---------- Import manuel & actualisation ---------- */
function handleLocalJsonUpload(ev) {
  const file = ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      APP_DATA = normalizeData(JSON.parse(e.target.result));
      DATA_STATE.source = "fichier importé (" + file.name + ")";
      DATA_STATE.generatedAt = APP_DATA.meta.generated_at || "";
      onDataReady();
      setSyncStatus(statusLabel());
      alert("Fichier JSON chargé (" + APP_DATA.candidates.length + " candidats).");
    } catch (err) {
      alert("Erreur de lecture JSON : " + err.message);
    }
  };
  reader.readAsText(file);
}

function manualRefresh() {
  const btn = document.getElementById("sync-btn");
  btn.disabled = true;
  refreshFromWebApp(onDataReady, { silentIfOlder: false, hadSnapshot: !!APP_DATA }).finally(() => { btn.disabled = false; });
}

function toggleSilenceOverride() {
  silenceOverride = !silenceOverride;
  refreshAll();
}

/* ---------- Rafraîchissements ---------- */
function renderSelectionDependent() {
  populateSelects();
  renderHemicycle();
  renderCandidates();
  renderPollsAndParrainages();
  renderBudgetTable();
  renderRadarChart();
  updateCompassMatch();
  renderMarqueursTable();
  renderJuridiqueAndEquipes();
  renderNewsFeed();
  if (typeof renderQuestionsSelectionDependent === "function") renderQuestionsSelectionDependent();
  if (typeof renderRevue === "function" && typeof RV !== "undefined" && RV.scope === "selection") renderRevue();
  if (typeof renderProfilesGrid === "function") renderProfilesGrid();
}

function refreshAll() {
  if (!APP_DATA) return;
  initT2Default();
  initHeaderAndKPIs();
  renderSelectionBar();
  renderSelectionDependent();
  renderTour2Sim();
  renderMethodologie();
  renderFichesTab();
  if (typeof renderProfilesGrid === "function") renderProfilesGrid();
  if (typeof renderCalendrier === "function") renderCalendrier();
  if (typeof renderRevue === "function") renderRevue();
  if (typeof renderQuestionsTab === "function") renderQuestionsTab();
  openFicheFromHash();
}

/* ---------- v2.1 : onglet « Fiches candidats » ---------- */
function renderFichesTab() {
  const grid = document.getElementById("fiches-grid");
  if (!grid) return;
  const mode = document.getElementById("fiches-sort")?.value || "name";
  const nPos = id => (typeof QBANK !== "undefined" ? QBANK.positions.filter(p => p.cid === id).length : 0);
  grid.innerHTML = sortCandidates(allCandidates(), mode).map(c => `
    <a class="fiche-card ${isDeclared(c) ? "" : "retired"}" href="#fiche-${esc(c.id)}" style="border-left-color:${esc(c.color)};"
       onclick="event.preventDefault(); openFiche('${esc(c.id)}')">
      ${avatarHtml(c, 48)}
      <span class="fiche-txt">
        <strong>${esc(c.name)}</strong>
        <small>${esc(c.parti || "")}</small>
        <small class="fiche-meta">${isDeclared(c) ? esc(c.nuance || c.statut || "") : "Candidature retirée"}${nPos(c.id) ? ` · ${nPos(c.id)} position(s) sourcée(s)` : ""}</small>
      </span>
    </a>`).join("");
}
function openFiche(id) {
  history.replaceState(null, "", "#fiche-" + id);
  openCandidateModal(id);
}
window.addEventListener("hashchange", () => { if (APP_DATA) openFicheFromHash(); });
function openFicheFromHash() {
  const m = location.hash.match(/^#fiche-(cand_\d+)$/);
  if (!m || !candById(m[1])) return;
  document.querySelector('.nav-tab[data-tab="fiches"]')?.click();
  history.replaceState(null, "", "#fiche-" + m[1]);
  openCandidateModal(m[1]);
}

let SELECTION_LOADED = false;
function onDataReady() {
  if (!SELECTION_LOADED) { loadSelection(); SELECTION_LOADED = true; }
  else {
    const known = new Set(allCandidates().map(c => c.id));
    [...SELECTION].forEach(id => { if (!known.has(id)) SELECTION.delete(id); });
  }
  refreshAll();
}

/* ---------- Navigation : onglets + défilement du menu ---------- */
function initNav() {
  const nav = document.getElementById("main-nav-tabs");
  const left = document.getElementById("nav-left");
  const right = document.getElementById("nav-right");

  function showTab(tab, push) {
    const btn = nav.querySelector(`.nav-tab[data-tab="${tab}"]`);
    if (!btn) return;
    nav.querySelectorAll(".nav-tab").forEach(b => { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
    document.querySelectorAll(".section-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    document.getElementById("panel-" + tab).classList.add("active");
    btn.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (push) history.replaceState(null, "", "#" + tab);
  }

  nav.querySelectorAll(".nav-tab").forEach(btn => btn.addEventListener("click", () => showTab(btn.dataset.tab, true)));

  function updateArrows() {
    left.disabled = nav.scrollLeft <= 2;
    right.disabled = nav.scrollLeft + nav.clientWidth >= nav.scrollWidth - 2;
  }
  left.addEventListener("click", () => { nav.scrollLeft -= nav.clientWidth * 0.6; });
  right.addEventListener("click", () => { nav.scrollLeft += nav.clientWidth * 0.6; });
  nav.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);
  // Le menu reste collé juste sous l'en-tête, quelle que soit sa hauteur
  const header = document.querySelector("header");
  const navBar = document.querySelector("nav.main-nav");
  // v2.1 : sur smartphone l'en-tête n'est plus collé en haut, le menu se colle alors tout en haut
  const stick = () => { navBar.style.top = (getComputedStyle(header).position === "sticky" ? header.offsetHeight : 0) + "px"; };
  window.addEventListener("resize", stick);
  if (window.ResizeObserver) new ResizeObserver(stick).observe(header); else window.addEventListener("resize", stick);
  stick();
  // Molette verticale → défilement horizontal du menu (souris sans trackpad)
  nav.addEventListener("wheel", e => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && nav.scrollWidth > nav.clientWidth) {
      e.preventDefault();
      nav.scrollLeft += e.deltaY;
    }
  }, { passive: false });
  updateArrows();

  const fromHash = location.hash.replace("#", "");
  if (fromHash) showTab(fromHash, false);
}

/* ---------- v2.0 : taille du texte (A− / A / A+), mémorisée dans le navigateur ---------- */
const FONT_SCALES = [87.5, 100, 112.5, 125, 140];
const FONT_KEY = "obs2027.fontScale.v1";
function currentFontIdx() {
  let i = 1;
  try { const raw = localStorage.getItem(FONT_KEY); const v = Number(raw); if (raw !== null && Number.isInteger(v) && FONT_SCALES[v]) i = v; } catch (e) { /* navigation privée */ }
  return i;
}
function applyFontScale(i) {
  document.documentElement.style.fontSize = FONT_SCALES[i] + "%";
  const reset = document.getElementById("font-reset");
  if (reset) reset.title = `Taille normale (actuelle : ${FONT_SCALES[i]} %)`;
}
function setFontScale(step) {
  let i = step === 0 ? 1 : Math.min(FONT_SCALES.length - 1, Math.max(0, currentFontIdx() + step));
  try { localStorage.setItem(FONT_KEY, String(i)); } catch (e) { /* navigation privée */ }
  applyFontScale(i);
}
applyFontScale(currentFontIdx());

document.addEventListener("keydown", e => {
  if (e.key === "Escape") { closeModal(); closeCompModal(); hideHoverCard(); }
});

document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initCompassSliders();
  loadInitialData(onDataReady);
});

/* ---------- v2.3 : sondages détaillés par institut, duels de 2nd tour disponibles ---------- */
function shortInstitut(s) {
  const t = String(s || "");
  return t.startsWith("Moyenne") ? t.replace(/\s*\(.*$/, "") + " (24 nov.-3 déc. 2026)" : t;
}

function renderPollDetail(sel, silence) {
  const box = document.getElementById("polls-detail");
  if (!box) return;
  if (silence) { box.innerHTML = `<p>Masqué pendant le silence électoral.</p>`; return; }
  const rows = allCandidates().flatMap(c => (c.sondagesHistorique || []).map(s => ({ c, s })))
    .filter(x => !String(x.s.institut || "").startsWith("Moyenne"));
  const insts = [];
  rows.forEach(x => { const k = x.s.institut; if (!insts.some(i => i.k === k)) insts.push({ k, url: x.s.notice_commission_url, d: x.s.date_sondage }); });
  if (!insts.length) { box.innerHTML = `<p class="polls-untested">Aucun sondage détaillé dans la base.</p>`; return; }
  const cands = (sel.length ? sel : allCandidates()).filter(c => rows.some(x => x.c.id === c.id)).sort((a, b) => (b.poll || 0) - (a.poll || 0));
  const val = (c, k) => { const r = rows.find(x => x.c.id === c.id && x.s.institut === k); return r ? fmtNum(parseFloat(String(r.s.intention_tour_1_pct).replace(",", "."))) : "—"; };
  const head = k => k.replace(/\s*\(/, "<br><small>(").replace(/\)$/, ")</small>");
  box.innerHTML = `<table class="polls-table"><thead><tr><th>Candidat</th><th>Moyenne</th>${insts.map(i => `<th>${head(esc(i.k))}<br><a href="${safeUrl(i.url)}" target="_blank" rel="noopener">notice ↗</a></th>`).join("")}</tr></thead>
    <tbody>${cands.map(c => `<tr><td><span class="dot" style="background:${esc(c.color)}"></span>${esc(c.name)}</td><td><strong>${c.poll !== null ? fmtNum(c.poll) : "—"}</strong></td>${insts.map(i => `<td>${val(c, i.k)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

let T2_INIT = false;
function initT2Default() {
  if (T2_INIT) return;
  const polls = [...(APP_DATA.sondagesTour2 || [])].sort((a, b) => new Date(b.date_sondage || 0) - new Date(a.date_sondage || 0));
  const a = document.getElementById("t2-cand-a"), b = document.getElementById("t2-cand-b");
  if (!polls.length || !a || !b) return;
  T2_INIT = true;
  setTimeout(() => {
    if ([...a.options].some(o => o.value === polls[0].candidat_a_id)) { a.value = polls[0].candidat_a_id; b.value = polls[0].candidat_b_id; renderTour2Sim(); }
  }, 0);
}

function renderTour2Duels(cA, cB) {
  const box = document.getElementById("t2-duels");
  if (!box) return;
  const seen = new Map();
  (APP_DATA.sondagesTour2 || []).forEach(s => {
    const k = s.candidat_a_id + "|" + s.candidat_b_id;
    seen.set(k, (seen.get(k) || 0) + 1);
  });
  box.innerHTML = `<span class="t2-duels-lab">Duels testés :</span>` + [...seen.entries()].map(([k, n]) => {
    const [a, b] = k.split("|"); const ca = candById(a), cb = candById(b);
    if (!ca || !cb) return "";
    const on = (cA.id === a && cB.id === b) || (cA.id === b && cB.id === a);
    return `<button type="button" class="t2-duel ${on ? "active" : ""}" onclick="document.getElementById('t2-cand-a').value='${esc(a)}';document.getElementById('t2-cand-b').value='${esc(b)}';renderTour2Sim()">${esc(shortName(ca))} – ${esc(shortName(cb))} <small>(${n})</small></button>`;
  }).join("");
}
