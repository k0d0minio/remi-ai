/**
 * The REMI domain, one file per entity.
 *
 * Types only — no runtime value crosses this barrel, which is what lets
 * `@remi/services/shared` re-export the vocabulary for browser code while the
 * rest of `/db` stays server-only.
 */

export type { AuditAction, AuditEvent } from "./audit-event";
export type { Consultation } from "./consultation";
export type {
  CiqualImport,
  ConfidenceCode,
  Food,
  FoodNutrient,
  NutrientMarker,
} from "./food";
export type { FoodRecord } from "./food-record";
export type { Operator, OperatorRole } from "./operator";
export type { OperatorInvitation } from "./operator-invitation";
export type { Lead } from "./lead";
export type {
  RemiRun,
  RemiRunStatus,
  RemiRunTrigger,
  RemiStageCheck,
  RemiStageKind,
  RemiStageOutcome,
  RemiStageRecord,
  RemiStageVersions,
} from "./remi-run";
export type { MealEntry, MealIntent, MealSlot } from "./meal-entry";
export type { NutritionRule } from "./nutrition-rule";
export type { PantryEssential } from "./pantry-essential";
export type {
  ProtocolTemplate,
  ProtocolTemplateKind,
  ProtocolTemplateView,
} from "./protocol-template";
export type { AnamnesisCategory, PatientAnamnesis } from "./patient-anamnesis";
export type {
  GoalDirection,
  PatientGoalCheckIn,
} from "./patient-goal-check-in";
export type { PatientGoal } from "./patient-goal";
export type { ChallengeOutcome, PatientChallenge } from "./patient-challenge";
export type {
  DocumentKind,
  DocumentTag,
  PatientDocument,
} from "./patient-document";
export type { PatientMessage, PatientMessageEntry } from "./patient-message";
export type { PatientInstruction } from "./patient-instruction";
export type { PatientNote } from "./patient-note";
export type {
  PatientLearning,
  PatientObservation,
} from "./patient-observation";
export type {
  ConsentChannel,
  CookingAffinity,
  CookingTime,
  FoodBudget,
  PatientEditableProfileField,
  PatientProfile,
  PatientSex,
  PatientStatus,
} from "./patient-profile";
export type { PatientAccount } from "./patient-account";
export type { PatientFileClaim } from "./patient-file-claim";
export type { PatientConsent } from "./patient-consent";
export type {
  ActivityLevel,
  AllergenKey,
  AllergenKind,
  Amy1aCategory,
  ApoeGenotype,
  Diet,
  Dio2Category,
  GeneticTestAnswer,
  IntoleranceKey,
  PatientAllergen,
  PatientQuestionnaire,
  SexForCalculation,
} from "./patient-questionnaire";
export type { PatientRecommendation } from "./patient-recommendation";
export type {
  CalculationParameters,
  ComputedEstimates,
  PatientCalculation,
} from "./patient-calculation";
export type { PatientSummary } from "./patient-summary";
export type { PatientChange } from "./patient-change";
export type { ProtocolVersion, ValidatedProtocol } from "./protocol-version";
export type { PatientSupplement } from "./patient-supplement";
export type { PatientFoodDirective } from "./patient-food-directive";
export type { PatientMealConfiguration } from "./patient-meal-configuration";
export type {
  GenotypeMarker,
  HabitsProfile,
  PersonalisationDimension,
  PersonalisationProfile,
  Person,
  PersonStatus,
  PsychologyProfile,
  RhythmProfile,
} from "./person";
export type { Plan, PlanStatus } from "./plan";
export type { Practitioner } from "./practitioner";
export type {
  ProgressSignal,
  SignalKind,
  SignalSeverity,
} from "./progress-signal";
export type { GeneratedRecipe } from "./generated-recipe";
export type { Recipe } from "./recipe";
export type { AssignedRecipe, RecipeAssignment } from "./recipe-assignment";
export type { Recommendation, RecommendationCategory } from "./recommendation";
export type { Step, StepStatus } from "./step";
export type { FramePrinciple, TherapeuticFrame } from "./therapeutic-frame";
