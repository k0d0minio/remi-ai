import { practiceHref } from "@remi/practice/routes";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import NextLink from "next/link";
import { Typography } from "@remi/ui/server";
import { NewPatientSteps } from "../../components/patients/new-patient-steps";

export const metadata: Metadata = {
  title: "Nouveau patient",
};

const NewPatient = () => (
  <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
    <div className="flex flex-col gap-2">
      <NextLink
        href={practiceHref("/patients")}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex w-fit items-center gap-1.5 rounded-sm text-sm transition-colors duration-[--duration-fast] focus-visible:outline-none focus-visible:ring-[3px]"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Patients
      </NextLink>
      <Typography as="h1" size="2xl" weight="semibold">
        Nouveau patient
      </Typography>
      <Typography size="sm" tone="muted">
        Trois étapes courtes. Seul le pseudonyme est requis. Le reste du
        questionnaire se complète ensuite sur le dossier. Aucun e-mail ne part.
      </Typography>
    </div>

    <NewPatientSteps />
  </div>
);

export default NewPatient;
