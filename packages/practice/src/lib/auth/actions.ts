"use server";

import { redirect } from "next/navigation";
import { clearSession } from "@remi/practice/host";
import { signInHref } from "@remi/practice/routes";

/** Ends the operator session of this app and goes to its sign-in. */
export const signOutAction = async () => {
  await clearSession();
  redirect(signInHref);
};
