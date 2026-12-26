/* =========================================================================
   v2.6 — Propositions ciblées : chaque option d'une question de la banque est
   reformulée en UNE proposition autonome (« Sortir de l'euro »…).
   Ce n'est qu'une reformulation des options de l'onglet Questions : l'ordre
   des options reste celui de la base, c'est une graduation d'intensité
   (de la 1re à la dernière option). Si le nombre d'options d'une question
   change dans la base, on revient à « intitulé : option ».
   ========================================================================= */
const PROPOSITIONS = {
  Q01: ["Réduire ou supprimer l'IFI", "Conserver l'IFI tel quel", "Rétablir l'ISF", "Rétablir l'ISF et créer un impôt minimum sur les très grandes fortunes"],
  Q02: ["Garder les taux de TVA actuels sur l'énergie", "Baisser la TVA sur certains produits énergétiques", "Baisser la TVA sur toute l'énergie au taux réduit"],
  Q03: ["Baisser les dépenses publiques en valeur", "Stabiliser les dépenses publiques en volume", "Augmenter modérément les dépenses publiques", "Augmenter fortement les dépenses publiques"],
  Q04: ["Smic : seulement la revalorisation automatique légale", "Smic : un coup de pouce modéré", "Smic : une hausse forte et rapide"],
  Q05: ["Supprimer ou assouplir fortement les 35 heures", "Garder les 35 heures", "Passer aux 32 heures"],
  Q06: ["Privatiser davantage d'entreprises stratégiques", "Garder la place actuelle de l'État dans les entreprises stratégiques", "Nationaliser ou renationaliser des entreprises stratégiques"],
  Q07: ["Retraite à 60 ans", "Retraite à 62 ans", "Retraite à 64 ans", "Retraite à 65 ans ou plus"],
  Q08: ["Financer les retraites uniquement par répartition", "Ajouter une part de capitalisation aux retraites"],
  Q09: ["Garder les conditions actuelles d'accès des étrangers en situation régulière aux aides non contributives", "Allonger la durée de résidence ou de travail exigée des étrangers pour ces aides", "Réserver ces aides aux Français"],
  Q10: ["Durcir les règles d'indemnisation du chômage", "Garder les règles actuelles du chômage", "Améliorer l'indemnisation du chômage"],
  Q11: ["Conditionner davantage le RSA à une activité", "Garder le RSA tel quel", "Augmenter le RSA ou créer un revenu universel"],
  Q12: ["Sortir progressivement du nucléaire", "Garder le parc nucléaire sans nouveaux réacteurs", "Construire de nouveaux réacteurs nucléaires"],
  Q13: ["Geler ou arrêter les nouveaux projets éoliens", "Garder le rythme actuel de l'éolien", "Accélérer l'éolien (terrestre et en mer)"],
  Q14: ["Remettre en cause les objectifs climatiques européens", "Garder les objectifs climatiques européens", "Renforcer ou accélérer les objectifs climatiques européens"],
  Q15: ["Abroger la fin des voitures thermiques neuves en 2035", "Assouplir ou reporter la fin des voitures thermiques neuves", "Garder la fin des voitures thermiques neuves en 2035"],
  Q16: ["Ne pas instaurer de peines planchers", "Peines planchers pour certains délits ou en récidive", "Généraliser les peines planchers"],
  Q17: ["Privilégier les peines alternatives plutôt que de nouvelles places de prison", "Poursuivre le programme de construction de prisons en cours", "Augmenter fortement le nombre de places de prison"],
  Q18: ["Garder l'atténuation de responsabilité pour les mineurs", "Élargir les exceptions à l'atténuation dès 16 ans", "Abaisser l'âge de la majorité pénale"],
  Q19: ["Délivrer plus de titres de séjour ou les faciliter", "Stabiliser le nombre de titres de séjour", "Réduire le nombre de titres de séjour", "Réduire fortement les titres de séjour (quotas ou moratoire)"],
  Q20: ["Garder le droit du sol", "Restreindre le droit du sol", "Supprimer le droit du sol"],
  Q21: ["Garder ou élargir l'aide médicale d'État (AME)", "Réduire le panier de soins de l'AME", "Supprimer l'AME (aide d'urgence à la place)"],
  Q22: ["Garder les règles actuelles du regroupement familial", "Durcir les conditions du regroupement familial", "Suspendre ou supprimer le regroupement familial"],
  Q23: ["Sortir de l'Union européenne", "Rester dans l'UE en reprenant des compétences nationales", "Rester dans l'UE sans changer la relation actuelle", "Rester dans l'UE avec davantage d'intégration européenne"],
  Q24: ["Faire primer la Constitution française sur le droit européen", "Garder le rapport actuel entre droit européen et droit national"],
  Q25: ["Sortir de l'euro", "Rester dans l'euro"],
  Q26: ["Quitter l'OTAN", "Quitter seulement le commandement intégré de l'OTAN", "Rester dans l'OTAN"],
  Q27: ["Arrêter le soutien militaire à l'Ukraine", "Maintenir le soutien militaire à l'Ukraine", "Accroître le soutien militaire à l'Ukraine"],
  Q28: ["Réduire le budget de la défense", "Suivre la trajectoire votée du budget de la défense", "Augmenter le budget de la défense au-delà de la trajectoire votée"],
  Q29: ["Ne pas instaurer de référendum d'initiative citoyenne (RIC)", "Instaurer un RIC sous conditions", "Instaurer un RIC en toutes matières"],
  Q30: ["Garder le scrutin majoritaire aux législatives", "Introduire une part de proportionnelle aux législatives", "Passer à la proportionnelle intégrale aux législatives"],
  Q31: ["Garder la Ve République", "Réviser la Constitution sur des points ciblés", "Passer à une VIe République"],
  Q32: ["Ne pas légaliser l'aide active à mourir", "Légaliser l'aide active à mourir dans un cadre strict"],
  Q33: ["Garder la liberté d'installation des médecins", "Inciter financièrement les médecins à s'installer dans les déserts médicaux", "Réguler l'installation des médecins"],
  Q34: ["Ne pas instaurer de tenue unique à l'école", "Expérimenter la tenue unique à l'école", "Généraliser la tenue unique à l'école"],
  Q35: ["Stabiliser effectifs et salaires des enseignants", "Revaloriser les salaires des enseignants", "Revaloriser les salaires et recruter massivement des enseignants"],
  Q49: ["Privilégier les peines alternatives à la prison (TIG, justice restaurative)", "Poursuivre la politique pénale actuelle", "Durcir la réponse pénale (peines planchers, nouvelles places de prison)"],
  Q50: ["Réduire nettement le nombre de fonctionnaires", "Stabiliser le nombre de fonctionnaires", "Recruter davantage de fonctionnaires"],
  Q51: ["Augmenter le salaire net en baissant cotisations ou CSG", "Augmenter les salaires bruts (indexation, négociations)"],
  Q52: ["Supprimer l'encadrement des loyers", "Laisser les communes choisir d'encadrer les loyers", "Étendre l'encadrement des loyers ou les bloquer"],
  Q53: ["Supprimer ou assouplir les quotas de logements sociaux (SRU)", "Garder les quotas actuels de logements sociaux", "Relever les quotas de logements sociaux ou durcir les sanctions"],
  Q54: ["Pas de service national obligatoire", "Renforcer le service volontaire", "Rétablir un service national obligatoire (militaire ou civil)"]
};
function propLabel(q, idx) {
  const L = PROPOSITIONS[q.id];
  if (L && L.length === q.options.length && L[idx - 1]) return L[idx - 1];
  return `${q.intitule} : ${q.options[idx - 1] || ""}`;
}

/* =========================================================================
   v2.9 — Sens des propositions : les options d'une question sont regroupées
   par SENS par rapport à la situation actuelle (ex. retraite : partir plus
   tôt / 64 ans / partir plus tard). « 65 ans » et « 65 ans ou plus » tombent
   dans « partir plus tard ». Le mode rapide du questionnaire, la revue et
   les mini-fiches raisonnent sur ces sens ; le détail exact reste affiché.
   Une question absente d'ici : chaque option est son propre sens.
   ========================================================================= */
const DIRECTIONS = {
  Q01: [{ s: "Alléger", l: "Alléger l'imposition du patrimoine (IFI réduit ou supprimé)", i: [1] }, { s: "Garder l'IFI", l: "Garder l'IFI tel quel", i: [2] }, { s: "Alourdir (ISF…)", l: "Alourdir l'imposition du patrimoine (rétablir l'ISF, impôt minimum…)", i: [3, 4] }],
  Q02: [{ s: "Garder", l: "Garder la TVA actuelle sur l'énergie", i: [1] }, { s: "Baisser", l: "Baisser la TVA sur l'énergie (ciblée ou générale)", i: [2, 3] }],
  Q03: [{ s: "Baisser", l: "Baisser les dépenses publiques", i: [1] }, { s: "Stabiliser", l: "Stabiliser les dépenses publiques", i: [2] }, { s: "Augmenter", l: "Augmenter les dépenses publiques", i: [3, 4] }],
  Q04: [{ s: "Règle légale", l: "Smic : s'en tenir à la revalorisation légale", i: [1] }, { s: "Augmenter", l: "Augmenter le Smic au-delà de la règle légale", i: [2, 3] }],
  Q07: [{ s: "Plus tôt", l: "Partir plus tôt à la retraite (60 ou 62 ans)", i: [1, 2] }, { s: "64 ans", l: "Âge légal à 64 ans", i: [3] }, { s: "Plus tard", l: "Partir plus tard à la retraite (65 ans ou plus)", i: [4] }],
  Q09: [{ s: "Garder", l: "Garder les conditions actuelles d'accès des étrangers aux aides", i: [1] }, { s: "Restreindre", l: "Restreindre l'accès des étrangers aux aides non contributives", i: [2, 3] }],
  Q15: [{ s: "Revenir dessus", l: "Revenir sur la fin des voitures thermiques en 2035 (abroger, assouplir ou reporter)", i: [1, 2] }, { s: "Maintenir", l: "Maintenir la fin des voitures thermiques neuves en 2035", i: [3] }],
  Q16: [{ s: "Contre", l: "Ne pas instaurer de peines planchers", i: [1] }, { s: "Pour", l: "Instaurer des peines planchers (ciblées ou générales)", i: [2, 3] }],
  Q18: [{ s: "Garder", l: "Garder l'atténuation de responsabilité des mineurs", i: [1] }, { s: "Durcir", l: "Durcir la justice des mineurs", i: [2, 3] }],
  Q19: [{ s: "Plus", l: "Délivrer plus de titres de séjour", i: [1] }, { s: "Stabiliser", l: "Stabiliser le nombre de titres de séjour", i: [2] }, { s: "Moins", l: "Réduire le nombre de titres de séjour", i: [3, 4] }],
  Q20: [{ s: "Maintenir", l: "Maintenir le droit du sol", i: [1] }, { s: "Restreindre / supprimer", l: "Restreindre ou supprimer le droit du sol", i: [2, 3] }],
  Q21: [{ s: "Maintenir", l: "Maintenir ou élargir l'AME", i: [1] }, { s: "Réduire / supprimer", l: "Réduire ou supprimer l'AME", i: [2, 3] }],
  Q22: [{ s: "Maintenir", l: "Garder les règles du regroupement familial", i: [1] }, { s: "Durcir / suspendre", l: "Durcir, suspendre ou supprimer le regroupement familial", i: [2, 3] }],
  Q23: [{ s: "Moins d'UE", l: "Moins d'Union européenne (en sortir ou reprendre des compétences)", i: [1, 2] }, { s: "Statu quo", l: "Garder la relation actuelle avec l'UE", i: [3] }, { s: "Plus d'UE", l: "Plus d'intégration européenne", i: [4] }],
  Q26: [{ s: "S'éloigner", l: "S'éloigner de l'OTAN (la quitter ou quitter son commandement intégré)", i: [1, 2] }, { s: "Rester", l: "Rester dans l'OTAN", i: [3] }],
  Q29: [{ s: "Contre", l: "Ne pas instaurer de RIC", i: [1] }, { s: "Pour", l: "Instaurer un RIC (sous conditions ou en toutes matières)", i: [2, 3] }],
  Q30: [{ s: "Majoritaire", l: "Garder le scrutin majoritaire", i: [1] }, { s: "Proportionnelle", l: "Introduire de la proportionnelle (partielle ou intégrale)", i: [2, 3] }],
  Q34: [{ s: "Contre", l: "Pas de tenue unique à l'école", i: [1] }, { s: "Pour", l: "Tenue unique à l'école (expérimenter ou généraliser)", i: [2, 3] }],
  Q38: [{ s: "Revenir dessus", l: "Revenir sur le Pacte vert (l'abroger, le suspendre ou l'alléger)", i: [1, 2] }, { s: "Maintenir", l: "Maintenir le Pacte vert", i: [3] }, { s: "Renforcer", l: "Renforcer le Pacte vert", i: [4] }]
};
/** Sens d'une question : groupes valides (couvrant toutes les options) ou une option par sens. */
function qUnits(q) {
  const D = DIRECTIONS[q.id], n = q.options.length;
  const ok = D && D.flatMap(g => g.i).sort((a, b) => a - b).join(",") === Array.from({ length: n }, (_, k) => k + 1).join(",");
  if (ok) return D.map(g => ({ short: g.s, label: g.l, idxs: g.i, dir: true }));
  return q.options.map((o, k) => ({ short: o, label: propLabel(q, k + 1), idxs: [k + 1], dir: false }));
}
function qHasDir(q) { return qUnits(q)[0].dir; }
function qUnitOf(q, idx) { return qUnits(q).findIndex(u => u.idxs.includes(idx)) + 1; }
function qUnitKey(q, u) { return qHasDir(q) ? "g" + u : String(u); }
/** Réponse au questionnaire : { idx } (option exacte) ou { g } (sens). */
function answerUnit(q, a) { if (!a) return 0; if (a.g) return a.g; return a.idx ? qUnitOf(q, a.idx) : 0; }
function isAnswered(a) { return !!(a && (a.idx || a.g)); }
function answerLabel(q, a) { return a.g ? qUnits(q)[a.g - 1]?.label || "" : q.options[a.idx - 1] || ""; }
/** Accord réponse / position : au niveau du sens si l'on a répondu par sens, sinon option par option. */
function matchAgree(q, a, p) {
  if (a.g) { const U = qUnits(q).length; return U > 1 ? 1 - Math.abs(a.g - qUnitOf(q, p.idx)) / (U - 1) : 1; }
  return 1 - Math.abs(a.idx - p.idx) / (q.options.length - 1);
}
