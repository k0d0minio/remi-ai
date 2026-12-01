/**
 * The shape of the dictionary. The app is French only (Jamie, 2026-11-20):
 * `fr.ts` is the one dictionary, and a new text is one line here and one line
 * there. TypeScript is what guarantees no screen reads a label that is missing.
 *
 * It covers chrome — navigation, labels, headings, empty states — for both
 * surfaces.
 *
 * Note what is NOT here: a step's title, a recommendation's detail. Those are
 * data, not chrome — they come from the query layer in the
 * language they were written in, and translating them is a question for the
 * practitioner, not for a dictionary.
 */

import type {
  ConsentDecision,
  ConsentKey,
  FoodLimitLevel,
  LifestyleAdviceCategory,
  MealAlert,
  MealImprovementKind,
  RecommendationCategory,
  SignupField,
  StepStatus,
} from "@remi/services/shared";
import type {
  DateEntryText,
  PhoneEntryText,
  QuestionnaireText,
} from "@remi/practice/questionnaire/text";
import type { ConsentActionError } from "@/lib/consents/state";
import type { PlanMealError } from "@/lib/meals/state";
import type { SignInNotice } from "@/lib/patient-auth/paths";
import type {
  LinkRequestState,
  NewPasswordFormError,
  SignInFormError,
} from "@/lib/patient-auth/state";
import type { SignupFormError } from "@/lib/signup/state";
import type {
  ClaimRequestState,
  TakeoverFormError,
} from "@/lib/takeover/state";

/** What a form that sends a link can answer. */
type LinkStatus = NonNullable<LinkRequestState["status"]>;

export type NavItem = {
  /** Path without the locale prefix — the shell adds it. */
  href: string;
  /** Matches a key in the `icons` map in `components/shell/nav-icons.ts`. */
  icon: string;
  label: string;
};

export type PlaceholderContent = {
  title: string;
  body: string;
};

export type Content = {
  /**
   * The root layout's metadata. Here rather than hard-coded in `layout.tsx`
   * because a browser tab is copy like any other.
   */
  meta: {
    /** Follows the brand's title convention: rendered as "REMI — <title>". */
    title: string;
    description: string;
  };
  shell: {
    /** Announced to screen readers on the sidebar and the mobile panel. */
    navLabel: string;
    openNav: string;
    closeNav: string;
    skipToContent: string;
  };
  roles: {
    practitioner: string;
    patient: string;
    /** The dev-only affordance that flips between the two surfaces. */
    switchTo: string;
  };
  userMenu: {
    label: string;
    account: string;
    /** Heading over the link that leaves for the docs app. */
    help: string;
    documentation: string;
    signOut: string;
  };
  signIn: {
    /** Sits above the display headline on the brand panel. */
    eyebrow: string;
    /** The display headline. The sentence under it is the brand tagline. */
    headline: string;
    title: string;
    lead: string;
    email: string;
    emailPlaceholder: string;
    password: string;
    /** The role picker — a dev affordance, so both surfaces stay reachable. */
    roleLegend: string;
    roleHint: string;
    submit: string;
    pilotNote: string;
    /** The way out for someone who cannot get in — a separate app. */
    aboutLink: string;
  };
  patientNav: NavItem[];
  today: {
    title: string;
    lead: string;
    currentStep: string;
    stepProgress: string;
    noPlan: PlaceholderContent;
  };
  plan: {
    title: string;
    lead: string;
    /** Follows the clinic name: "<clinic> · consultation on 22 Jul 2026". */
    consultationOn: string;
    /** Prefixes the next consultation's date: "Review on 19 Aug 2026". */
    nextReview: string;
    categories: Record<RecommendationCategory, string>;
    disclaimer: PlaceholderContent;
    empty: PlaceholderContent;
  };
  steps: {
    title: string;
    lead: string;
    held: string;
    /** Prefixes a step's title in that step's progress bar label. */
    progressLabel: string;
    /** Follows the count in "4 / 14 days". */
    days: string;
    status: Record<StepStatus, string>;
    empty: PlaceholderContent;
  };
  /**
   * The page a practitioner's permanent sign-up link opens, at
   * `/inscription/[token]` (stories 1 and 2): the sign-up form. The
   * invalid-link copy lives in the route's `not-found.tsx`: a not-found
   * boundary receives no locale.
   */
  signupLink: {
    /** The page title in the browser tab. */
    metaTitle: string;
    title: string;
    /** Holds `{name}`: the practitioner's name. */
    intro: string;
    labels: Record<SignupField, string>;
    hints: { password: string };
    /** Holds `{fields}`: the refused fields' labels, joined. */
    summary: string;
    /** Holds `{field}`: the field's label. */
    required: string;
    invalid: Record<SignupField, string>;
    tooShort: string;
    /** A birth date of a person under 18: REMI is not for minors. */
    minor: string;
    form: Record<SignupFormError, string>;
    /**
     * The link after `form.already_registered`, to the sign-in page. The two
     * read as one message. Neither names any data of the existing file.
     */
    signIn: string;
    /**
     * After `form.file_exists`: the button that sends the one-time claim link
     * (`patient-takes-over-file`), and each answer of the request.
     */
    claim: {
      request: string;
      requesting: string;
      status: Record<Exclude<ClaimRequestState["status"], "idle">, string>;
    };
    submit: string;
    submitting: string;
    /** The consent step, before the form (story 3). */
    consent: {
      title: string;
      intro: string;
      /** The name of each consent, as the patient reads it. */
      names: Record<ConsentKey, string>;
      /** Holds `{version}` and `{date}`: the text's version and its date. */
      version: string;
      /** The names of the two documents that the box accepts (REM-9). */
      documents: { terms: string; privacy: string };
      /**
       * The one box. Holds `{terms}` and `{privacy}`: each becomes a link that
       * opens its document.
       */
      accept: string;
      continue: string;
      back: string;
    };
  };
  /**
   * The preparatory questionnaire (story 4), where a new patient lands after
   * sign-up. The type lives with the questionnaire, in `@remi/practice`
   * (REM-218): the practitioner's questionnaire has the same shape. The
   * questions are the patient's own, with « tu », so the texts live here.
   */
  questionnaire: QuestionnaireText & {
    metaTitle: string;
  };
  dateEntry: DateEntryText;
  phoneEntry: PhoneEntryText;
  /**
   * The patient's sign-in at `/connexion` (story 2): the password form, the
   * magic link and the notices the page can open with.
   */
  patientSignIn: {
    metaTitle: string;
    title: string;
    intro: string;
    /** The same form signs a practitioner in (REM-217). Neutral tone, « vous ». */
    practitionerIntro: string;
    emailLabel: string;
    passwordLabel: string;
    submit: string;
    submitting: string;
    form: Record<SignInFormError, string>;
    notices: Record<SignInNotice, string>;
    forgotLink: string;
    magicLink: {
      title: string;
      intro: string;
      submit: string;
      submitting: string;
      status: Record<LinkStatus, string>;
    };
    /** For a visitor with no account: it comes from the practitioner's link. */
    noAccount: string;
  };
  /** « Mot de passe oublié » at `/connexion/mot-de-passe-oublie`. */
  forgotPassword: {
    metaTitle: string;
    title: string;
    intro: string;
    emailLabel: string;
    submit: string;
    submitting: string;
    status: Record<LinkStatus, string>;
    back: string;
  };
  /** The page the reset link opens, at `/connexion/nouveau-mot-de-passe`. */
  newPassword: {
    metaTitle: string;
    title: string;
    intro: string;
    emailLabel: string;
    passwordLabel: string;
    passwordHint: string;
    submit: string;
    submitting: string;
    form: Record<NewPasswordFormError, string>;
    /** The link carries no token, or the identity store refused it. */
    invalidLink: string;
    requestAgain: string;
  };
  /**
   * The takeover of a practitioner-created file, at
   * `/inscription/reprendre/[token]` (`patient-takes-over-file`). The consent
   * step reuses `signupLink.consent`.
   */
  takeover: {
    metaTitle: string;
    title: string;
    /** Holds `{name}`: the patient's first name. */
    greeting: string;
    intro: string;
    passwordLabel: string;
    passwordHint: string;
    submit: string;
    submitting: string;
    form: Record<TakeoverFormError, string>;
    /** The link after `has_account`, to the sign-in page. */
    signIn: string;
    /** The page when the link served once or expired. */
    spent: string;
    /** The page when the file or its e-mail already holds an account. */
    hasAccount: string;
  };
  /**
   * Where an activated patient lands, at `/accueil`. A holding page until
   * `patient-home-navigation` builds the patient space.
   */
  patientHome: {
    metaTitle: string;
    title: string;
    comingSoon: string;
  };
  /** The tabs of the patient's shell. The layout puts each href under the locale. */
  patientTabs: NavItem[];
  patientShell: {
    /** `{name}` is the patient's first name. */
    greeting: string;
    /** The greeting when the patient's file has no first name. */
    greetingNoName: string;
    profileLink: string;
  };
  patientRecipes: {
    metaTitle: string;
    title: string;
    comingSoon: string;
    /** « Propose-moi une recette » (REM-198). */
    generate: {
      action: string;
      pending: string;
      pendingHint: string;
      /** The one message of a failed generation (Jamie, 2026-11-20). */
      apology: string;
    };
  };
  patientProfile: {
    metaTitle: string;
    title: string;
  };
  /**
   * « Mes recommandations » at `/profil/recommandations` (story 23). The
   * headings are Morgane's. The recommendations themselves are the
   * practitioner's text and are not in this dictionary.
   */
  /**
   * « Mes réglages en cuisine » at `/profil/cuisine` (REM-199): the three
   * questions of the level, the equipment and the preferred cuisines. The
   * questions and the options are the vocabulary of `@remi/services/shared`.
   */
  patientCooking: {
    metaTitle: string;
    title: string;
    intro: string;
    /** The entry on the Profil tab, and the line below it. */
    profileEntry: string;
    profileEntryHint: string;
    backToProfile: string;
    levelTitle: string;
    yes: string;
    no: string;
    /** `{level}` is the level's name. */
    levelResult: string;
    /** Under the level when no question has an answer. */
    levelDefault: string;
    equipmentTitle: string;
    /** `{list}` is the basic equipment. */
    equipmentDefault: string;
    cuisinesTitle: string;
    cuisinesHint: string;
    save: string;
    saving: string;
    saved: string;
    unavailable: string;
    errors: {
      signed_out: string;
      unavailable: string;
    };
  };
  patientRecommendations: {
    metaTitle: string;
    title: string;
    /** The entry on the Profil tab, and the line below it. */
    profileEntry: string;
    profileEntryHint: string;
    backToProfile: string;
    /** `{date}` is the day of the validated version. */
    updatedOn: string;
    /** No version is validated yet, or the version shows nothing. */
    empty: string;
    /** The validated version cannot be read. */
    unavailable: string;
    supplementsTitle: string;
    doseLabel: string;
    timingLabel: string;
    reasonLabel: string;
    lifestyleTitle: string;
    lifestyleCategories: Record<LifestyleAdviceCategory, string>;
    foodTitle: string;
    evictionsTitle: string;
    /** `{date}` is the last day of the eviction. */
    evictionUntil: string;
    /** `{date}` is the first day of an eviction that has not started. */
    evictionFrom: string;
    evictionDurable: string;
    favourTitle: string;
    limitTitle: string;
    limitLevels: Record<FoodLimitLevel, string>;
    /** Above the practitioner's recommendations of the category nutrition. */
    foodAdviceTitle: string;
    goalsTitle: string;
  };
  /**
   * The patient's own data on the Profil tab and at `/profil/mes-donnees`
   * (story 31, REM-85). The labels and the errors of the fields are those of
   * `questionnaire`: one field has one name.
   */
  patientPersonalData: {
    /** The patient's file cannot be read. */
    unavailable: string;
    /** A value that the file does not hold. */
    empty: string;
    edit: string;
    /** The accessible name of « Modifier ». `{label}` is the field's name. */
    editLabel: string;
    save: string;
    saving: string;
    cancel: string;
    personalTitle: string;
    personalIntro: string;
    phoneSaved: string;
    dataTitle: string;
    dataIntro: string;
    rows: {
      weight: string;
      desiredWeight: string;
      activityLevel: string;
      diet: string;
      allergies: string;
      intolerances: string;
      medications: string;
      supplements: string;
    };
    /** `{value}` is a weight with a comma. */
    kilograms: string;
    /** « Autre » and what the patient wrote. */
    dietWithNote: string;
    weightSaved: string;
    /** The entry to `/profil/mes-donnees`, and the line below it. */
    dataLink: string;
    dataLinkHint: string;
    accountTitle: string;
    consentTitle: string;
    dataPage: {
      metaTitle: string;
      title: string;
      intro: string;
      foodTitle: string;
      /** After a saved change of the diet, the allergies or the intolerances. */
      foodSaved: string;
      otherTitle: string;
    };
  };
  /** The sign-out button on the pages behind the patient session. */
  signOut: string;
  /**
   * The waiting screen at `/attente` (story 22): from a complete questionnaire
   * to the activation.
   */
  patientWaiting: {
    metaTitle: string;
    title: string;
    body: string;
    /** Above the practitioner's name. */
    practitionerLabel: string;
    /** Above the appointment date. Shown only when a date is set. */
    appointmentLabel: string;
    /** Says that the answers stay editable. Above the link. */
    questionnaireHint: string;
    questionnaireLink: string;
  };
  /**
   * The meal block of `/accueil` (stories 28 and 31). The question is the
   * page's title and the label of the field.
   */
  patientMeal: {
    question: string;
    hint: string;
    placeholder: string;
    /** The charter's label of the home page's one dominant button (8.1). */
    submit: string;
    submitting: string;
    /** `{count}` is the number of characters left. Shown near the limit only. */
    remaining: string;
    errors: Record<PlanMealError, string>;
    /**
     * « J'ai compris : … » (REM-234): the meal as REMI understood it, before
     * the suggestion. The patient confirms it or corrects it.
     */
    understanding: {
      title: string;
      /** Before the list of the foods. */
      lead: string;
      /** `{quantity}` and `{food}`: a food with the quantity that the patient wrote. */
      withQuantity: string;
      /** `{written}` is the patient's words of an unknown item. */
      unknown: string;
      /** Under an unknown item. */
      unknownHint: string;
      /** The visible label of the button that opens the choices of one food. */
      fix: string;
      /** Its accessible name: `{food}` is the food. */
      correct: string;
      /** Above the alternatives of one food. */
      alternativesTitle: string;
      remove: string;
      removed: string;
      undo: string;
      confirm: string;
      confirming: string;
      editText: string;
      /** The patient removed each food. */
      empty: string;
      /** The text describes no food, or REMI could not read it. */
      unclear: string;
      /** The server refused the answer, or the connection failed. */
      failed: string;
    };
    /** After a save: the record, then REMI's answer (REM-102). */
    saved: {
      title: string;
      mealLabel: string;
      another: string;
      suggestion: {
        alertTitle: string;
        /** `{food}` is the part of the meal, in the patient's own words. */
        alerts: Record<MealAlert["source"], string>;
        /** `{food}` is a part of the meal that can hold an excluded food. */
        trace: string;
        /** `{foods}` is a list of foods that the model named. Never a certainty. */
        toCheck: string;
        /** `{food}` is an item that REMI could not check, in the patient's words (REM-234). */
        unchecked: string;
        checkIngredients: string;
        goodTitle: string;
        improveTitle: string;
        /** `{food}`, and `{replaces}` for a replacement. */
        kinds: Record<MealImprovementKind, string>;
        /** `{basis}` is the validated item, in the practitioner's words. */
        basis: string;
        aligned: string;
        /** The safety message: REMI has no improvement that the gate confirms. */
        withheld: string;
        noProtocol: string;
        addressAlert: string;
        unclear: string;
        unavailable: string;
        /**
         * The patient's answer to a suggestion (REM-103, story 28). The only
         * feedback of the patient space (story 30).
         */
        feedback: {
          accept: string;
          decline: string;
          /** After « Pas pour moi » on the first suggestion. */
          declined: string;
          another: string;
          anotherPending: string;
          /** The second generation showed no other improvement. */
          noOther: string;
          closing: string;
        };
      };
    };
  };
  /**
   * The one page of an old token link `/p/[token]` (story 31, REM-86): the
   * space moved to the account. No patient data.
   */
  tokenLinkMoved: {
    metaTitle: string;
    title: string;
    body: string;
    /** The link to the sign-in page. */
    signIn: string;
    /** For a patient with no account: the practitioner's invitation. */
    noAccount: string;
  };
  /**
   * The recipe page of the patient and the list that opens it (REM-94, story
   * 25). The recipe itself is not in this dictionary.
   */
  patientRecipeCard: {
    metaTitle: string;
    back: string;
    /** The label of a recipe that REMI generated for the patient. */
    proposedByRemi: string;
    /** The label of a recipe of the library that the practitioner gave. */
    chosenByPractitioner: string;
    justificationTitle: string;
    prep: string;
    cook: string;
    portions: string;
    /** A time that the recipe does not give: no value is invented (D-30). */
    notEntered: string;
    ingredientsTitle: string;
    ingredientsForOne: string;
    /** `{count}` is the number of portions, 2 or more. */
    ingredientsForMany: string;
    stepsTitle: string;
    /** The recipe is the patient's, and the compatibility gate refuses it. */
    withheldTitle: string;
    withheld: string;
    /** The safety data could not be read: no recipe shows. */
    unavailable: string;
    list: {
      /** `{time}` is the preparation and the cooking together. */
      totalTime: string;
      withheldOne: string;
      /** `{count}` is the number of recipes that do not show, 2 or more. */
      withheldMany: string;
      unavailable: string;
    };
  };
  /**
   * « Mes consentements » on the Profil tab, and the consent screen at
   * `/consentement` (REM-43). The names of the consents and the line of a
   * text's version are those of `signupLink.consent`.
   */
  patientConsents: {
    intro: string;
    /** `{date}` is the day of the decision. `none`: no decision recorded. */
    states: Record<ConsentDecision, string> & { none: string };
    /**
     * The decision line of accepted terms, the CGV (REM-207). `{date}` is the
     * day of the acceptance.
     */
    accepted: string;
    /** `{version}` is the version of the text of the decision. */
    version: string;
    /** A consent that the practitioner recorded: no text is stored. */
    legacyVersion: string;
    reread: string;
    /** For a screen reader. Holds `{name}`: the consent's name. */
    rereadLabel: string;
    withdraw: string;
    /** For a screen reader. Holds `{name}`. */
    withdrawLabel: string;
    confirmTitle: string;
    /**
     * The consequence of a withdrawal, in one sentence. Accepted terms (the
     * CGV) are not withdrawn, so they have none (REM-207).
     */
    consequences: Record<Exclude<ConsentKey, "cgv">, string>;
    /** The withdrawal does not change what was done before. */
    past: string;
    confirm: string;
    withdrawing: string;
    cancel: string;
    give: string;
    /** For a screen reader. Holds `{name}`. */
    giveLabel: string;
    giveIntro: string;
    giveConfirm: string;
    giving: string;
    errors: Record<ConsentActionError, string>;
    /** The deletion of the account stays a request by e-mail. */
    deletion: string;
    /** The screen of a patient whose care consent is not in force. */
    pause: {
      metaTitle: string;
      title: string;
      /** `{date}` is the day of the withdrawal. */
      withdrawn: string;
      /** No care consent was recorded, or it was refused. */
      missing: string;
      stopsTitle: string;
      stops: readonly string[];
      staysTitle: string;
      stays: string;
      againTitle: string;
      again: string;
      consentsTitle: string;
    };
  };
};
