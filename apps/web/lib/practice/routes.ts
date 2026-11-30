import { ChefHat, Home, Users } from "lucide-react";
import { localePath } from "@remi/services/shared";
import type { PracticeRoutes } from "@remi/practice/contract";
import { SIGN_IN_PATH } from "@/lib/patient-auth/paths";

/**
 * The product app's answer to `@remi/practice/routes` (`tsconfig.json` and
 * `next.config.ts` map the name to this file). Client components read it:
 * no server import here.
 *
 * The practitioner's space is `/fr/praticien` (REM-217). The package writes
 * the console's paths, and this file gives each one its French path here:
 * `/recipes` is `/recettes`, `/account` is `/compte`, `/patients/new` is
 * `/patients/nouveau`. The folders of `app/[locale]/praticien/` follow it.
 */
const BASE = localePath("fr", "/praticien");

const segments: Record<string, string> = {
  recipes: "recettes",
  account: "compte",
};

export const practiceHref: PracticeRoutes["practiceHref"] = (path) => {
  const cut = path.search(/[?#]/);
  const pathname = cut === -1 ? path : path.slice(0, cut);
  const rest = cut === -1 ? "" : path.slice(cut);
  const parts = pathname.split("/").filter(Boolean);
  const french = parts.map((part, index) =>
    index === 0
      ? (segments[part] ?? part)
      : index === 1 && parts[0] === "patients" && part === "new"
        ? "nouveau"
        : part,
  );
  return `${BASE}${french.length > 0 ? `/${french.join("/")}` : ""}${rest}`;
};

export const signInHref: PracticeRoutes["signInHref"] = localePath("fr", SIGN_IN_PATH);
export const teamControls: PracticeRoutes["teamControls"] = false;
export const consolePages: PracticeRoutes["consolePages"] = false;
export const invitationRoles: PracticeRoutes["invitationRoles"] = ["practitioner"];

export const navSections: PracticeRoutes["navSections"] = [
  {
    title: "Suivi",
    items: [
      { href: practiceHref("/"), label: "Accueil", icon: Home },
      { href: practiceHref("/patients"), label: "Patients", icon: Users },
      { href: practiceHref("/recipes"), label: "Recettes", icon: ChefHat },
    ],
  },
];

export const shell: PracticeRoutes["shell"] = {
  title: "Espace praticien",
  badge: null,
  footer:
    "Les données de cet espace sont celles de vraies patientes et de vrais patients.",
};
