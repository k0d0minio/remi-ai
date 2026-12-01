import type { FlavourProfile } from "./schema";

/**
 * The flavour profiles of the start (REM-193, question M3 of the recipe plan):
 * everyday Belgian and French cooking, Mediterranean, and three mild world
 * profiles. A profile names foods as words. The compatibility gate reads each
 * ingredient of a recipe, so a word here never bypasses an exclusion.
 *
 * REMI drafted these values. The practitioner reads them with each skeleton
 * that names them, and verifies them with it (Jamie, 2026-12-01, Q3).
 */
export const flavourProfiles: readonly FlavourProfile[] = [
  {
    key: "belge_quotidien",
    title: "Belge de tous les jours",
    description:
      "La cuisine familiale belge : douce, herbes du jardin, une pointe de moutarde.",
    aromatics: ["oignon", "échalote", "poireau"],
    herbs: ["persil", "ciboulette", "thym", "laurier"],
    spices: ["noix de muscade", "poivre"],
    acids: ["vinaigre de cidre", "moutarde"],
    fats: ["huile de colza", "beurre"],
  },
  {
    key: "francais_quotidien",
    title: "Français de tous les jours",
    description:
      "La cuisine de bistrot à la maison : échalote, herbes fines, une touche de vin blanc ou de citron.",
    aromatics: ["échalote", "oignon", "ail"],
    herbs: ["persil", "estragon", "cerfeuil", "thym"],
    spices: ["poivre"],
    acids: ["citron", "vinaigre de vin"],
    fats: ["huile d'olive", "beurre"],
  },
  {
    key: "mediterraneen",
    title: "Méditerranéen",
    description:
      "Le soleil du sud : ail, tomate, basilic, origan, huile d'olive et citron.",
    aromatics: ["ail", "oignon", "tomate"],
    herbs: ["basilic", "origan", "romarin", "persil"],
    spices: ["paprika doux", "poivre"],
    acids: ["citron", "vinaigre balsamique"],
    fats: ["huile d'olive"],
  },
  {
    key: "inde_doux",
    title: "Inde, version douce",
    description:
      "Un curry parfumé et sans piquant : gingembre, cumin, curcuma, coriandre fraîche.",
    aromatics: ["oignon", "gingembre", "ail"],
    herbs: ["coriandre"],
    spices: ["cumin", "curcuma", "garam masala doux"],
    acids: ["citron vert"],
    fats: ["huile de colza"],
  },
  {
    key: "mexique_doux",
    title: "Mexique, version douce",
    description:
      "Les saveurs d'un chili sans piment fort : cumin, paprika fumé, coriandre et citron vert.",
    aromatics: ["oignon", "poivron", "ail"],
    herbs: ["coriandre", "origan"],
    spices: ["cumin", "paprika fumé doux"],
    acids: ["citron vert"],
    fats: ["huile de colza"],
  },
  {
    key: "asie_doux",
    title: "Asie de l'Est, version douce",
    description:
      "Un sauté léger et parfumé : gingembre, ciboule, coriandre et vinaigre de riz.",
    aromatics: ["gingembre", "ciboule", "ail"],
    herbs: ["coriandre", "ciboule"],
    spices: ["poivre"],
    acids: ["vinaigre de riz", "citron vert"],
    fats: ["huile de colza"],
  },
];
