import type { Skeleton } from "./schema";

/**
 * The first three dish skeletons (REM-193). Jamie chose the three dishes on
 * 2026-12-01 (Q2): a pan of vegetables, legume and grain; a meal soup; an
 * omelette or frittata.
 *
 * REMI drafted the values. Each skeleton is « non vérifié » until the
 * practitioner reads it in the console and marks it « vérifié ». A change of
 * a value here removes that mark: the mark holds the fingerprint of what the
 * practitioner read (`db/services/recipe-skeletons`).
 *
 * The grams are for one portion. A step writes a slot as `{key}`.
 */
export const skeletons: readonly Skeleton[] = [
  {
    key: "poelee_legumineuse_cereale",
    title: "Poêlée de légumes, légumineuse et céréale",
    description:
      "Des légumes poêlés, une légumineuse et une céréale dans un seul plat. Simple à varier avec les saisons et les profils de saveur.",
    meals: ["lunch", "dinner"],
    orientations: ["complete_balanced", "light_plant", "carb_leaning", "free"],
    slots: [
      {
        key: "legumineuse",
        label: "Légumineuse cuite",
        role: "protein",
        minGrams: 80,
        maxGrams: 150,
        required: true,
        examples: ["pois chiches", "lentilles vertes", "haricots rouges"],
      },
      {
        key: "cereale",
        label: "Céréale cuite",
        role: "starch",
        minGrams: 100,
        maxGrams: 180,
        required: true,
        examples: ["riz complet", "quinoa", "boulgour"],
      },
      {
        key: "legumes",
        label: "Légumes",
        role: "vegetable",
        minGrams: 150,
        maxGrams: 250,
        required: true,
        examples: ["courgette", "poivron", "carotte", "épinards"],
      },
      {
        key: "matiere_grasse",
        label: "Matière grasse",
        role: "fat",
        minGrams: 5,
        maxGrams: 12,
        required: true,
        examples: ["huile d'olive", "huile de colza"],
      },
      {
        key: "aromates",
        label: "Aromates",
        role: "aromatic",
        minGrams: 10,
        maxGrams: 40,
        required: false,
        examples: ["oignon", "ail", "gingembre"],
      },
      {
        key: "herbes",
        label: "Herbes ou épices",
        role: "herb_spice",
        minGrams: 1,
        maxGrams: 5,
        required: false,
        examples: ["persil", "coriandre", "cumin"],
      },
      {
        key: "acide",
        label: "Acide",
        role: "acid",
        minGrams: 3,
        maxGrams: 15,
        required: false,
        examples: ["citron", "vinaigre de cidre"],
      },
    ],
    ratios: [
      {
        slot: "legumes",
        per: "cereale",
        min: 1,
        max: 2.5,
        note: "Au moins autant de légumes que de céréale : le plat reste léger et riche en fibres.",
      },
    ],
    profiles: [
      "mediterraneen",
      "inde_doux",
      "mexique_doux",
      "asie_doux",
      "francais_quotidien",
    ],
    notForBeginners: false,
    variants: [
      {
        level: 1,
        steps: [
          {
            text: "Rincer et égoutter {legumineuse} en conserve.",
            technique: "rinse",
            minutes: { min: 1, max: 2 },
            temperatureC: null,
          },
          {
            text: "Chauffer {matiere_grasse} dans une grande poêle. Ajouter {legumes} surgelés et {aromates}, puis cuire en remuant.",
            technique: "heat_ready",
            minutes: { min: 8, max: 10 },
            temperatureC: null,
          },
          {
            text: "Ajouter {legumineuse}, {cereale} précuite et les épices du profil. Chauffer en remuant.",
            technique: "heat_ready",
            minutes: { min: 3, max: 5 },
            temperatureC: null,
          },
          {
            text: "Assaisonner avec {acide} et {herbes}, puis servir.",
            technique: "season",
            minutes: { min: 1, max: 2 },
            temperatureC: null,
          },
        ],
      },
      {
        level: 2,
        steps: [
          {
            text: "Couper {legumes} en dés réguliers. Émincer {aromates}.",
            technique: "dice",
            minutes: { min: 8, max: 12 },
            temperatureC: null,
          },
          {
            text: "Cuire {cereale} dans l'eau bouillante, selon le temps du paquet.",
            technique: "boil",
            minutes: { min: 10, max: 20 },
            temperatureC: null,
          },
          {
            text: "Pendant ce temps, faire revenir {aromates} dans {matiere_grasse}, puis ajouter {legumes}.",
            technique: "two_at_once",
            minutes: { min: 8, max: 12 },
            temperatureC: null,
          },
          {
            text: "Ajouter {legumineuse} rincée et les épices du profil. Faire revenir encore un peu.",
            technique: "saute",
            minutes: { min: 3, max: 5 },
            temperatureC: null,
          },
          {
            text: "Servir sur {cereale}, avec {acide} et {herbes}.",
            technique: "season",
            minutes: { min: 1, max: 2 },
            temperatureC: null,
          },
        ],
      },
      {
        level: 3,
        steps: [
          {
            text: "Couper {legumes} en dés réguliers. Ciseler finement {aromates} et {herbes}.",
            technique: "fine_cut",
            minutes: { min: 10, max: 15 },
            temperatureC: null,
          },
          {
            text: "Cuire {cereale} dans l'eau bouillante, selon le temps du paquet.",
            technique: "boil",
            minutes: { min: 10, max: 20 },
            temperatureC: null,
          },
          {
            text: "Torréfier à sec les épices entières du profil, sans les brûler.",
            technique: "toast_spices",
            minutes: { min: 1, max: 2 },
            temperatureC: null,
          },
          {
            text: "Ajouter {matiere_grasse} et {aromates}, puis {legumes}. Faire revenir en gardant les légumes croquants.",
            technique: "saute",
            minutes: { min: 6, max: 10 },
            temperatureC: null,
          },
          {
            text: "Ajouter {legumineuse} rincée. Servir sur {cereale}, avec {acide} et {herbes}.",
            technique: "season",
            minutes: { min: 2, max: 4 },
            temperatureC: null,
          },
        ],
      },
    ],
  },
  {
    key: "soupe_repas",
    title: "Soupe-repas",
    description:
      "Une soupe épaisse qui fait un repas complet : des légumes, une source de protéines et, au choix, un féculent.",
    meals: ["lunch", "dinner"],
    orientations: ["light_plant", "complete_balanced", "free"],
    slots: [
      {
        key: "legumes",
        label: "Légumes",
        role: "vegetable",
        minGrams: 200,
        maxGrams: 300,
        required: true,
        examples: ["carotte", "poireau", "courge", "céleri"],
      },
      {
        key: "proteine",
        label: "Protéine",
        role: "protein",
        minGrams: 50,
        maxGrams: 120,
        required: true,
        examples: ["lentilles corail", "pois cassés", "poulet cuit", "tofu"],
      },
      {
        key: "feculent",
        label: "Féculent",
        role: "starch",
        minGrams: 40,
        maxGrams: 120,
        required: false,
        examples: ["pomme de terre", "petites pâtes", "orge perlé"],
      },
      {
        key: "liquide",
        label: "Liquide",
        role: "liquid",
        minGrams: 300,
        maxGrams: 450,
        required: true,
        examples: ["eau", "bouillon de légumes"],
      },
      {
        key: "matiere_grasse",
        label: "Matière grasse",
        role: "fat",
        minGrams: 5,
        maxGrams: 10,
        required: true,
        examples: ["huile d'olive", "huile de colza"],
      },
      {
        key: "aromates",
        label: "Aromates",
        role: "aromatic",
        minGrams: 10,
        maxGrams: 40,
        required: false,
        examples: ["oignon", "poireau", "ail"],
      },
      {
        key: "herbes",
        label: "Herbes ou épices",
        role: "herb_spice",
        minGrams: 1,
        maxGrams: 5,
        required: false,
        examples: ["persil", "thym", "curcuma"],
      },
    ],
    ratios: [
      {
        slot: "liquide",
        per: "legumes",
        min: 1,
        max: 1.8,
        note: "Assez de liquide pour une soupe, pas trop pour qu'elle reste épaisse.",
      },
    ],
    profiles: ["belge_quotidien", "francais_quotidien", "mediterraneen", "inde_doux"],
    notForBeginners: false,
    variants: [
      {
        level: 1,
        steps: [
          {
            text: "Couper grossièrement {legumes} et {aromates}.",
            technique: "cut_rough",
            minutes: { min: 5, max: 10 },
            temperatureC: null,
          },
          {
            text: "Mettre {matiere_grasse}, {legumes}, {aromates}, {proteine}, {feculent} et {liquide} dans une casserole.",
            technique: "assemble",
            minutes: { min: 2, max: 3 },
            temperatureC: null,
          },
          {
            text: "Porter à ébullition, puis laisser mijoter à couvert jusqu'à ce que les légumes soient tendres.",
            technique: "simmer",
            minutes: { min: 20, max: 30 },
            temperatureC: null,
          },
          {
            text: "Ajouter {herbes} et les épices du profil, goûter et servir.",
            technique: "season",
            minutes: { min: 1, max: 2 },
            temperatureC: null,
          },
        ],
      },
      {
        level: 2,
        steps: [
          {
            text: "Couper {legumes} en dés réguliers. Émincer {aromates}.",
            technique: "dice",
            minutes: { min: 8, max: 12 },
            temperatureC: null,
          },
          {
            text: "Faire revenir {aromates} dans {matiere_grasse} avec les épices du profil, puis ajouter {legumes}.",
            technique: "saute",
            minutes: { min: 5, max: 8 },
            temperatureC: null,
          },
          {
            text: "Ajouter {proteine}, {feculent} et {liquide}. Laisser mijoter à couvert.",
            technique: "simmer",
            minutes: { min: 20, max: 30 },
            temperatureC: null,
          },
          {
            text: "Ajouter {herbes}, goûter et servir.",
            technique: "season",
            minutes: { min: 1, max: 2 },
            temperatureC: null,
          },
        ],
      },
    ],
  },
  {
    key: "omelette_frittata",
    title: "Omelette ou frittata",
    description:
      "Des œufs et des légumes, du plus simple (œufs brouillés) à la frittata finie au four.",
    meals: ["breakfast", "lunch", "dinner"],
    orientations: ["protein_fat", "complete_balanced", "free"],
    slots: [
      {
        key: "oeufs",
        label: "Œufs",
        role: "protein",
        minGrams: 100,
        maxGrams: 150,
        required: true,
        examples: ["œufs"],
      },
      {
        key: "legumes",
        label: "Légumes",
        role: "vegetable",
        minGrams: 80,
        maxGrams: 150,
        required: true,
        examples: ["épinards", "champignons", "courgette", "tomate"],
      },
      {
        key: "matiere_grasse",
        label: "Matière grasse",
        role: "fat",
        minGrams: 5,
        maxGrams: 10,
        required: true,
        examples: ["huile d'olive", "beurre"],
      },
      {
        key: "fromage",
        label: "Fromage",
        role: "protein",
        minGrams: 10,
        maxGrams: 30,
        required: false,
        examples: ["feta", "parmesan", "chèvre frais"],
      },
      {
        key: "herbes",
        label: "Herbes",
        role: "herb_spice",
        minGrams: 1,
        maxGrams: 4,
        required: false,
        examples: ["ciboulette", "persil", "basilic"],
      },
      {
        key: "accompagnement",
        label: "Accompagnement",
        role: "starch",
        minGrams: 40,
        maxGrams: 80,
        required: false,
        examples: ["pain complet", "pomme de terre cuite"],
      },
    ],
    ratios: [
      {
        slot: "legumes",
        per: "oeufs",
        min: 0.5,
        max: 1.5,
        note: "Assez de légumes pour le volume, pas trop pour que les œufs prennent.",
      },
    ],
    profiles: ["francais_quotidien", "mediterraneen", "belge_quotidien"],
    notForBeginners: false,
    variants: [
      {
        level: 1,
        steps: [
          {
            text: "Battre {oeufs} avec {herbes}.",
            technique: "whisk",
            minutes: { min: 1, max: 2 },
            temperatureC: null,
          },
          {
            text: "Chauffer {matiere_grasse} dans une poêle et y réchauffer {legumes} surgelés ou déjà cuits.",
            technique: "heat_ready",
            minutes: { min: 4, max: 6 },
            temperatureC: null,
          },
          {
            text: "Verser {oeufs} et remuer doucement jusqu'à ce qu'ils soient bien pris.",
            technique: "scramble",
            minutes: { min: 3, max: 5 },
            temperatureC: null,
          },
          {
            text: "Servir avec {fromage} et {accompagnement}.",
            technique: "assemble",
            minutes: { min: 1, max: 2 },
            temperatureC: null,
          },
        ],
      },
      {
        level: 2,
        steps: [
          {
            text: "Couper {legumes} en dés réguliers. Battre {oeufs} avec {herbes}.",
            technique: "dice",
            minutes: { min: 5, max: 8 },
            temperatureC: null,
          },
          {
            text: "Faire revenir {legumes} dans {matiere_grasse}.",
            technique: "saute",
            minutes: { min: 5, max: 7 },
            temperatureC: null,
          },
          {
            text: "Verser {oeufs}, ajouter {fromage}, cuire à feu moyen jusqu'à ce que le dessus soit presque pris, puis plier l'omelette.",
            technique: "fold_omelette",
            minutes: { min: 3, max: 5 },
            temperatureC: null,
          },
          {
            text: "Servir avec {accompagnement}.",
            technique: "assemble",
            minutes: { min: 1, max: 2 },
            temperatureC: null,
          },
        ],
      },
      {
        level: 3,
        steps: [
          {
            text: "Préchauffer le four. Couper {legumes} en dés réguliers et ciseler finement {herbes}.",
            technique: "fine_cut",
            minutes: { min: 6, max: 10 },
            temperatureC: null,
          },
          {
            text: "Faire revenir {legumes} dans {matiere_grasse}, dans une poêle qui va au four.",
            technique: "saute",
            minutes: { min: 5, max: 7 },
            temperatureC: null,
          },
          {
            text: "Battre {oeufs} avec {herbes} et {fromage}, verser sur les légumes et laisser prendre le dessous à feu doux.",
            technique: "whisk",
            minutes: { min: 4, max: 6 },
            temperatureC: null,
          },
          {
            text: "Finir la frittata au four jusqu'à ce que le centre soit ferme. Servir avec {accompagnement}.",
            technique: "bake_tray",
            minutes: { min: 10, max: 12 },
            temperatureC: 180,
          },
        ],
      },
    ],
  },
];
