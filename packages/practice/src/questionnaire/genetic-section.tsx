"use client";

import { useState, useTransition, type ReactNode } from "react";
import {
  amy1aCategories,
  apoeGenotypes,
  dio2Categories,
  geneticTestAnswerLabels,
  geneticTestAnswers,
  type ConsentDecision,
  type Locale,
} from "@remi/services/shared";
import { Button } from "@remi/ui";
import { Typography } from "@remi/ui/server";
import { ChoiceAnswer } from "./choice-answer";
import { fill } from "./fill";
import { useQuestionnaire, type QuestionnaireSaves } from "./questionnaire-context";
import { SelectAnswer } from "./select-answer";
import type { GeneticConsentDecision } from "./state";
import type { QuestionnaireText } from "./text";

/** The genetic consent text as the page shows it. The server renders the body. */
export type GeneticConsentText = {
  version: string;
  /** The language of the text, sent back with the decision. */
  locale: string;
  /** The text's date, formatted for the page's language. */
  date: string;
  /** The `lang` of the text block: the text's language, not the page's. */
  lang: string;
  body: ReactNode;
};

/** The section's saved state, as the page read it. `""` is « Non renseigné ». */
export type GeneticValues = {
  geneticTest: string;
  /** The latest genetic consent decision, or null when there is none. */
  geneticConsent: ConsentDecision | null;
  apoe: string;
  dio2: string;
  amy1a: string;
};

type Genotype = Pick<GeneticValues, "apoe" | "dio2" | "amy1a">;

const emptyGenotype: Genotype = { apoe: "", dio2: "", amy1a: "" };

type Props = {
  locale: Locale;
  text: QuestionnaireText;
  values: GeneticValues;
  /**
   * The genetic consent text, rendered on the server. Null where the reader
   * cannot give the consent: the practitioner's questionnaire (REM-218).
   */
  consent: GeneticConsentText | null;
};

/**
 * « Tes informations génétiques » (story 4, `genotype-section`, REM-166). The
 * introduction says that the step is optional, then the test question, « Non
 * / Je ne sais pas » first. « Oui » shows the genetic consent. A `given`
 * consent shows the APOE, DIO2 and AMY1A drop-down lists, one choice each,
 * nothing pre-selected. « Non / Je ne sais pas » hides the rest at once: the
 * service keeps the values and leaves them out of every read and every
 * calculation, so the profile is DEFAULT again.
 *
 * Only the patient gives the consent. Without the panel (the practitioner's
 * questionnaire), « Oui » with no `given` consent shows `genetic.locked`.
 */
export const GeneticSection = ({ locale, text, values, consent }: Props) => {
  const { saves } = useQuestionnaire();
  const decide = saves.decideGeneticConsent;
  const panelText = text.genetic.consent;
  const [answer, setAnswer] = useState(values.geneticTest);
  const [decision, setDecision] = useState(values.geneticConsent);
  // The lists remount when they show again: they start from the last choice.
  const [genotype, setGenotype] = useState<Genotype>({
    apoe: values.apoe,
    dio2: values.dio2,
    amy1a: values.amy1a,
  });
  const decided = (next: GeneticConsentDecision) => {
    setDecision(next);
    // A refusal empties the three fields on the server.
    if (next !== "given") {
      setGenotype(emptyGenotype);
    }
  };

  return (
    <>
      <Typography as="p" size="base" tone="muted">
        {text.genetic.intro}
      </Typography>
      <ChoiceAnswer
        field="geneticTest"
        legend={text.labels.geneticTest}
        initial={values.geneticTest}
        onSelect={setAnswer}
        options={geneticTestAnswers.map((value) => ({
          value,
          label: geneticTestAnswerLabels[value][locale],
        }))}
      />
      {answer === "yes" ? (
        decision === "given" ? (
          <GenotypeLists
            text={text}
            genotype={genotype}
            onChange={(field, value) =>
              setGenotype((current) => ({ ...current, [field]: value }))
            }
          />
        ) : consent && decide && panelText ? (
          <GeneticConsentPanel
            text={text}
            panelText={panelText}
            consent={consent}
            decide={decide}
            refused={decision === "refused"}
            onDecided={decided}
          />
        ) : (
          <Typography as="p" size="sm" tone="muted" role="status">
            {text.genetic.locked}
          </Typography>
        )
      ) : null}
    </>
  );
};

type PanelText = NonNullable<QuestionnaireText["genetic"]["consent"]>;

type PanelProps = {
  text: QuestionnaireText;
  panelText: PanelText;
  consent: GeneticConsentText;
  decide: NonNullable<QuestionnaireSaves["decideGeneticConsent"]>;
  refused: boolean;
  onDecided: (decision: GeneticConsentDecision) => void;
};

/**
 * The genetic consent text and two buttons. Each tap records the decision with
 * the version and the language shown. After « Je refuse » the text and
 * « J'accepte » stay, so the patient can change their mind.
 */
const GeneticConsentPanel = ({
  text,
  panelText,
  consent,
  decide: record,
  refused,
  onDecided,
}: PanelProps) => {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const decide = (decision: GeneticConsentDecision) => {
    setError(null);
    startTransition(async () => {
      const result = await record(
        decision,
        consent.version,
        consent.locale,
      );
      if (result.ok) {
        onDecided(result.decision);
        return;
      }
      setError(
        result.error === "signed_out"
          ? text.errors.signed_out
          : panelText.decisionFailed,
      );
    });
  };
  const titleId = "genetic-consent-title";

  return (
    <section
      aria-labelledby={titleId}
      className="border-border flex flex-col gap-3 rounded-md border p-4"
    >
      <div className="flex flex-col gap-1">
        <Typography as="h3" id={titleId} size="base" weight="semibold">
          {panelText.title}
        </Typography>
        <Typography size="xs" tone="muted">
          {fill(panelText.version, {
            version: consent.version,
            date: consent.date,
          })}
        </Typography>
      </div>
      <Typography size="sm" tone="muted">
        {panelText.intro}
      </Typography>

      {/* Focusable so a keyboard can scroll it. Wide tables scroll inside it, never the page. */}
      <div
        lang={consent.lang}
        role="region"
        aria-label={panelText.title}
        tabIndex={0}
        className="border-border max-h-72 overflow-y-auto overflow-x-hidden rounded-sm border p-3 [&_table]:block [&_table]:overflow-x-auto"
      >
        {consent.body}
      </div>

      {refused ? (
        <Typography size="sm" role="status">
          {panelText.refused}
        </Typography>
      ) : null}
      {error ? (
        <Typography size="sm" className="text-error-text" role="alert">
          {error}
        </Typography>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          size="lg"
          className="min-h-11"
          disabled={pending}
          onClick={() => decide("given")}
        >
          {pending ? panelText.deciding : panelText.accept}
        </Button>
        {refused ? null : (
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="min-h-11"
            disabled={pending}
            onClick={() => decide("refused")}
          >
            {panelText.refuse}
          </Button>
        )}
      </div>
    </section>
  );
};

/** The three genes, named as the laboratory report names them. */
const genotypeLists = [
  { field: "apoe", name: "APOE", values: apoeGenotypes },
  { field: "dio2", name: "DIO2", values: dio2Categories },
  { field: "amy1a", name: "AMY1A", values: amy1aCategories },
] as const;

type ListsProps = {
  text: QuestionnaireText;
  genotype: Genotype;
  onChange: (field: keyof Genotype, value: string) => void;
};

/**
 * One drop-down list per gene, each on its own. A choice saves it. An
 * unanswered list stays empty: the first line of a list empties it again.
 */
const GenotypeLists = ({ text, genotype, onChange }: ListsProps) => (
  <div className="flex flex-col gap-3">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {genotypeLists.map(({ field, name, values }) => (
        <SelectAnswer
          key={field}
          field={field}
          label={name}
          options={values}
          initial={genotype[field]}
          emptyLabel={text.genetic.noResult}
          onSelect={(value) => onChange(field, value)}
        />
      ))}
    </div>
    <Typography as="p" size="sm" tone="muted">
      {text.genetic.listsNote}
    </Typography>
  </div>
);
