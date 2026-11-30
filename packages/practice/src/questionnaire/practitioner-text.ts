import type { QuestionnaireText } from "./text";

/** A phone number with its country code, as the sign-up asks it. */
const phoneInvalid =
  "Ce numéro n'est pas valide. Indiquez l'indicatif du pays (ex. : +32).";

/**
 * The practitioner's texts of the questionnaire (REM-218). The steps and the
 * questions are the patient's, asked about the patient in the neutral tone of
 * the practitioner's space (charter § 2). The genetic consent stays the
 * patient's own act, so the genetic step shows `genetic.locked` in its place.
 */
export const practitionerQuestionnaireText = {
  title: "Questionnaire du patient",
  intro:
    "Les questions que le patient remplit dans son espace, dans le même ordre. Chaque réponse s'enregistre seule et apparaît aussi chez le patient.",
  progressLabel: "Progression du questionnaire",
  step: "Étape {current} sur {total}",
  mandatoryLegend: "* Champ obligatoire",
  mandatory: "obligatoire",
  optional: "(facultatif)",
  sections: {
    identite: "Identité",
    profil: "Profil",
    consultation: "Consultation",
    alimentation: "Alimentation",
    sante: "Santé",
    genetique: "Informations génétiques",
  },
  previous: "Retour",
  next: "Continuer",
  saving: "Enregistrement…",
  saved: "Enregistré",
  retry: "Réessayer",
  end: {
    readyTitle: "Le questionnaire est complet.",
    readyBody:
      "Toutes les réponses obligatoires sont enregistrées. Le dossier est prêt pour la consultation.",
    finish: "Retour au dossier",
    edit: "Modifier les réponses",
    incompleteTitle: "Il reste des réponses obligatoires.",
    incompleteBody:
      "Les réponses ci-dessous manquent. Le dossier passe en « Prêt pour consultation » quand elles sont toutes enregistrées.",
    back: "Revenir au questionnaire",
  },
  errors: {
    required: "Ce champ ne peut pas rester vide.",
    invalid: "Cette valeur n'est pas valide.",
    phone: phoneInvalid,
    height_range: "Indiquez une taille entre 100 et 250 cm, sans décimale.",
    weight_range:
      "Indiquez un poids entre 25 et 300 kg, avec une décimale au plus.",
    consent:
      "Cette information demande le consentement aux soins du patient.",
    genetic_consent:
      "Les génotypes demandent le consentement génétique du patient.",
    signed_out: "La session a expiré. Reconnectez-vous pour continuer.",
    unavailable: "Impossible d'enregistrer.",
    minor: "Le patient doit avoir au moins 18 ans pour utiliser REMI.",
    before_today:
      "La date de consultation ne peut pas être antérieure à la date du jour.",
  },
  labels: {
    firstName: "Prénom",
    lastName: "Nom",
    birthDate: "Date de naissance",
    email: "Adresse e-mail",
    phone: "Numéro de téléphone",
    mandatory: {
      sexForCalculation:
        "Sexe biologique utilisé pour les calculs nutritionnels",
      heightCm: "Taille (cm)",
      weightKg: "Poids actuel (kg)",
      activityLevel: "Niveau d'activité physique",
      consultationReason: "Motif de consultation",
      consultationDate: "Date de consultation",
      allergies: "Allergies",
      intolerances: "Intolérances",
    },
    desiredWeight: "Poids souhaité (kg)",
    diet: "Quel type d'alimentation le patient suit-il ?",
    dietNote: "Précisez le type d'alimentation",
    medications: "Médicaments",
    supplements: "Compléments alimentaires",
    geneticTest:
      "Le patient a-t-il déjà réalisé un test génétique donnant ses résultats APOE, DIO2 et AMY1A ?",
    otherText: "Précisez",
  },
  hints: {
    email: "L'adresse e-mail se modifie dans le profil du dossier.",
    height: "Entre 100 et 250 cm.",
    weight: "Entre 25 et 300 kg.",
    desiredWeight: "Laissez vide si le patient n'en a pas.",
    allergies:
      "Cochez « Aucune allergie connue » ou chaque allergie. Une catégorie cochée sans précision est exclue en entier.",
    intolerances: "Cochez « Aucune intolérance connue » ou chaque intolérance.",
    otherText: "Précisez « Autre » pour l'enregistrer.",
    medications:
      "Ceux que le patient prend aujourd'hui, avec leur dose si elle est connue.",
    supplements: "Vitamines, minéraux, plantes…",
    practitionerQuestion: "",
  },
  identity: {
    known:
      "Les informations du dossier. Vous pouvez les corriger si besoin.",
    edit: "Modifier",
    empty: "Non renseigné",
  },
  diet: {
    proposed: "Choix proposé",
    confirm: "Confirmer ce choix",
    noteRequired:
      "Précisez le type d'alimentation pour enregistrer « Autre ».",
  },
  genetic: {
    intro:
      "Certains résultats génétiques peuvent être pris en compte pour personnaliser l'alimentation du patient. Cette étape est facultative.",
    noResult: "Non renseigné",
    listsNote: "Un résultat inconnu peut rester vide.",
    locked:
      "Les génotypes restent verrouillés tant que le patient n'a pas donné son consentement génétique. Le patient le donne dans son questionnaire.",
  },
  food: {
    allergiesQuestion: "Le patient a-t-il des allergies alimentaires ?",
    allergiesHint:
      "Sélectionnez les aliments concernés. Si le patient n'a aucune allergie connue, indiquez-le également.",
    familyRule: "Sans précision, toute la famille est exclue.",
    alsoDeclared: "Aussi déclaré :",
  },
  health: {
    pathologies:
      "Le patient a-t-il des problèmes de santé ou des pathologies diagnostiquées ?",
    pathologiesPlaceholder: "Ex. : hypothyroïdie, maladie cœliaque, diabète…",
    medications: "Le patient prend-il actuellement des médicaments ?",
    medicationsPlaceholder: "Nom des médicaments et dosage s'il est connu…",
    supplements: "Le patient prend-il des compléments alimentaires ?",
    supplementsPlaceholder: "Vitamines, minéraux, plantes…",
  },
} as const satisfies QuestionnaireText;

/** The date field's texts, in the practitioner's tone. */
export const practitionerDateText = {
  placeholder: "JJ/MM/AAAA",
  hint: "Format : JJ/MM/AAAA.",
  invalid: "Cette date n'est pas valide. Utilisez le format JJ/MM/AAAA.",
  notPast: "La date de naissance doit être dans le passé.",
  minor: "Le patient doit avoir au moins 18 ans pour utiliser REMI.",
  beforeToday:
    "La date de consultation ne peut pas être antérieure à la date du jour.",
} as const;

/** The phone field's texts. */
export const practitionerPhoneText = {
  placeholder: "+32 470 12 34 56",
  hint: "Avec l'indicatif du pays (ex. : +32 pour la Belgique).",
} as const;
