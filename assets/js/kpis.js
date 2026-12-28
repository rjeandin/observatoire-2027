/* =========================================================================
   v2.11 — Chiffres clés adaptés à chaque page
   Le bandeau « 📊 Chiffres clés » est replié par défaut : une ligne de résumé
   (vue mini) suffit ; un clic affiche les cartes. Son contenu dépend de l'onglet
   ouvert. L'accueil affiche toujours ses propres cartes (#home-kpis).
   ========================================================================= */
function kpiCard(label, value, sub, tip) {
  return `<div class="kpi-card"${tip ? tipAttr(esc(tip)) : ""}>
    <div class="kpi-label">${esc(label)}</div>
    <div class="kpi-value">${value}</div>
    <div class="kpi-sub">${sub || ""}</div></div>`;
}
const unitSpan = t => `<span class="kpi-unit">${esc(t)}</span>`;

function pageKpiSet(tab) {
  if (!APP_DATA) return null;
  const cands = allCandidates(), declared = cands.filter(c => isDeclared(c) && !isAnnounced(c)), retired = cands.filter(c => !isDeclared(c));
  const announced = cands.filter(isAnnounced);
  const silence = isElectoralSilenceActive();
  const leader = [...declared].filter(c => c.poll !== null).sort((a, b) => b.poll - a.poll)[0];
  const npos = typeof QBANK !== "undefined" ? QBANK.positions.length : 0;
  const nq = typeof QBANK !== "undefined" ? QBANK.questions.length : 0;
  const t1 = new Date(String(getConfigVal("date_tour_1") || "2027-04-11").slice(0, 10) + "T08:00:00");
  const jours = Math.max(0, Math.ceil((t1 - new Date()) / 86400e3));
  const news = cands.flatMap(c => c.polemiques.map(p => ({ ...p, c })));
  const allMarq = cands.flatMap(c => c.axes);
  const precise = allMarq.filter(a => isPreciseUrl(a.source_url)).length;
  const pctPrecise = allMarq.length ? Math.round((precise / allMarq.length) * 100) : 0;
  const leaderCard = kpiCard("En tête (sondages 1er tour)", silence ? "Masqué" : (leader ? fmtNum(leader.poll) + " %" : "—"),
    silence ? "Silence électoral actif" : (leader ? esc(leader.name) + " · " + esc(shortInstitut(leader.pollInstitut)) : ""),
    "Moyenne des derniers sondages publiés (une photographie, pas une prévision).");
  // v2.20 — contrôle d'exhaustivité : décompte de référence publié par la presse (onglet Configuration)
  const refN = parseInt(getConfigVal("candidats_recenses_presse"), 10);
  const refSrc = getConfigVal("candidats_recenses_presse_source") || "presse";
  const refDate = getConfigVal("candidats_recenses_presse_date");
  const refTxt = refN ? ` · ${esc(refSrc)} en recense ${refN}${refDate ? " au " + esc(formatDateFr(String(refDate).slice(0, 10))) : ""}` : "";
  const refTip = refN ? `Décompte de référence : ${refN} candidats déclarés selon ${refSrc}${refDate ? " (" + formatDateFr(String(refDate).slice(0, 10)) + ")" : ""}. `
    + (declared.length === refN ? "La base suit le même nombre de candidats."
      : `La base en suit ${declared.length} : l'écart vient de candidats dont la déclaration n'est pas confirmée par cette source, ou l'inverse. Les listes de la presse diffèrent entre elles ; seule la liste officielle du Conseil constitutionnel (mars 2027) fera foi.`) : "";
  const declCard = kpiCard("Candidats suivis", `${declared.length} ${unitSpan("déclarés")}`, `${announced.length ? `+ ${announced.length} candidature(s) annoncée(s), non officialisée(s) (${announced.map(c => esc(c.name)).join(", ")}) · ` : ""}+ ${retired.length} candidature(s) retirée(s)${refTxt}`, refTip);
  const sets = {
    accueil: () => ({
      mini: `${declared.length} déclarés · 1er tour J-${jours} · ${npos} positions sourcées`,
      cards: [declCard, kpiCard("Avant le 1er tour", `J-${jours}`, formatDateFr(t1.toISOString().slice(0, 10))), leaderCard,
        kpiCard("Positions sourcées", `${npos} ${unitSpan("citations")}`, `sur ${nq} questions · chacune avec son lien`, "Une position = une citation exacte d'un candidat (ou de son programme) avec le lien vers la source.")]
    }),
    choisir: () => {
      const nA = typeof QANSWERS !== "undefined" ? Object.keys(QANSWERS).length : 0;
      const nV = typeof RV !== "undefined" ? Object.keys(RV.pos || {}).length + Object.keys(RV.cand || {}).length + Object.keys(RV.prog || {}).length : 0;
      return { mini: `${nA} réponse(s) · ${nV} avis · ${npos} positions sourcées`,
        cards: [kpiCard("Mes réponses", `${nA} ${unitSpan("/ " + nq)}`, "questions répondues"), kpiCard("Mes avis", `${nV}`, "sur des candidats, propositions ou programmes"),
          kpiCard("Positions sourcées", `${npos}`, `comparées à vos réponses`), kpiCard("Candidats déclarés", `${declared.length}`, "comparés dans le classement")] };
    },
    candidats: () => {
      const withProg = cands.filter(c => c.programme && c.programme.titre_programme).length;
      return { mini: `${declared.length} déclarés · ${withProg} programmes · ${cands.reduce((s, c) => s + c.propositions.length, 0)} propositions`,
        cards: [declCard, kpiCard("Programmes", `${withProg}`, "avec un résumé et un lien"), kpiCard("Propositions recensées", `${cands.reduce((s, c) => s + c.propositions.length, 0)}`, "mesures phares avec leur source"), leaderCard] };
    },
    fiches: () => {
      const cover = declared.map(c => INDICATORS.filter(i => indPosition(c.id, i.qid)).length);
      const avg = cover.length ? cover.reduce((a, b) => a + b, 0) / cover.length : 0;
      return { mini: `${cands.length} fiches · ${fmtNum(avg)} / ${INDICATORS.length} marqueurs sourcés en moyenne`,
        cards: [kpiCard("Fiches", `${cands.length}`, "une par personnalité, lien partageable"), kpiCard("Grands marqueurs", `${fmtNum(avg)} ${unitSpan("/ " + INDICATORS.length)}`, "sourcés en moyenne par candidat déclaré"), kpiCard("Positions sourcées", `${npos}`, "citations avec lien")] };
    },
    positionnement: () => {
      const cov = typeof axesCoverage === "function" ? axesCoverage() : null;
      return { mini: `${typeof AXES !== "undefined" ? AXES.length : 0} axes · ${cov ? cov.pct + " % des cases candidat × axe documentées" : ""}`,
        cards: [kpiCard("Grands axes", `${typeof AXES !== "undefined" ? AXES.length : 0}`, "chacun défini par des questions précises"), cov ? kpiCard("Couverture", `${cov.pct} %`, `${cov.filled} cases candidat × axe sur ${cov.total} ont au moins une position sourcée`) : "", kpiCard("Positions utilisées", `${npos}`, "citations avec lien")] };
    },
    sondages: () => {
      const inst = new Set(declared.flatMap(c => c.sondagesHistorique.map(h => h.institut)).filter(Boolean));
      return { mini: silence ? "Sondages masqués (silence électoral)" : `${leader ? shortName(leader) + " en tête (" + fmtNum(leader.poll) + " %)" : ""} · ${(APP_DATA.sondagesTour2 || []).length} sondages de 2nd tour`,
        cards: [leaderCard, kpiCard("Instituts", `${inst.size}`, "dont le dernier sondage est retenu"), kpiCard("Sondages de 2nd tour", `${(APP_DATA.sondagesTour2 || []).length}`, "duels publiés dans la base"),
          (typeof parrCollecteOuverte === "function" && !parrCollecteOuverte()
            ? kpiCard("Parrainages", "Collecte non ouverte", "ouverture après le décret (au plus tard le 31/01/2027), clôture le 05/03/2027 à 18 h")
            : kpiCard("Parrainages validés", `${cands.reduce((s, c) => s + (c.parrainagesValides || 0), 0)}`, "publiés par le Conseil constitutionnel"))] };
    },
    budget: () => {
      const b = declared.filter(c => c.solde !== null);
      const d = declared.filter(c => c.dette2032 !== null).map(c => c.dette2032);
      return { mini: `${b.length} chiffrages · dette 2032 annoncée de ${d.length ? fmtNum(Math.min(...d)) : "—"} à ${d.length ? fmtNum(Math.max(...d)) : "—"} % du PIB`,
        cards: [kpiCard("Programmes chiffrés", `${b.length}`, `sur ${declared.length} candidats déclarés`), kpiCard("Dette 2032 annoncée", d.length ? `${fmtNum(Math.min(...d))}–${fmtNum(Math.max(...d))} %` : "—", "du PIB, selon les candidats"),
          kpiCard("Croissance de référence", `${fmtNum(benchVal("UE_CROISS", 1.2))} %`, "par an (Commission européenne / HCFP)")] };
    },
    juridique: () => {
      const eq = cands.reduce((s, c) => s + c.equipeCampagne.length, 0);
      const jur = cands.reduce((s, c) => s + c.juridique.length, 0);
      return { mini: `${eq} membres d'équipes · ${jur} information(s) judiciaire(s) ou CNCCFP`,
        cards: [kpiCard("Membres d'équipes", `${eq}`, "rôles dans les campagnes"), kpiCard("Informations judiciaires / CNCCFP", `${jur}`, "faits datés et sourcés"), kpiCard("Déclarations HATVP", `${cands.filter(c => c.hatvpUrl).length}`, "candidats avec un lien HATVP")] };
    },
    actualites: () => {
      const recent = news.filter(n => n.date && (new Date() - new Date(n.date)) / 86400e3 <= 30).length;
      const prec = news.filter(n => isPreciseUrl(n.source_url)).length;
      return { mini: `${news.length} entrées · ${recent} sur les 30 derniers jours`,
        cards: [kpiCard("Entrées indexées", `${news.length}`, "déclarations et articles"), kpiCard("30 derniers jours", `${recent}`, "nouvelles entrées"),
          kpiCard("Candidats couverts", `${new Set(news.map(n => n.c.id)).size}`, `sur ${cands.length}`), kpiCard("Sources précises", `${news.length ? Math.round(prec / news.length * 100) : 0} %`, "lien vers l'article (pas une page d'accueil)")] };
    },
    calendrier: () => ({ mini: `1er tour J-${jours}`, cards: [kpiCard("Avant le 1er tour", `J-${jours}`, formatDateFr(t1.toISOString().slice(0, 10)))] }),
    methodologie: () => ({ mini: `${pctPrecise} % de sources précises · ${allMarq.length} marqueurs · ${(APP_DATA.changelog || []).length} évolutions tracées`,
      cards: [kpiCard("Sources précises", `${pctPrecise} %`, `${precise} marqueurs sur ${allMarq.length} renvoient à un document précis`), kpiCard("Corpus documentaire", `${allMarq.length} ${unitSpan("marqueurs")}`, `${news.length} déclarations & articles indexés`),
        kpiCard("Évolutions tracées", `${(APP_DATA.changelog || []).length}`, "changements de position (onglet Changelog)"), kpiCard("Références", `${(APP_DATA.benchmarks || []).length}`, "indicateurs macroéconomiques publics")] })
  };
  const f = sets[tab];
  return f ? f() : null;
}

let KPI_TAB = "accueil";
function renderPageKpis(tab) {
  if (tab) KPI_TAB = tab;
  const set = pageKpiSet(KPI_TAB);
  const grid = document.getElementById("kpi-grid"), btn = document.getElementById("kpi-toggle"), mini = document.getElementById("kpi-mini");
  // Sur l'accueil, les cartes sont dans la page elle-même : pas de bandeau en double
  const show = !!set && KPI_TAB !== "accueil";
  if (btn) btn.hidden = !show;
  if (grid) { grid.hidden = !show; if (show) grid.innerHTML = set.cards.filter(Boolean).join(""); }
  if (mini && set) mini.textContent = "· " + set.mini;
  const home = document.getElementById("home-kpis");
  if (home) { const h = pageKpiSet("accueil"); if (h) home.innerHTML = `<div class="kpi-grid">${h.cards.join("")}</div>`; }
}
