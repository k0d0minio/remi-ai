import type { FlavourProfile } from "./schema";

/**
 * The flavour profiles of the start (REM-193, question M3 of the recipe plan):
 * everyday Belgian and French cooking, Mediterranean, and three mild world
 * profiles. A profile names foods as words. The compatibility gate reads each
 * ingredient of a recipe, so a word here never bypasses an exclusion.
 *
 * REMI drafted these values. The practitioner reads them with each skeleton
 * that names them, and verifies them with it (Jamie, 2026-12-01, Q3).
 *
 * Each spice is a CIQUAL food (REM-243). The word is what the patient reads,
 * and the compatibility gate reads it too, so it is a word of the gate's
 * lexicon. Two spices of the first draft have no CIQUAL food, so they name
 * the nearest one (REM-243, Q2): « garam masala doux » is « curry » (Curry,
 * poudre), and « paprika fumé doux » is « paprika » (Paprika, poudre). « paprika
 * doux » of the Mediterranean profile is « paprika »: « doux » is not a word
 * of the lexicon, and the gate refuses a word that it does not know.
 */
/** The CIQUAL code of each spice food (Ciqual 2025). */
const SPICE = {
  /** Curry, poudre */
  curry: "11005",
  /** Poivre noir, poudre */
  poivre: "11015",
  /** Cumin, graine */
  cumin: "11042",
  /** Noix de muscade */
  muscade: "11048",
  /** Paprika, poudre */
  paprika: "11049",
  /** Curcuma, poudre */
  curcuma: "11089",
} as const;

export const flavourProfiles: readonly FlavourProfile[] = [
  {
    key: "belge_quotidien",
    title: "Belge de tous les jours",
    description:
      "La cuisine familiale belge : douce, herbes du jardin, une pointe de moutarde.",
    aromatics: ["oignon", "échalote", "poireau"],
    herbs: ["persil", "ciboulette", "thym", "laurier"],
    spices: [
      { name: "noix de muscade", foodCode: SPICE.muscade },
      { name: "poivre", foodCode: SPICE.poivre },
    ],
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
    spices: [{ name: "poivre", foodCode: SPICE.poivre }],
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
    spices: [
      { name: "paprika", foodCode: SPICE.paprika },
      { name: "poivre", foodCode: SPICE.poivre },
    ],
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
    spices: [
      { name: "cumin", foodCode: SPICE.cumin },
      { name: "curcuma", foodCode: SPICE.curcuma },
      { name: "curry", foodCode: SPICE.curry },
    ],
    acids: ["citron vert"],
    fats: ["huile de colza"],
  },
  {
    key: "mexique_doux",
    title: "Mexique, version douce",
    description:
      "Les saveurs d'un chili sans piment fort : cumin, paprika, coriandre et citron vert.",
    aromatics: ["oignon", "poivron", "ail"],
    herbs: ["coriandre", "origan"],
    spices: [
      { name: "cumin", foodCode: SPICE.cumin },
      { name: "paprika", foodCode: SPICE.paprika },
    ],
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
    spices: [{ name: "poivre", foodCode: SPICE.poivre }],
    acids: ["vinaigre de riz", "citron vert"],
    fats: ["huile de colza"],
  },
];
