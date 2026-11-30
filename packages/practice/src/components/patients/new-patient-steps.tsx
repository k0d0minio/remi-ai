"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { Button } from "@remi/ui";
import {
  Alert,
  AlertDescription,
  Progress,
  Typography,
} from "@remi/ui/server";
import {
  savePatientAction,
  type PatientFormState,
} from "../../lib/patients/actions";
import { PseudonymField, SexField } from "./file-fields";
import {
  ContactFields,
  NameFields,
  ProfileFields,
  type FieldErrors,
} from "./questionnaire-fields";

const initial: PatientFormState = { error: null, saved: false };

/**
 * The steps of « Nouveau patient » (REM-219, Q1: Jamie, 2026-11-30). The
 * rest of the questionnaire is completed on the file, after the create.
 * `fields` names each field of the step, to open the step of a refusal.
 */
const steps = [
  {
    title: "Identité",
    fields: ["pseudonym", "firstName", "lastName", "birthDate", "sex"],
  },
  { title: "Contact", fields: ["email", "phone"] },
  {
    title: "Profil",
    fields: [
      "sexForCalculation",
      "heightCm",
      "weightKg",
      "activityLevel",
      "desiredWeightKg",
    ],
  },
] as const;

const lastStep = steps.length - 1;

type Control = HTMLInputElement | HTMLTextAreaElement;

/**
 * The French sentence of a field that the browser finds not valid. The
 * browser's own bubble speaks the browser's language, so the form says it.
 */
const problemOf = (control: Control): string | null => {
  const { validity } = control;
  if (control.required && control.value.trim() === "") {
    return "Ce champ est requis.";
  }
  if (validity.typeMismatch && control.type === "email") {
    return "Cette adresse e-mail n'est pas valide.";
  }
  if (validity.rangeUnderflow && "min" in control) {
    return `La valeur minimale est ${control.min}.`;
  }
  if (validity.rangeOverflow && "max" in control) {
    return `La valeur maximale est ${control.max}.`;
  }
  return validity.valid ? null : "Cette valeur n'est pas valide.";
};

/** The fields of one step that the browser can check, with their problem. */
const problemsIn = (section: HTMLElement | null): Record<string, string> => {
  const problems: Record<string, string> = {};
  const controls = section?.querySelectorAll<Control>(
    "input[name], textarea[name]",
  );
  for (const control of controls ?? []) {
    const problem = control.disabled ? null : problemOf(control);
    if (problem && !problems[control.name]) {
      problems[control.name] = problem;
    }
  }
  return problems;
};

const stepOf = (field: string) =>
  steps.findIndex((step) =>
    (step.fields as readonly string[]).includes(field),
  );

/**
 * « Nouveau patient » in steps, with a progress bar (REM-219). « Continuer »
 * checks the fields of the step before the next one. The file is created at
 * the last step only, by the same action as the edit form, so the rules of a
 * create do not change: a known e-mail opens that file, the e-mail of a
 * console account is refused.
 *
 * One form holds every step. A step that does not show is `hidden`, so its
 * answers stay in the form and post with the last step.
 */
export const NewPatientSteps = () => {
  const formRef = useRef<HTMLFormElement>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [refusal, setRefusal] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const moved = useRef(false);

  // After a change of step, the reader starts at the top of the step.
  useEffect(() => {
    if (moved.current) {
      sectionRefs.current[current]?.focus();
    }
  }, [current]);

  const goTo = (index: number) => {
    moved.current = true;
    setCurrent(index);
  };

  /** Shows the problems and focuses the first one. True when there is none. */
  const check = (index: number) => {
    const problems = problemsIn(sectionRefs.current[index] ?? null);
    const names = Object.keys(problems);
    if (names.length === 0) {
      return true;
    }
    setErrors(problems);
    goTo(index);
    const first = formRef.current?.elements.namedItem(names[0] ?? "");
    if (first instanceof HTMLElement) {
      // The step shows first, then the field takes the focus.
      requestAnimationFrame(() => first.focus());
    }
    return false;
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRefusal(null);
    if (!check(current)) {
      return;
    }
    if (current < lastStep) {
      setErrors({});
      goTo(current + 1);
      return;
    }
    // Every step again: nothing posts while one field is not valid.
    const invalid = steps.findIndex((_, index) => !check(index));
    if (invalid !== -1) {
      return;
    }
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      // A create redirects to the new file, so only a refusal comes back.
      const state = await savePatientAction(initial, data);
      const message = state.error ?? "L'enregistrement a échoué.";
      const index = state.field ? stepOf(state.field) : -1;
      if (state.field && index !== -1) {
        setErrors({ [state.field]: message });
        goTo(index);
        return;
      }
      setRefusal(message);
    });
  };

  /** A field that changes loses its message. */
  const clearError = (event: FormEvent<HTMLFormElement>) => {
    const name = (event.target as Partial<Control>).name;
    if (name && errors[name]) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[name];
        return next;
      });
    }
  };

  const step = steps[current] ?? steps[0];
  const stepLabel = `Étape ${current + 1} sur ${steps.length}`;

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onInput={clearError}
      noValidate
      className="@container flex w-full max-w-2xl flex-col gap-6"
    >
      <div className="flex flex-col gap-2">
        <Progress
          value={((current + 1) / steps.length) * 100}
          label="Progression de la création du dossier"
          aria-valuetext={stepLabel}
        />
        <Typography as="p" size="sm" tone="muted">
          {stepLabel}
        </Typography>
      </div>

      <Typography as="h2" size="xl" weight="semibold">
        {step.title}
      </Typography>

      <section
        ref={(node) => {
          sectionRefs.current[0] = node;
        }}
        hidden={current !== 0}
        aria-label={steps[0].title}
        tabIndex={-1}
        className="flex flex-col gap-4 focus-visible:outline-none"
      >
        <PseudonymField error={errors.pseudonym} />
        <div className="@xl:grid-cols-2 grid gap-4">
          <NameFields errors={errors} />
        </div>
        <SexField />
      </section>

      <section
        ref={(node) => {
          sectionRefs.current[1] = node;
        }}
        hidden={current !== 1}
        aria-label={steps[1].title}
        tabIndex={-1}
        className="@xl:grid-cols-2 grid gap-4 focus-visible:outline-none"
      >
        <ContactFields errors={errors} />
      </section>

      <section
        ref={(node) => {
          sectionRefs.current[2] = node;
        }}
        hidden={current !== 2}
        aria-label={steps[2].title}
        tabIndex={-1}
        className="flex flex-col gap-4 focus-visible:outline-none"
      >
        <ProfileFields careConsentGiven={false} errors={errors} />
      </section>

      {refusal ? (
        <Alert variant="error" role="alert">
          <AlertDescription>
            Rien n&apos;a été enregistré. {refusal} Vos réponses restent dans
            le formulaire.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-2">
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {current < lastStep
            ? "Continuer"
            : pending
              ? "Création…"
              : "Créer le dossier"}
        </Button>
        {current > 0 ? (
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => {
              setErrors({});
              setRefusal(null);
              goTo(current - 1);
            }}
          >
            Retour
          </Button>
        ) : null}
      </div>
    </form>
  );
};
