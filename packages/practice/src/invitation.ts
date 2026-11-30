/**
 * Where the product app accepts a practitioner's invitation, under its
 * locale prefix (REM-217). The console builds the link with `appHref("web",
 * …)`, and `apps/web/app/[locale]/praticien/invitation/[token]` answers it.
 * One home, so that the link and the route cannot drift apart.
 */
export const practitionerInvitationPath = (token: string) =>
  `/praticien/invitation/${token}`;
