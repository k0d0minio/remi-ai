import type {
  RemiRunStatus,
  RemiRunTrigger,
  RemiStageKind,
  RemiStageOutcome,
} from "@remi/services/server";
import type { Intent } from "@remi/ui/server";

/**
 * The words of the diagnostic view (REM-212), in French. A status, a stage and
 * a check read the same everywhere the view shows them. An id that this file
 * does not know is shown as it is: a new check never makes the page fail.
 */

export const flowLabels: Record<string, string> = {
  meal: "Suggestion d'un repas",
  saisie: "Lecture d'un repas",
};

export const triggerLabels: Record<RemiRunTrigger, string> = {
  patient: "La personne",
  cron: "Planification",
  "protocol-validated": "Protocole validé",
  "profile-changed": "Profil modifié",
  operator: "Opérateur",
};

export const runStatusLabels: Record<RemiRunStatus, string> = {
  running: "En cours",
  done: "Terminée",
  refused: "Refusée par le modèle",
  failed: "Échec",
};

export const runStatusIntents: Record<RemiRunStatus, Intent> = {
  running: "info",
  done: "success",
  refused: "warning",
  failed: "error",
};

export const stageLabels: Record<string, string> = {
  "protocole/01-resoudre": "Protocole résolu",
  "protocole/02-contradictions": "Contradictions du protocole",
  "meal/01-suggest": "Appel du modèle",
  "meal/02-control": "Contrôles du code",
  "saisie/01-extraire": "Le modèle liste les aliments du texte",
  "saisie/02-relier": "Liaison aux aliments de la base",
  "saisie/03-choisir": "Le modèle choisit parmi les candidats",
  "saisie/04-verifier": "Contrôle des choix",
  "saisie/05-relire": "« J'ai compris » confirmé par la personne",
};

export const stageKindLabels: Record<RemiStageKind, string> = {
  code: "Code",
  model: "Modèle",
  person: "Personne",
};

export const outcomeLabels: Record<RemiStageOutcome, string> = {
  pass: "Réussie",
  fail: "Un contrôle a échoué",
  retry: "Nouvelle tentative",
  waiting: "En attente d'une personne",
};

export const outcomeIntents: Record<RemiStageOutcome, Intent> = {
  pass: "success",
  fail: "warning",
  retry: "info",
  waiting: "neutral",
};

export const checkLabels: Record<string, string> = {
  // protocole/01-resoudre
  "snapshot-parses": "La version validée est lisible",
  "validated-only": "Aucune valeur non validée",
  "no-estimate": "Chaque objectif vient d'une valeur validée, jamais d'une estimation",
  "terms-resolved": "Chaque terme d'aliment est gardé, écarté ou marqué inconnu",
  // protocole/02-contradictions
  "protein-vs-split": "Protéines et répartition s'accordent",
  "split-incoherent": "La répartition est cohérente",
  "orientation-vs-diet": "Les orientations vont avec le régime",
  "favour-and-eviction": "Aucun aliment à favoriser n'est en éviction totale",
  "preference-vs-allergy": "Aucune préférence ne contredit une allergie",
  "targets-infeasible": "Les objectifs tiennent avec les repas actifs",
  "calorie-target-missing": "Un objectif calorique est validé",
  "risk-profile-without-review": "Un profil à risque a une relecture choisie",
  // meal/01-suggest
  "reply-matches-schema": "La réponse du modèle respecte le schéma",
  // meal/02-control
  "good-points-valid": "Les points positifs sont valides",
  "to-check-flagged-by-gate": "Un aliment signalé par le modèle l'est aussi par la porte",
  "improvement-has-basis": "L'amélioration sert un élément du protocole",
  "improvement-text-valid": "Le texte de l'amélioration est valide",
  "improvement-passes-gate": "L'aliment proposé passe la porte de compatibilité",
  "explanation-adds-no-exclusion": "La phrase ne nomme aucune autre exclusion",
  "improvement-is-new": "L'amélioration est différente de celle refusée",
  // saisie (REM-234)
  "items-in-text": "Chaque aliment extrait est dans le texte de la personne",
  "candidates-from-base": "Chaque candidat est un aliment de la base",
  "choice-in-candidates": "Chaque choix du modèle est dans la liste de son aliment",
  "each-item-decided": "Chaque aliment ambigu a un choix",
  "unknowns-queued": "Chaque mot inconnu est dans la liste à relire",
  "choices-offered": "Chaque correction est une proposition de la page",
  "patient-confirmed": "La personne a confirmé son repas",
};

/** The reason codes that the code writes. A code that is not here is shown as is. */
export const reasonLabels: Record<string, string> = {
  not_applicable: "non applicable à cette exécution",
  no_reply: "le modèle n'a pas répondu",
  queue_error: "la liste des mots inconnus n'a pas été écrite",
  snapshot_invalid: "la version stockée n'est pas un instantané valide",
  breakdown_without_decision: "une répartition sans décision a été gardée",
  content_without_version: "du contenu sans version validée",
  target_not_validated: "un objectif ne vient pas d'une valeur validée",
  term_lost: "un terme d'aliment de la version validée a disparu",
  no_validated_item: "aucun élément validé dans le contexte",
  basis_not_in_prompt: "la référence n'est pas dans le contexte",
  text_missing_or_too_long: "texte absent ou trop long",
  gate_incompatible: "la porte dit « incompatible »",
  gate_uncertain: "la porte dit « incertain »",
  sentence_names_other_exclusion: "la phrase nomme une autre exclusion",
  repeats_refused: "répète l'amélioration refusée",
  schema_fail: "réponse hors schéma",
  refused: "le modèle a refusé de répondre",
  error: "l'appel a échoué",
  no_access: "pas d'accès au modèle",
  unknown_model: "modèle inconnu",
};

/**
 * A reason as the page shows it. A code with a count (`dropped:2`,
 * `unknown_terms:1`, `blocking:1`) reads « code : n ».
 */
export const reasonText = (reason: string | null) => {
  if (reason === null) {
    return null;
  }
  const [code, count] = reason.split(":");
  const known = reasonLabels[code ?? ""];
  if (known) {
    return count === undefined ? known : `${known} (${count})`;
  }
  return reason;
};
