import { cookies } from "next/headers";
import type { PracticeHost } from "@remi/practice/contract";
import { audit } from "@/lib/audit";
import { setOpenGrantCookie, setSessionCookie } from "@/lib/auth/cookie";
import { authProviderReady } from "@/lib/auth/provider";
import {
  actorOf,
  getOperatorSession,
  requireActor,
  requireAdmin,
  requireOperator,
  SESSION_COOKIE,
} from "@/lib/auth/session";
import { ensureDatabase } from "@/lib/database";
import { fileStoreReady } from "@/lib/files";
import { mailerReady } from "@/lib/mailer";

/**
 * The console's answer to `@remi/practice/host` (`tsconfig.json` and
 * `next.config.ts` map the name to this file). Every value is the console's
 * own: its session cookie, its seams, its audit trail. Nothing here is new
 * behaviour: the package calls what the console called before REM-217.
 */
const clearSession = async () => {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
};

export {
  actorOf,
  audit,
  authProviderReady,
  clearSession,
  ensureDatabase,
  fileStoreReady,
  getOperatorSession,
  mailerReady,
  requireActor,
  requireAdmin,
  requireOperator,
  setOpenGrantCookie,
  setSessionCookie,
};

/** The compile-time check that this file keeps the contract. */
export const host = {
  actorOf,
  audit,
  authProviderReady,
  clearSession,
  ensureDatabase,
  fileStoreReady,
  getOperatorSession,
  mailerReady,
  requireActor,
  requireAdmin,
  requireOperator,
  setOpenGrantCookie,
  setSessionCookie,
} satisfies PracticeHost;
