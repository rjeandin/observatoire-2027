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
  Q35: ["Stabiliser effectifs et salaires des enseignants", "Revaloriser les salaires des enseignants", "Revaloriser les salaires et recruter massivement des enseignants"]
};
function propLabel(q, idx) {
  const L = PROPOSITIONS[q.id];
  if (L && L.length === q.options.length && L[idx - 1]) return L[idx - 1];
  return `${q.intitule} : ${q.options[idx - 1] || ""}`;
}
