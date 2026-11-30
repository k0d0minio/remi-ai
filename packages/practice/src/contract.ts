import type { ComponentType } from "react";
import type { Actor, AuditAction, Operator } from "@remi/services/server";

/**
 * What an app gives this package. Two modules, one for each side:
 *
 * - `@remi/practice/host`: the server side. The operator session, the
 *   registration of the seams and the audit trail of the app.
 * - `@remi/practice/routes`: the isomorphic side. Where the pages answer and
 *   what the shell shows. Client components read it, so it holds no server
 *   import.
 *
 * Each app maps both names to its own files: `paths` in its `tsconfig.json`
 * and `turbopack.resolveAlias` in its `next.config.ts`. The files of this
 * package import the two names and never the app. Each app file ends with a
 * `satisfies` check against these types.
 */

export type AuditTarget = {
  type?: string;
  id?: string | null;
  /** How the target read at the time: a pseudonym, an email, a title. */
  label?: string;
  detail?: string;
};

export type PracticeHost = {
  /** The signed-in operator, or null. */
  getOperatorSession: () => Promise<Operator | null>;
  /** The operator boundary. Without a session it redirects to the sign-in. */
  requireOperator: () => Promise<Operator>;
  /** The second boundary, for the team controls. It redirects when refused. */
  requireAdmin: () => Promise<Operator>;
  /** The actor that every patient service takes (D-27). */
  actorOf: (operator: Operator) => Promise<Actor>;
  requireActor: () => Promise<Actor>;
  setSessionCookie: (operatorId: string) => Promise<void>;
  clearSession: () => Promise<void>;
  /** The cookie of one admin open (story 3). Only the console sets it. */
  setOpenGrantCookie: (operatorId: string, patientId: string) => Promise<void>;
  ensureDatabase: () => void;
  fileStoreReady: () => boolean;
  mailerReady: () => boolean;
  authProviderReady: () => boolean;
  /** The one way to write the audit trail. */
  audit: (
    operator: Operator | null,
    action: AuditAction,
    target?: AuditTarget,
  ) => Promise<void>;
};

export type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** Hidden from anyone who cannot manage accounts. */
  adminOnly?: boolean;
};

export type NavSection = {
  title: string;
  items: readonly NavItem[];
};

export type PracticeRoutes = {
  /**
   * The full path of a page of this package. The argument is the path of
   * the console (`/patients/<id>`). The app adds its own prefix.
   */
  practiceHref: (path: string) => string;
  /** Where a visitor with no session signs in. */
  signInHref: string;
  /**
   * True on the console only. It shows the team controls: the list of all
   * files, the admin open of a file with a reason, the retention hold.
   */
  teamControls: boolean;
  /**
   * True on the console: the pages that stay there (Aliments, Parts des
   * repas) can be linked. The app has no such page.
   */
  consolePages: boolean;
  /** Which roles may accept an invitation on this app. */
  invitationRoles: readonly ("admin" | "practitioner")[];
  navSections: readonly NavSection[];
  shell: {
    /** The words beside the menu button, in the header. */
    title: string;
    /** The badge beside the wordmark, or null. */
    badge: string | null;
    /** The small text at the foot of the sidebar. */
    footer: string;
  };
};
