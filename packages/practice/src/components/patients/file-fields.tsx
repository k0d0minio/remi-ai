import type { PatientProfile } from "@remi/services/shared";
import { patientSexes } from "@remi/services/shared";
import { Field, Input } from "@remi/ui/server";
import { ChoiceCards } from "./choice-cards";
import { MandatoryLabel } from "./form-groups";
import { patientSexLabels } from "./vocabulary";

type PseudonymProps = {
  initial?: string;
  error?: string;
};

/**
 * The working name. The only field that a save requires. The edit form and
 * the steps of « Nouveau patient » (REM-219) share it.
 */
export const PseudonymField = ({ initial = "", error }: PseudonymProps) => (
  <Field
    id="pseudonym"
    error={error}
    label={<MandatoryLabel>Pseudonyme</MandatoryLabel>}
    hint="Le nom de travail — le seul que l'IA de REMI pourra un jour voir. Le seul champ requis pour enregistrer."
  >
    <Input id="pseudonym" name="pseudonym" required defaultValue={initial} />
  </Field>
);

type SexProps = { initial?: PatientProfile["sex"] };

/** The person's sex, as identity. The calculation reads « Profil ». */
export const SexField = ({ initial }: SexProps) => (
  <ChoiceCards
    name="sex"
    legend="Sexe"
    hint="L'identité de la personne. Le calcul utilise la réponse du groupe « Profil »."
    emptyValue="unspecified"
    initial={initial}
    options={patientSexes
      .filter((sex) => sex !== "unspecified")
      .map((sex) => ({
        value: sex,
        label: patientSexLabels[sex],
      }))}
  />
);
