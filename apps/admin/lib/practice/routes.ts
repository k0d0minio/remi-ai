import {
  Activity,
  BookOpen,
  Carrot,
  ChefHat,
  ClipboardCheck,
  Cpu,
  FileQuestionMark,
  Home,
  Inbox,
  Scale,
  ScrollText,
  Users,
  UsersRound,
} from "lucide-react";
import type { PracticeRoutes } from "@remi/practice/contract";

/**
 * The console's answer to `@remi/practice/routes` (`tsconfig.json` and
 * `next.config.ts` map the name to this file). The console's paths are the
 * paths of the package, with no prefix. It has the team controls, and it
 * accepts an invitation of both roles: an old practitioner invitation still
 * opens here (REM-217).
 */
export const practiceHref: PracticeRoutes["practiceHref"] = (path) => path;
export const signInHref: PracticeRoutes["signInHref"] = "/sign-in";
export const teamControls: PracticeRoutes["teamControls"] = true;
export const consolePages: PracticeRoutes["consolePages"] = true;
export const invitationRoles: PracticeRoutes["invitationRoles"] = ["admin", "practitioner"];
export const shell: PracticeRoutes["shell"] = {
  title: "Console REMI",
  badge: "admin",
  footer:
    "Console interne. Les données de cette console sont celles de vraies patientes et de vrais patients.",
};

/**
 * The console's whole surface. It is deliberately a few rows: this console is
 * Morgane's patient tool and the accounts that reach it, and nothing else. The
 * practitioner, pilot, support and flag screens that used to live here were
 * fixtures with no data behind them — they were deleted rather than hidden.
 *
 * Routes stay English and copy is French, per `CONVENTIONS.md`: a path is an
 * identifier, a label is what the reader reads.
 *
 * The icon is the component rather than a name, unlike the product app's nav —
 * admin has no locale dictionaries, so there is no serialisable-data constraint
 * to route around here.
 */
export const navSections: PracticeRoutes["navSections"] = [
  {
    title: "Suivi",
    items: [
      { href: "/", label: "Accueil", icon: Home },
      { href: "/patients", label: "Patients", icon: Users },
      // Beside Patients rather than under one: the library belongs to no
      // patient, which is the whole reason it is a library.
      { href: "/recipes", label: "Recettes", icon: ChefHat },
      // Reference data rather than a patient's: the CIQUAL table, read-only,
      // so a number the recipe step will use can be checked by hand.
      { href: "/aliments", label: "Aliments", icon: Carrot },
      // The part of the day that each meal carries (REM-197). It belongs to
      // no patient: one table for each file.
      { href: "/meal-shares", label: "Parts des repas", icon: Scale },
      // The dish skeletons that REMI generates from (REM-193). They belong
      // to no patient: each console account reads one and verifies it.
      { href: "/skeletons", label: "Canevas", icon: ClipboardCheck },
      // Beside them for the same reason: the nutrition corpus belongs to no
      // patient either. It is what REMI knows, not what anyone was told.
      { href: "/knowledge", label: "Connaissances", icon: BookOpen },
      // The waiting lists of the public site: who asked to be a pilot, who
      // asked a question, which practitioner wants in. Read here, answered
      // by email, marked here.
      { href: "/leads", label: "Liste d'attente", icon: Inbox },
    ],
  },
  {
    title: "Console",
    items: [
      { href: "/team", label: "Équipe", icon: UsersRound, adminOnly: true },
      // The model of each AI role. The page and each of its actions check the
      // role again: this row is only hidden from a practitioner.
      { href: "/ai-models", label: "Modèles d'IA", icon: Cpu, adminOnly: true },
      // What REMI received and checked for each run (REM-212): the resolved
      // protocol, each stage, each check. The page and the service check the
      // role again: this row is only hidden from a practitioner.
      {
        href: "/diagnostic",
        label: "Diagnostic REMI",
        icon: Activity,
        adminOnly: true,
      },
      // The words that REMI could not link to a food (REM-234, Q1). The page
      // and the service check the role again.
      {
        href: "/mots-inconnus",
        label: "Mots inconnus",
        icon: FileQuestionMark,
        adminOnly: true,
      },
      { href: "/audit", label: "Journal", icon: ScrollText },
    ],
  },
];
