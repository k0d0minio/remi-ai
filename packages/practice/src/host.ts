import type { PracticeHost } from "./contract";

/**
 * The placeholder of `@remi/practice/host`. Each app replaces this module
 * with its own file (`contract.ts` says how). It exists so that the package
 * type-checks alone, and so that an app that forgets the alias fails loudly
 * at the first call rather than quietly.
 */
const unbound = (): never => {
  throw new Error(
    "@remi/practice/host is not mapped by this app. Map it in tsconfig.json and next.config.ts (packages/practice/AGENTS.md).",
  );
};

export const getOperatorSession: PracticeHost["getOperatorSession"] = unbound;
export const requireOperator: PracticeHost["requireOperator"] = unbound;
export const requireAdmin: PracticeHost["requireAdmin"] = unbound;
export const actorOf: PracticeHost["actorOf"] = unbound;
export const requireActor: PracticeHost["requireActor"] = unbound;
export const setSessionCookie: PracticeHost["setSessionCookie"] = unbound;
export const clearSession: PracticeHost["clearSession"] = unbound;
export const setOpenGrantCookie: PracticeHost["setOpenGrantCookie"] = unbound;
export const ensureDatabase: PracticeHost["ensureDatabase"] = unbound;
export const fileStoreReady: PracticeHost["fileStoreReady"] = unbound;
export const mailerReady: PracticeHost["mailerReady"] = unbound;
export const authProviderReady: PracticeHost["authProviderReady"] = unbound;
export const audit: PracticeHost["audit"] = unbound;
