/* =========================================================================
   v2.3 — Onglet « Calendrier & voter » + bandeau « Par où commencer ? »
   Contenu factuel, daté et sourcé (pas de données candidat : celles-ci
   restent dans la base Google Sheets). Mise à jour : 08/12/2026.
   ========================================================================= */

const CAL_UPDATED = "2026-12-26";
const LCP_DATES_2027 = "https://lcp.fr/actualites/presidentielle-2027-les-dates-de-l-election-avancees-aux-11-et-25-avril-annonce-l-elysee";
const F24_DATES_2027 = "https://www.france24.com/fr/france/20261225-pr%C3%A9sidentielle-2027-l-%C3%A9lection-avanc%C3%A9e-d-une-semaine-projet-d-attentat-contre-lfi-le-r%C3%A9cap-hebdo";

const WP_CANDIDATURES = "https://fr.wikipedia.org/wiki/Candidatures_%C3%A0_l%27%C3%A9lection_pr%C3%A9sidentielle_fran%C3%A7aise_de_2027";
const WP_ELECTION = "https://fr.wikipedia.org/wiki/%C3%89lection_pr%C3%A9sidentielle_fran%C3%A7aise_de_2027";
const SP_DATES = "https://www.service-public.gouv.fr/particuliers/actualites/A15053";
const SP_INSCRIPTION = "https://www.service-public.gouv.fr/particuliers/vosdroits/F1367";
const SP_PROCURATION = "https://www.service-public.gouv.fr/particuliers/vosdroits/F1604";
const SP_PROCHAINES = "https://www.service-public.gouv.fr/particuliers/vosdroits/F1939";
const PARRAINAGES_2027 = "https://blog.landot-avocats.net/2026/11/30/parrainages-2027-la-chasse-aux-500-signatures-est-ouverte-ou-presque-2/";
const ARCOM_2027 = "https://www.vie-publique.fr/en-bref/305421-presidentielle-2027-recommandations-arcom-sur-le-temps-de-par";

/* Étapes officielles (date ISO de fin si période) */
const CAL_EVENTS = [
  { d: "2026-07-01", t: "Premières dates du scrutin fixées en Conseil des ministres", x: "1er tour le 18 avril, 2nd tour le 2 mai 2027 (dates remplacées le 23 décembre).", src: SP_DATES },
  { d: "2026-12-13", from: "2026-12-10", t: "Vote des adhérents des Écologistes", x: "Sur la proposition de Marine Tondelier de retirer sa candidature après un accord avec LFI.", src: "https://www.lemonde.fr/election-presidentielle-2027/article/2026/12/01/marine-tondelier-ouvre-la-voie-a-son-retrait-de-la-presidentielle-de-2027_6816915_6205049.html", campagne: true },
  { d: "2026-12-23", t: "L'élection est avancée d'une semaine", x: "Annonce de l'Élysée : « le premier tour aura lieu le 11 avril et non plus le 18 » et « le second tour le 25 avril, et non plus le 2 mai » (LCP).", src: LCP_DATES_2027, key: true },
  { d: "2027-01-04", t: "Début de la période d'équité du temps de parole", x: "Recommandations de l'Arcom pour la radio, la télévision et désormais les grands créateurs de contenus.", src: ARCOM_2027 },
  { d: "2027-01-31", t: "Date limite du décret de convocation des électeurs", x: "Publication « jusqu'au 31 janvier, soit dix semaines avant la date du scrutin » (LCP). La collecte des parrainages commence le lendemain de sa publication.", src: LCP_DATES_2027 },
  { d: "2027-03-05", t: "Inscription sur les listes électorales : date limite", x: "La mairie doit recevoir la demande au plus tard le 6e vendredi avant le 1er tour (date calculée à partir de cette règle et du nouveau 1er tour du 11 avril). Vérifiez aussi le délai de la demande en ligne sur service-public.fr.", src: SP_INSCRIPTION, voter: true },
  { d: "2027-03-05", t: "Parrainages : date limite de réception (18 h)", x: "500 signatures d'élus d'au moins 30 départements ou collectivités, reçues par le Conseil constitutionnel (6e vendredi avant le 1er tour ; date reprise par la presse après le changement de calendrier).", src: F24_DATES_2027 },
  { d: "2027-03-16", t: "Équité étendue au temps d'antenne", x: "Deuxième phase des règles Arcom avant la campagne officielle (date fixée avant le changement de calendrier : elle peut évoluer).", src: ARCOM_2027 },
  { d: "2027-03-19", t: "Publication de la liste officielle des candidats", x: "Au plus tard le 4e vendredi avant le scrutin, après examen par le Conseil constitutionnel (date calculée à partir de cette règle).", src: PARRAINAGES_2027 },
  { d: "2027-03-29", t: "Ouverture de la campagne officielle", x: "Le deuxième lundi précédant le 1er tour (date calculée). Égalité stricte des temps de parole et d'antenne entre candidats.", src: ARCOM_2027 },
  { d: "2027-04-10", t: "1er tour dans plusieurs outre-mer", x: "Guadeloupe, Martinique, Guyane, Saint-Pierre-et-Miquelon, Saint-Barthélemy, Saint-Martin et Polynésie française votent le samedi.", src: F24_DATES_2027, voter: true },
  { d: "2027-04-11", t: "1er tour de l'élection présidentielle", x: "Silence électoral et interdiction de publier des sondages à partir de la veille à 0 h.", src: LCP_DATES_2027, voter: true, key: true },
  { d: "2027-04-24", t: "2nd tour dans plusieurs outre-mer", x: "Mêmes territoires que pour le 1er tour.", src: F24_DATES_2027, voter: true },
  { d: "2027-04-25", t: "2nd tour de l'élection présidentielle", x: "Entre les deux candidats arrivés en tête (sauf retrait).", src: LCP_DATES_2027, voter: true, key: true },
  { d: "2027-05-13", t: "Fin du mandat du président sortant (minuit)", x: "« le 13 mai prochain à minuit » (LCP).", src: LCP_DATES_2027 }
];

/* Où en est la campagne (faits datés, sources presse/encyclopédie) */
const CAMPAGNE = {
  designations: [
    { d: "2026-04-19", t: "Bruno Retailleau désigné candidat des Républicains par un vote des adhérents.", src: WP_ELECTION },
    { d: "2026-10-11", t: "Raphaël Glucksmann remporte la primaire du pôle socialiste (PS, Place publique, GRS) dès le premier tour.", src: "https://www.liberation.fr/politique/elections/resultats-de-la-primaire-socialiste-raphael-glucksmann-elu-des-le-premier-tour-et-propulse-vers-la-presidentielle-20261011_HSXHVD45NJFOHG7JCKCGCYDVDY/" },
    { d: "2026-10-28", t: "Gabriel Attal appelle à une « grande primaire des démocrates » ; Bruno Retailleau se dit ouvert à une primaire si Édouard Philippe y participe.", src: "https://www.bfmtv.com/politique/les-republicains/presidentielle-2027-favorable-a-une-primaire-bruno-retailleau-estime-qu-elle-ne-sert-a-rien-si-edouard-philippe-n-y-participe-pas_AN-202610280400.html" },
    { d: "2026-11-17", t: "Projet de primaire de la droite et du centre évoqué par les équipes Retailleau, Lisnard et Attal : date et participants non arrêtés.", src: "https://www.la-croix.com/politique/presidentielle-2027-ce-que-l-on-sait-du-projet-de-primaire-de-la-droite-et-du-centre-20261117" },
    { d: "2026-11-30", t: "Marine Tondelier propose de retirer sa candidature après un accord avec LFI ; vote des adhérents écologistes du 10 au 13 décembre.", src: "https://www.lemonde.fr/election-presidentielle-2027/article/2026/12/01/marine-tondelier-ouvre-la-voie-a-son-retrait-de-la-presidentielle-de-2027_6816915_6205049.html" }
  ],
  debats: [
    { d: "2026-08-27", t: "LCI · Rencontre des entrepreneurs (MEDEF) — économie", who: "Attal, Glucksmann, Le Pen, Mélenchon, Philippe, Retailleau, Tondelier" },
    { d: "2026-11-16", t: "TF1-LCI · Restos du Cœur — précarité et pauvreté", who: "Attal, Glucksmann, Le Pen, Mélenchon, Retailleau (Philippe invité, absent)" },
    { d: "2026-12-04", t: "BFMTV · sommet Artefact « Adopt AI »", who: "Attal, Glucksmann, Le Pen, Philippe, Retailleau (Mélenchon et Lisnard invités, absents)" }
  ],
  retraits: [
    { d: "2026-07-07", t: "Benjamin Lucas-Lundy (Génération·s) — soutient Jean-Luc Mélenchon" },
    { d: "2026-07-11", t: "Clémentine Autain (L'Après) — soutient Jean-Luc Mélenchon" },
    { d: "2026-09-09", t: "Lydie Massard (UDB)" },
    { d: "2026-11-21", t: "François Ruffin (Debout !)" },
    { d: "2026-12-03", t: "Karim Bouamrane (maire de Saint-Ouen) — soutient Raphaël Glucksmann" },
    { d: "2026-12-13", t: "Marine Tondelier (Les Écologistes) — soutient Jean-Luc Mélenchon" }
  ],
  pressentis: ["Jean-Noël Barrot (MoDem)", "Aurore Bergé (Renaissance)", "Thierry Breton (divers droite)", "Bernard Cazeneuve (La Convention)", "François Hollande (PS)", "Matthieu Pigasse (sans étiquette)", "Philippe de Villiers (droite souverainiste)"]
};

function calDaysTo(iso) {
  const t = new Date(iso + "T00:00:00");
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((t - now) / 864e5);
}

function calDateLabel(e) {
  return e.from ? `du ${formatDateFr(e.from)} au ${formatDateFr(e.d)}` : formatDateFr(e.d);
}

function calSrc(url, label = "source") {
  return url ? `<a href="${safeUrl(url)}" target="_blank" rel="noopener">${label} ↗</a>` : "";
}

function renderCalendrier() {
  const box = document.getElementById("cal-timeline");
  if (!box) return;
  const next = CAL_EVENTS.find(e => calDaysTo(e.d) >= 0);
  const T1 = String(getConfigVal("date_tour_1") || "2027-04-11").slice(0, 10), T2 = String(getConfigVal("date_tour_2") || "2027-04-25").slice(0, 10);
  const t1 = calDaysTo(T1);
  const insc = calDaysTo("2027-03-05");
  const longFr = iso => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  document.getElementById("cal-countdown").innerHTML = `
    <div class="cal-count"><span class="cal-count-n">${t1 >= 0 ? "J-" + t1 : "—"}</span><span>avant le 1er tour<br><small>${longFr(T1)}</small></span></div>
    <div class="cal-count"><span class="cal-count-n">${insc >= 0 ? "J-" + insc : "Clos"}</span><span>pour s'inscrire sur les listes<br><small>au plus tard le vendredi 5 mars 2027</small></span></div>
    <div class="cal-count"><span class="cal-count-n">${calDaysTo(T2) >= 0 ? "J-" + calDaysTo(T2) : "—"}</span><span>avant le 2nd tour<br><small>${longFr(T2)}</small></span></div>`;

  box.innerHTML = CAL_EVENTS.map(e => {
    const n = calDaysTo(e.d);
    const past = n < 0;
    const cls = ["cal-item", past ? "past" : "", e === next ? "next" : "", e.key ? "key" : "", e.voter ? "voter" : ""].join(" ");
    return `<li class="${cls}">
      <div class="cal-date">${calDateLabel(e)}<small>${past ? "passé" : n === 0 ? "aujourd'hui" : "dans " + n + " j"}</small></div>
      <div class="cal-body"><strong>${esc(e.t)}</strong>${e.voter ? ' <span class="badge badge-ok">électeurs</span>' : ""}
        <p>${esc(e.x)} ${calSrc(e.src)}</p></div>
    </li>`;
  }).join("");

  const li = arr => arr.map(x => `<li><span class="cal-mini-date">${formatDateFr(x.d)}</span> ${esc(x.t)}${x.who ? `<br><small>${esc(x.who)}</small>` : ""} ${calSrc(x.src)}</li>`).join("");
  document.getElementById("cal-designations").innerHTML = li(CAMPAGNE.designations);
  document.getElementById("cal-debats").innerHTML = li(CAMPAGNE.debats);
  document.getElementById("cal-retraits").innerHTML = li(CAMPAGNE.retraits);
  document.getElementById("cal-pressentis").innerHTML = CAMPAGNE.pressentis.map(p => `<span class="cal-chip">${esc(p)}</span>`).join("");
  const nDecl = allCandidates().filter(isDeclared).length;
  const el = document.getElementById("cal-ndecl");
  if (el) el.textContent = nDecl;
}

/* ---------- Bandeau « Par où commencer ? » ---------- */
const GUIDE_KEY = "obs2027.guide.hidden.v1";

/* v2.11 : « questions » et « revue » sont deux volets de l'onglet « Mon choix » */
const CHOIX_ALIAS = { questions: "trouver", revue: "departager" };
let CHOIX_PANE = (() => { try { return localStorage.getItem("obs2027.choix.v1") === "departager" ? "departager" : "trouver"; } catch (e) { return "trouver"; } })();
function setChoix(pane, noScroll) {
  CHOIX_PANE = pane === "departager" ? "departager" : "trouver";
  try { localStorage.setItem("obs2027.choix.v1", CHOIX_PANE); } catch (e) { /* */ }
  document.querySelectorAll(".choix-pane").forEach(el => { el.hidden = el.id !== "choix-" + CHOIX_PANE; });
  document.querySelectorAll(".choix-step[data-pane]").forEach(b => { const on = b.dataset.pane === CHOIX_PANE; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
  if (CHOIX_PANE === "departager" && typeof renderRevue === "function") renderRevue();
  updateChoixCounts();
  if (!noScroll) document.getElementById("panel-choisir")?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function updateChoixCounts() {
  const n1 = document.getElementById("choix-n1"), n2 = document.getElementById("choix-n2");
  try {
    if (n1 && typeof QANSWERS !== "undefined" && typeof QBANK !== "undefined") {
      const n = Object.keys(QANSWERS).filter(k => QBANK.questions.some(q => q.id === k)).length;
      n1.textContent = n ? `${n} réponse(s) donnée(s)` : "questions sur les sujets, sans les noms";
    }
    if (n2 && typeof RV !== "undefined") {
      const n = Object.keys(RV.pos || {}).length + Object.keys(RV.cand || {}).length + Object.keys(RV.prog || {}).length;
      n2.textContent = n ? `${n} avis donné(s)` : "fiche par fiche, votre podium";
    }
  } catch (e) { /* données pas encore chargées */ }
}
function goTab(tab) {
  if (CHOIX_ALIAS[tab]) { setChoix(CHOIX_ALIAS[tab], true); tab = "choisir"; }
  document.querySelector(`.nav-tab[data-tab="${tab}"]`)?.click();
  document.getElementById("panel-" + tab)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function guidePath(p) {
  if (p === "decouvrir") {
    if (typeof setQuestionMode === "function") setQuestionMode("perso");
    goTab("questions");
  } else if (p === "hesiter") {
    if (typeof rvSetScope === "function") rvSetScope("selection");
    goTab("revue");
    const bar = document.getElementById("selectionBar");
    bar?.classList.add("pulse"); setTimeout(() => bar?.classList.remove("pulse"), 2400);
  } else if (p === "decide") {
    goTab("fiches");
  } else if (p === "voter") {
    goTab("calendrier");
  }
}

function toggleGuide(hide) {
  const g = document.getElementById("guide-band");
  if (!g) return;
  const h = hide === undefined ? !g.classList.contains("hidden") : hide;
  g.classList.toggle("hidden", h);
  const ro = document.getElementById("guide-reopen"); if (ro) ro.hidden = !h;
  try { localStorage.setItem(GUIDE_KEY, h ? "1" : "0"); } catch (e) { /* navigation privée */ }
}

document.addEventListener("DOMContentLoaded", () => {
  let h = false;
  try { h = localStorage.getItem(GUIDE_KEY) === "1"; } catch (e) { /* */ }
  // v2.11 : le bandeau est sur l'accueil uniquement, il n'est plus masquable
  try { localStorage.removeItem(GUIDE_KEY); } catch (e) { /* */ }
  setChoix(CHOIX_PANE, true);
});
