/* ==========================================================================
   Observatoire Présidentielle 2027 — mobile.js
   Version : v2.1 (2026-12-08)

   Volets repliables pour gagner de la place, surtout sur smartphone :
     - en-tête (sous-titre, compte à rebours, taille du texte, actualiser) ;
     - menu des rubriques : bouton « ☰ » qui ouvre une liste verticale (≤ 720 px) ;
     - barre de sélection des candidats (pastilles et boutons) ;
     - chiffres clés ;
     - textes d'introduction des rubriques (« Lire la suite »).
   Sur petit écran, tout est replié par défaut. Un choix fait par
   l'utilisateur (déplier / replier) est mémorisé dans le navigateur.
   ========================================================================== */

const MOBILE_MQ = window.matchMedia("(max-width: 720px)");
const FOLD_KEY = "obs2027.folds.v1";

function readFolds() {
  try { return JSON.parse(localStorage.getItem(FOLD_KEY) || "{}") || {}; } catch (e) { return {}; }
}
function saveFold(name, open) {
  const f = readFolds(); f[name] = open;
  try { localStorage.setItem(FOLD_KEY, JSON.stringify(f)); } catch (e) { /* navigation privée */ }
}
/** Ouvert par défaut sur grand écran, replié sur smartphone, sauf choix mémorisé. */
function initialOpen(name) {
  const f = readFolds();
  return typeof f[name] === "boolean" ? f[name] : !MOBILE_MQ.matches;
}

/* ---------- En-tête ---------- */
function setHeaderOpen(open, remember) {
  const header = document.querySelector("header");
  const btn = document.getElementById("header-toggle");
  header.classList.toggle("header-collapsed", !open);
  btn.setAttribute("aria-expanded", open ? "true" : "false");
  btn.querySelector(".ht-label").textContent = open ? "Masquer" : "Infos";
  if (remember) saveFold("header", open);
}

/* ---------- Menu des rubriques (smartphone) ---------- */
function setNavMenuOpen(open) {
  const nav = document.querySelector("nav.main-nav");
  const btn = document.getElementById("nav-menu-btn");
  nav.classList.toggle("nav-open", open);
  btn.setAttribute("aria-expanded", open ? "true" : "false");
}
function syncNavMenuLabel() {
  const active = document.querySelector(".nav-tab.active");
  const label = document.getElementById("nav-menu-current");
  if (!active || !label) return;
  const clone = active.cloneNode(true);
  clone.querySelectorAll(".tab-badge").forEach(x => x.remove()); // les compteurs changent au chargement
  label.innerHTML = clone.innerHTML.trim(); // garde l'icône de l'onglet (contenu du site, pas de donnée externe)
}

/* ---------- Barre de sélection ---------- */
function setSelectionOpen(open, remember) {
  const bar = document.getElementById("selectionBar");
  const btn = document.getElementById("btnSelCollapse");
  bar.classList.toggle("sel-collapsed", !open);
  btn.textContent = open ? "▾" : "▸";
  btn.setAttribute("aria-expanded", open ? "true" : "false");
  btn.setAttribute("aria-label", open ? "Replier la barre de sélection" : "Déplier la barre de sélection");
  btn.title = btn.getAttribute("aria-label");
  if (remember) saveFold("selection", open);
}

/* ---------- Chiffres clés ---------- */
function setKpiOpen(open, remember) {
  const grid = document.getElementById("kpi-grid");
  const btn = document.getElementById("kpi-toggle");
  grid.classList.toggle("folded", !open);
  btn.setAttribute("aria-expanded", open ? "true" : "false");
  btn.querySelector(".fold-caret").textContent = open ? "▴" : "▾";
  if (remember) saveFold("kpi2", open);
}

/* ---------- Textes d'introduction : « Lire la suite » ---------- */
function enhanceDescriptions(root) {
  (root || document).querySelectorAll(".panel-desc:not([data-fold])").forEach(p => {
    p.dataset.fold = "1";
    // Les textes courts ne sont pas repliés
    if ((p.textContent || "").trim().length < 180) return;
    p.classList.add("desc-clamp");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "desc-more";
    btn.textContent = "Lire la suite ▾";
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", () => {
      const open = p.classList.toggle("desc-open");
      btn.textContent = open ? "Réduire ▴" : "Lire la suite ▾";
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    p.insertAdjacentElement("afterend", btn);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  // En-tête
  setHeaderOpen(initialOpen("header"), false);
  document.getElementById("header-toggle").addEventListener("click", () => {
    setHeaderOpen(document.querySelector("header").classList.contains("header-collapsed"), true);
  });

  // Menu
  const menuBtn = document.getElementById("nav-menu-btn");
  menuBtn.addEventListener("click", () => setNavMenuOpen(!document.querySelector("nav.main-nav").classList.contains("nav-open")));
  document.querySelectorAll(".nav-tab").forEach(b => b.addEventListener("click", () => {
    syncNavMenuLabel();
    if (MOBILE_MQ.matches) {
      setNavMenuOpen(false);
      const nav = document.querySelector("nav.main-nav");
      // On ramène le début de la rubrique juste sous le menu
      const top = nav.getBoundingClientRect().bottom + window.scrollY - nav.offsetHeight;
      if (window.scrollY > top) window.scrollTo({ top, behavior: "auto" });
    }
  }));
  document.addEventListener("click", e => {
    if (!e.target.closest("nav.main-nav")) setNavMenuOpen(false);
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") setNavMenuOpen(false); });
  syncNavMenuLabel();
  window.addEventListener("hashchange", () => setTimeout(syncNavMenuLabel, 0));

  // Sélection
  // v2.22 : repliée par défaut sur tous les écrans (une ligne), sauf si l'utilisateur l'a dépliée
  setSelectionOpen(readFolds().selection === true, false);
  document.getElementById("btnSelCollapse").addEventListener("click", () => {
    setSelectionOpen(document.getElementById("selectionBar").classList.contains("sel-collapsed"), true);
  });

  // Chiffres clés
  // v2.11 : replié par défaut (une ligne de résumé), sauf si l'utilisateur l'a ouvert
  setKpiOpen(readFolds().kpi2 === true, false);
  document.getElementById("kpi-toggle").addEventListener("click", () => {
    setKpiOpen(document.getElementById("kpi-grid").classList.contains("folded"), true);
  });

  // Textes d'introduction (y compris ceux ajoutés après le chargement des données)
  enhanceDescriptions(document);
  if (window.MutationObserver) {
    let t = null;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => enhanceDescriptions(document), 150); })
      .observe(document.querySelector(".container"), { childList: true, subtree: true });
  }

  // Passage portrait ↔ paysage : on referme le menu déroulant
  MOBILE_MQ.addEventListener?.("change", () => setNavMenuOpen(false));
});
