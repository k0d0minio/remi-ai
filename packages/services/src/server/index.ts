/**
 * @remi/services/server — the Node-only surface.
 *
 * This is the entrypoint apps import for anything that touches storage, secrets,
 * or an outbound provider. It is a barrel over /db, /email, /files and /ai plus the
 * environment reader — importing it from a client component is a build error,
 * which is the point: the import path itself states where the code runs.
 *
 * ESLint blocks apps from importing the root "@remi/services" barrel so this
 * choice is always explicit at the call site.
 */

export {
  getDatabase,
  isDatabaseRegistered,
  registerDatabase,
} from "../db/client";
export type { Collection, DatabaseClient } from "../db/client";

export { createNeonDatabase } from "../db/adapters/neon";

export {
  createPatient,
  deletePatient,
  findPatientByEmail,
  getPatient,
  getPatientByShareToken,
  patientOf,
  patientListNames,
  patientListOf,
  patientOfRecord,
  patientsOf,
  recordPatientLinkOpened,
  regenerateShareToken,
  setFileStatus,
  setPatientNextConsultationPrep,
  updatePatient,
  updatePatientProfileByPatient,
} from "../db/services/patients";
export type {
  PatientInput,
  PatientListQuery,
  PatientListRow,
  PatientListScope,
  PatientQuery,
  PatientSort,
} from "../db/services/patients";

export {
  adminOpenablePatient,
  operatorActor,
  patientActor,
} from "../db/services/access";
export type { PatientRecordKind } from "../db/services/access";
export type { AccessMode, Actor } from "../db/models/actor";

export { writeThroughPatientLink } from "../db/services/patient-link-writes";
export type { PatientLinkWriteRequest } from "../db/services/patient-link-writes";

export {
  addGoalCheckIn,
  addPatientGoal,
  archivePatientGoal,
  countGoalCheckInsAwaitingAttention,
  deleteGoalCheckIn,
  deletePatientGoal,
  getWeeklyCheckIn,
  listArchivedPatientGoals,
  listGoalCheckIns,
  listGoalScoreStrips,
  listPatientGoals,
  markGoalCheckInSeen,
  movePatientGoal,
  recordWeeklyCheckIn,
  updateGoalCheckIn,
  updatePatientGoal,
} from "../db/services/patient-goals";
export type {
  GoalCheckInInput,
  GoalScoreStrip,
  PatientGoalInput,
  WeeklyAnswer,
} from "../db/services/patient-goals";

export {
  challengeOwner,
  closeChallenge,
  getCurrentChallenge,
  listChallengeSignals,
  listPastChallenges,
  setChallengeAcquired,
  setChallengeReadyForNext,
  startChallenge,
  updateChallenge,
} from "../db/services/patient-challenges";
export type { ChallengeSignal } from "../db/services/patient-challenges";

export {
  addPatientDocumentFile,
  addPatientDocumentLink,
  getPatientDocument,
  listPatientDocuments,
  removePatientDocument,
  updatePatientDocument,
} from "../db/services/patient-documents";

export {
  countUnreadPatientMessages,
  listPatientMessages,
  listUnreadMessageCounts,
  markPatientMessageRead,
  replyToPatient,
  sendPatientMessage,
} from "../db/services/patient-messages";

export {
  deletePatientInstruction,
  getPatientInstruction,
  listArchivedPatientInstructions,
  setPatientInstruction,
  type InstructionBodies,
} from "../db/services/patient-instructions";

export {
  getPatientSummary,
  setPatientSummary,
} from "../db/services/patient-summaries";

export {
  computePatientEstimates,
  listPatientCalculations,
  validateEnergyTarget,
  validateProteinTarget,
} from "../db/services/patient-calculations";

export {
  getValidatedProtocol,
  validateProtocol,
} from "../db/services/protocol-versions";

export {
  activateCare,
  getActivationRecap,
  getCareActivationDate,
} from "../db/services/care-activation";
export {
  getActivationEmailStatus,
  sendActivationEmail,
} from "../db/services/care-activation/email";
export type {
  ActivationEmailInput,
  ActivationEmailOutcome,
  ActivationEmailStatus,
} from "../db/services/care-activation/email";

export { countMissingMandatoryFields } from "../db/services/patient-questionnaire/missing-counts";

export {
  acknowledgePatientChanges,
  countOpenPatientChanges,
  listOpenPatientChanges,
} from "../db/services/patient-changes";

export {
  addPatientRecommendation,
  archivePatientRecommendation,
  deletePatientRecommendation,
  listArchivedPatientRecommendations,
  listPatientRecommendations,
  movePatientRecommendation,
  savePatientRecommendations,
  updatePatientRecommendation,
} from "../db/services/patient-recommendations";
export type {
  RecommendationInput,
  RecommendationRow,
} from "../db/services/patient-recommendations";

export {
  addPatientSupplement,
  archivePatientSupplement,
  deletePatientSupplement,
  listArchivedPatientSupplements,
  listPatientSupplements,
  movePatientSupplement,
  savePatientSupplements,
  updatePatientSupplement,
} from "../db/services/patient-supplements";
export type {
  SupplementInput,
  SupplementRow,
} from "../db/services/patient-supplements";
export {
  listDisabledPatientFoodDirectives,
  listPatientEvictions,
  listPatientFoodDirectives,
  savePatientFoodDirectives,
} from "../db/services/patient-food-directives";
export {
  deleteLifestyleAdvice,
  listDisabledPatientLifestyleAdvices,
  listPatientLifestyleAdvices,
  savePatientLifestyleAdvices,
  setLifestyleAdviceDisabled,
} from "../db/services/patient-lifestyle-advices";
export {
  getPatientMealConfiguration,
  updatePatientMealConfiguration,
} from "../db/services/patient-meal-configuration";
export {
  getPatientCookingProfile,
  setPatientCookingProfile,
} from "../db/services/patient-cooking-profile";
export {
  getPatientRiskProfile,
  setPatientRiskFlag,
} from "../db/services/patient-risk-profile";

export {
  addPantryEssential,
  archivePantryEssential,
  deletePantryEssential,
  listArchivedPantryEssentials,
  listPantryEssentials,
  movePantryEssential,
  savePantryEssentials,
  updatePantryEssential,
} from "../db/services/pantry-essentials";
export type {
  PantryEssentialInput,
  PantryEssentialRow,
} from "../db/services/pantry-essentials";

export type { SectionSaveCounts } from "../db/services/section-save";

export {
  deleteProtocolTemplate,
  getProtocolTemplate,
  listProtocolTemplates,
  renameProtocolTemplate,
  saveProtocolTemplate,
  setProtocolTemplateShared,
} from "../db/services/protocol-templates";
export type { SavedProtocolTemplate } from "../db/services/protocol-templates";

export {
  archiveRecipe,
  countRecipeAssignments,
  createRecipe,
  duplicateRecipe,
  getRecipe,
  listArchivedRecipes,
  listRecipeTags,
  listRecipes,
  listVerifiedTemplates,
  setRecipeVerified,
  updateRecipe,
} from "../db/services/recipes";
export type { RecipeInput, VerifiedTemplate } from "../db/services/recipes";
export {
  generationEnvironment,
  getSkeletonEntry,
  isSkeletonVerified,
  listSkeletonEntries,
  setSkeletonVerified,
  skeletonFingerprint,
  skeletonUseFor,
} from "../db/services/recipe-skeletons";
export type {
  SkeletonEntry,
  SkeletonOperator,
  SkeletonVerification,
} from "../db/services/recipe-skeletons";
export {
  GENERATED_RECIPES_MAX_DAYS,
  getGeneratedRecipe,
  listGeneratedRecipes,
  writeGeneratedRecipes,
} from "../db/services/generated-recipes";
export type { GeneratedRecipeInput } from "../db/services/generated-recipes";
export type { GeneratedRecipe } from "../db/models/generated-recipe";

/*
 * The recipes that a patient can read (REM-94). Each read passes the recipe
 * through the compatibility gate for that patient: a page shows no recipe
 * that did not come from here.
 */
export {
  getPatientRecipeCard,
  listPatientRecipeCards,
} from "./recipes/patient-recipes";
export type {
  PatientRecipeList,
  PatientRecipeRead,
} from "./recipes/patient-recipes";

export {
  NUTRITION_RULE_RETRIEVAL_LIMIT,
  archiveNutritionRule,
  createNutritionRule,
  getNutritionRule,
  getNutritionRuleLineage,
  listNutritionRuleTags,
  listNutritionRules,
  retrieveNutritionRules,
  updateNutritionRule,
  validateNutritionRule,
} from "../db/services/nutrition-rules";
export type {
  NutritionRuleEdit,
  NutritionRuleInput,
  NutritionRuleLineage,
  NutritionRuleQuery,
  NutritionRuleRetrieval,
  NutritionRuleShelf,
} from "../db/services/nutrition-rules";
export type { NutritionRule } from "../db/models/nutrition-rule";

export {
  archiveRecipeAssignment,
  assignRecipes,
  createAndAssignRecipe,
  duplicateAndAssignRecipe,
  listArchivedPatientRecipes,
  listPatientRecipes,
  removeRecipeAssignment,
  updateRecipeAssignment,
} from "../db/services/recipe-assignments";
export type {
  AssignmentInput,
  GivenRecipe,
} from "../db/services/recipe-assignments";
export type {
  AssignedRecipe,
  RecipeAssignment,
} from "../db/models/recipe-assignment";
export type { Recipe } from "../db/models/recipe";

export {
  getCiqualImport,
  getFood,
  getFoodNutrients,
  listFoodGroups,
  rankFoodsByComponent,
  refreshFoodCatalogue,
  searchFoods,
} from "../db/services/foods";
export type { FoodSearch, RankQuery, RankedFood } from "../db/services/foods";

/*
 * The food records (REM-189, REM-190): the record of a CIQUAL food and its
 * kitchen units. `listConfirmedCookableFoods` is the one list of the foods
 * that a generation can use, and `gateFoodsByCode` gives the gate a food by
 * its CIQUAL code. A record that no person confirmed is in neither as usable.
 */
export {
  confirmFoodRecord,
  confirmFoodUnits,
  confirmedKitchenUnits,
  gateFoodsByCode,
  getFoodRecord,
  listConfirmedCookableFoods,
  listFoodRecords,
  listFoodRecordsToConfirm,
} from "../db/services/food-records";
export type { ConfirmedCookableFood } from "../db/services/food-records";
export type { FoodRecord } from "../db/models/food-record";
/*
 * REMI proposes a food record. It calls `generateJson` of this entrypoint:
 * register the provider through `/server` (`apps/admin/lib/ai.ts`).
 */
export { proposeFirstLot, proposeFoodRecord } from "./foods/propose";
/** The energy and the macronutrients of a recipe, from CIQUAL (REM-191). */
export { estimateRecipeNutrients } from "../db/services/foods/recipe-nutrients";
/**
 * The CIQUAL foods that the recipe form offers for an ingredient (REM-192):
 * the confirmed « cuisinable » foods first, then each other food of the table.
 */
export {
  ingredientFoodsByCode,
  searchIngredientFoods,
} from "./recipes/ingredient-foods";
export type {
  RecipeNutrientEstimate,
  RecipeNutrientLine,
} from "../db/services/foods/recipe-nutrients";
export type {
  CiqualImport,
  ConfidenceCode,
  Food,
  FoodNutrient,
  NutrientMarker,
} from "../db/models/food";

export {
  addMealEntry,
  archiveMealEntry,
  countMealEntriesAwaitingFeedback,
  deleteMealEntry,
  getMealEntry,
  listArchivedMealEntries,
  listMealEntries,
  markMealEntryEaten,
  mealEntryOwner,
  planPatientMeal,
  updateMealEntry,
} from "../db/services/meal-entries";
export type { MealEntryInput } from "../db/services/meal-entries";
export type { MealEntry, MealIntent, MealSlot } from "../db/models/meal-entry";

export {
  addPatientObservation,
  archivePatientObservation,
  deletePatientObservation,
  listArchivedPatientObservations,
  listPatientLearnings,
  listPatientObservations,
  updatePatientObservation,
} from "../db/services/patient-observations";
export type { PatientObservationInput } from "../db/services/patient-observations";
export type {
  PatientLearning,
  PatientObservation,
} from "../db/models/patient-observation";

export {
  addPatientNote,
  deletePatientNote,
  listPatientNotes,
  updatePatientNote,
} from "../db/services/patient-notes";
export type { NoteInput } from "../db/services/patient-notes";

export {
  listPatientAnamnesis,
  setPatientAnamnesis,
} from "../db/services/patient-anamnesis";

export {
  checkAllergenAnswer,
  checkQuestionnaireInput,
  getPatientQuestionnaire,
  macroProfileOf,
  markReadyWhenComplete,
  missingQuestionnaireFields,
  practitionerQuestionOf,
  savePatientProfileAnswers,
  savePatientQuestionnaire,
  setPatientAllergens,
} from "../db/services/patient-questionnaire";
export type {
  AllergenAnswer,
  AllergenSelection,
  PatientQuestionnaireView,
  ProfileAnswerInput,
  QuestionnaireInput,
} from "../db/services/patient-questionnaire";

export {
  describeConsultation,
  recordConsultation,
} from "../db/services/consultations";
export type {
  ConsultationCheckInInput,
  ConsultationInput,
  ConsultationRecord,
} from "../db/services/consultations";

export {
  changeOperatorPassword,
  createOperator,
  deleteOperator,
  findOperatorByEmail,
  getOperator,
  getPractitionerBySignupToken,
  hasOperator,
  listOperators,
  setOperatorPatientListSort,
  setOperatorQuestionnaireQuestion,
  setOperatorRole,
  updateOperatorName,
  verifyOperator,
} from "../db/services/operators";
export type {
  OperatorInput,
  SignupLinkPractitioner,
} from "../db/services/operators";
export type { Operator, OperatorRole } from "../db/models/operator";

export {
  acceptInvitation,
  createInvitation,
  getInvitationByToken,
  listInvitations,
  listPendingInvitations,
  revokeInvitation,
} from "../db/services/operator-invitations";
export type {
  AcceptInput,
  InvitationInput,
  IssuedInvitation,
} from "../db/services/operator-invitations";
export type { OperatorInvitation } from "../db/models/operator-invitation";

export {
  createLead,
  getLead,
  listLeads,
  setLeadContacted,
} from "../db/services/leads";
export type { LeadInput, LeadQuery, LeadWrite } from "../db/services/leads";
export type { Lead } from "../db/models/lead";

export { listAuditEvents, recordAuditEvent } from "../db/services/audit";
export type { AuditActor, AuditQuery, AuditRecord } from "../db/services/audit";
export type { AuditAction, AuditEvent } from "../db/models/audit-event";

export { hashPassword, verifyPassword } from "../auth/password";
export {
  getAuthProvider,
  isAuthProviderRegistered,
  isSessionReadError,
  registerAuthProvider,
  SessionReadError,
} from "../auth/provider";
export type {
  AuthIdentity,
  AuthProvider,
  AuthResult,
  AuthRouteHandlers,
  MagicLinkInput,
  PasswordResetInput,
  PasswordResetRequestInput,
  PasswordSignInInput,
  PasswordSignUpInput,
  SessionRenewal,
} from "../auth/provider";
export { readPatientAccount, readSession } from "../auth/session";
export {
  completePatientSignIn,
  patientLandingFor,
  requestPatientMagicLink,
  requestPatientPasswordReset,
  resetPatientPassword,
  signInPatient,
} from "../auth/patient-sign-in";
export { getPatientWaitingView } from "../db/services/patient-waiting";
export type { PatientWaitingView } from "../db/services/patient-waiting";
export { signUpPatient, validateSignup } from "../auth/patient-signup";
export type {
  PatientSignupInput,
  SignupData,
  SignupError,
  SignupValidation,
} from "../auth/patient-signup";
export {
  checkFileTakeover,
  issueActivationLink,
  requestFileClaim,
  takeOverPatientFile,
} from "../auth/patient-takeover";
export type {
  FileClaimRequest,
  TakeoverError,
  TakeoverInput,
  TakeoverLinkFor,
  TakeoverTarget,
} from "../auth/patient-takeover";
export type { AuthSession, Principal, PrincipalKind } from "../auth/session";
export { createNeonAuthProvider } from "../auth/adapters/neon-auth";

export {
  createPatientAccount,
  getPatientAccountByEmail,
  getPatientAccountByProfile,
  getPatientAccountBySubject,
} from "../db/services/patient-accounts";
export type { PatientFileClaim } from "../db/models/patient-file-claim";
export type { PatientAccountInput } from "../db/services/patient-accounts";
export { runInactivitySweep, setRetentionHold } from "../db/services/retention";
export type { InactivitySweepCounts } from "../db/services/retention";
export type { PatientAccount } from "../db/models/patient-account";

export {
  checkSignupConsents,
  consentText,
  consentTexts,
  currentConsentText,
} from "../consent";
export type { ConsentText, SignupConsentCheck } from "../consent";
export {
  careConsentInForce,
  consentsOf,
  insertConsent,
  recordConsent,
  withdrawConsent,
} from "../db/services/patient-consents";
export type {
  ConsentInput,
  ConsentWrite,
  WithdrawalInput,
} from "../db/services/patient-consents";
export type { PatientConsent } from "../db/models/patient-consent";

export {
  ADMIN_OPEN_TTL_SECONDS,
  SESSION_TTL_SECONDS,
  createOpenGrantToken,
  createSessionToken,
  verifyOpenGrantToken,
  verifySessionToken,
} from "../auth/session-token";

export {
  consoleMailer,
  createResendMailer,
  getMailer,
  isMailerRegistered,
  activationEmail,
  fileClaimEmail,
  operatorInvitationEmail,
  patientLinkEmail,
  registerMailer,
  sendEmail,
} from "../email";
export type { EmailMessage, Mailer, SendResult } from "../email";

/**
 * The files seam — apps register and call it through this entrypoint only, so
 * the registry they fill is the one `deletePatient` reads (a seam's registry
 * belongs to the entrypoint it was reached through; see AGENTS.md).
 */
export {
  answerUploadRequest,
  createVercelBlobFileStore,
  isFileStoreConfigured,
  registerFileStore,
  signedFileUrl,
} from "../files";

export {
  DEFAULTS as AI_DEFAULTS,
  MODELS,
  failedChecks,
  gatewayTextProviderFromEnv,
  generateJson,
  generateText,
  getTextProvider,
  isTextProviderRegistered,
  registerTextProvider,
  resolveModel,
} from "../ai";
export type {
  GenerateOptions,
  GenerationError,
  GenerationResult,
  ModelRole,
  ProviderReply,
  ProviderRequest,
  TextProvider,
} from "../ai";

export {
  DEFAULT_CONTEXT_PREAMBLE,
  contextBlocks,
  defaultContextBlocks,
  patientContextText,
} from "../ai";
export type {
  ContextBlock,
  ContextEssential,
  ContextGoal,
  ContextProfile,
  ContextRecommendationGroup,
  ContextSupplement,
  PatientContextInput,
  PatientContextOptions,
} from "../ai";

/*
 * The compatibility gate (REM-57). From the file and not from `../ai`: the gate
 * imports no seam.
 */
export { checkCompatibility, gateTags, mayBeShown } from "../ai/compatibility";
export type {
  GateFood,
  CompatibilityItem,
  CompatibilityReason,
  CompatibilityResult,
  CompatibilitySource,
  CompatibilityUnknown,
  CompatibilityUnknownKind,
  PatientSafetyData,
  SafetyAllergen,
  TotalEviction,
} from "../ai/compatibility";

/*
 * REMI's answer to a planned meal (REM-102). It calls `generateJson` of this
 * entrypoint: register the provider through `/server` (`apps/web/lib/ai.ts`).
 */
export {
  confirmPatientMeal,
  issueMealRetryTicket,
  suggestAnotherMeal,
  suggestPlannedMeal,
} from "./meals/suggest";

/*
 * The reading of a typed meal (REM-234, the flow `saisie`): « J'ai compris :
 * … » before the suggestion, and the list of the unknown words for the REMI
 * team in the console (admin only).
 */
export { readPatientMeal } from "./saisie/read";
export { listUnknownFoodTerms } from "./saisie/review-list";
export type { UnknownFoodTerm } from "../db/models/meal-reading";

/*
 * The model of each AI role, as a setting of the console. It calls the seam of
 * this entrypoint, as the meal suggestion does.
 */
export {
  listCatalogueModels,
  listRoleModels,
  resetRoleModel,
  setRoleModel,
  testRoleModel,
} from "./ai-models";

/*
 * The foods that REMI can use for a patient on a day (REM-196): the confirmed
 * foods « cuisinables » that the compatibility gate lets through, with their
 * marks. The read checks the actor (D-26, D-27).
 */
export { getAllowedFoods } from "./remi/foods";

/*
 * One recipe for the next meal of a patient (REM-198): the model chooses from
 * the allowed foods and writes the title and the steps, the code assembles and
 * checks. A failure is `upstream_failed`: the screen shows the message of
 * excuse. The read checks the actor (D-26, D-27).
 */
export { generatePatientRecipe } from "./remi/recipes";
export type { GenerateRecipeOptions } from "./remi/recipes";

/*
 * The diagnostic view of the engine (REM-212): the runs of REMI, the resolved
 * protocol that each one received, and the result of each check. For the REMI
 * team only: each function checks that the caller is an admin.
 */
export {
  DIAGNOSTIC_RUN_LIMIT,
  getDiagnosticRun,
  listDiagnosticRuns,
} from "./remi/diagnostic";
export type {
  DiagnosticOperator,
  DiagnosticRun,
  DiagnosticRunRow,
  DiagnosticStage,
} from "./remi/diagnostic";
export type {
  RemiRunStatus,
  RemiRunTrigger,
  RemiStageCheck,
  RemiStageKind,
  RemiStageOutcome,
} from "../db/models/remi-run";

/*
 * The table of the meal shares, as a setting of the console (REM-197).
 * `mealShareTable` is the read of a product call.
 */
export {
  getMealShareSetting,
  mealShareTable,
  resetMealShareTable,
  setMealShareTable,
} from "./meal-shares";

export { env, requireEnv } from "./env";
export type { ServerEnv } from "./env";
