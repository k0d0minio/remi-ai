import type { PracticeRoutes } from "./contract";

/**
 * The placeholder of `@remi/practice/routes`. Each app replaces this module
 * with its own file (`contract.ts` says how). The values here only let the
 * package type-check alone: no app ships them.
 */
export const practiceHref: PracticeRoutes["practiceHref"] = (path) => path;
export const signInHref: PracticeRoutes["signInHref"] = "/";
export const teamControls: PracticeRoutes["teamControls"] = false;
export const consolePages: PracticeRoutes["consolePages"] = false;
export const invitationRoles: PracticeRoutes["invitationRoles"] = [];
export const navSections: PracticeRoutes["navSections"] = [];
export const shell: PracticeRoutes["shell"] = {
  title: "",
  badge: null,
  footer: "",
};
