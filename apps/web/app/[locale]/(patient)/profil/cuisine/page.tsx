import type { Metadata } from "next";
import NextLink from "next/link";
import {
  getPatientCookingProfile,
  patientActor,
} from "@remi/services/server";
import { localePath } from "@remi/services/shared";
import { Link, Typography } from "@remi/ui/server";
import { CookingForm } from "@/components/patient-cooking/cooking-form";
import { getContent } from "@/lib/content";
import { resolveLocale, type LocaleParams } from "@/lib/locale-params";
import { PROFILE_PATH } from "@/lib/patient-auth/paths";
import { requireActivePatient } from "@/lib/patient-auth/session";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<LocaleParams>;
}): Promise<Metadata> => {
  const locale = await resolveLocale(params);
  return { title: getContent(locale).patientCooking.metaTitle };
};

/**
 * « Mes réglages en cuisine » (REM-199), below the Profil tab. A quiet
 * setting: one entry on the Profil tab leads here, and nothing else does.
 *
 * The patient's id comes from the session, never from the address (D-26).
 */
const PatientCookingPage = async ({
  params,
}: {
  params: Promise<LocaleParams>;
}) => {
  const locale = await resolveLocale(params);
  const account = await requireActivePatient(locale);
  const patientId = account.patientProfileId;
  const text = getContent(locale).patientCooking;
  const profile = await getPatientCookingProfile(
    patientActor(patientId),
    patientId,
  );

  return (
    <div className="flex flex-col gap-6">
      <Link
        as={NextLink}
        href={localePath(locale, PROFILE_PATH)}
        variant="muted"
        className="inline-flex min-h-11 items-center self-start text-sm font-medium"
      >
        {text.backToProfile}
      </Link>
      <div className="flex flex-col gap-1">
        <Typography as="h1" size="2xl" weight="semibold">
          {text.title}
        </Typography>
        <Typography size="sm" tone="muted">
          {text.intro}
        </Typography>
      </div>
      {profile.ok ? (
        <CookingForm initial={profile.data} text={text} />
      ) : (
        <Typography tone="muted">{text.unavailable}</Typography>
      )}
    </div>
  );
};

export default PatientCookingPage;
