import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getInvitationByToken } from "@remi/services/server";
import { userMessage } from "@remi/services/shared";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Card,
  CardContent,
  Typography,
  Wordmark,
} from "@remi/ui/server";
import { AcceptForm } from "../components/account/accept-form";
import {
  roleDescriptions,
  roleLabels,
} from "../components/account/vocabulary";
import { ensureDatabase, getOperatorSession } from "@remi/practice/host";
import {
  invitationRoles,
  practiceHref,
  shell,
} from "@remi/practice/routes";

export const metadata: Metadata = {
  title: "Invitation",
};

type Params = { token: string };

/**
 * Accepting an invitation. The route lives outside the operator boundary of
 * its app, for the same reason as the sign-in: it is reached by someone who
 * has no session yet, so it cannot live behind the guard.
 *
 * Each app accepts only its own roles (`invitationRoles`, REM-217): the
 * product app a practitioner, the console an admin or a practitioner. An
 * invitation of another role reads as a link of the other app. The action
 * checks the role again.
 *
 * The token in the path is the whole credential. It resolves to an invitation
 * or it does not, and the three ways it can fail are told apart on purpose: an
 * expired link is something the reader can act on, unlike a wrong one.
 */
const Invitation = async ({ params }: { params: Promise<Params> }) => {
  const { token } = await params;

  // Someone already signed in following an invite link has no business
  // creating a second account from this browser.
  if (await getOperatorSession()) {
    redirect(practiceHref("/"));
  }

  ensureDatabase();
  const result = await getInvitationByToken(token);
  const otherApp = result.ok && !invitationRoles.includes(result.data.role);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-8">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Wordmark />
          <Typography size="sm" tone="muted">
            {shell.title} — accès sur invitation.
          </Typography>
        </div>

        <Card>
          <CardContent className="flex flex-col gap-4">
            {result.ok && !otherApp ? (
              <>
                <div className="flex flex-col gap-1">
                  <Typography as="h1" size="lg" weight="semibold">
                    Créer votre accès
                  </Typography>
                  <Typography size="sm" tone="muted">
                    {roleLabels[result.data.role]} —{" "}
                    {roleDescriptions[result.data.role]}
                  </Typography>
                </div>
                <AcceptForm
                  token={token}
                  email={result.data.email}
                  suggestedName={result.data.name}
                />
              </>
            ) : (
              <>
                <Typography as="h1" size="lg" weight="semibold">
                  Ce lien ne fonctionne pas
                </Typography>
                <Alert variant="warning">
                  <AlertTitle>
                    {result.ok
                      ? "Cette invitation s'ouvre dans la console."
                      : userMessage(result)}
                  </AlertTitle>
                  <AlertDescription>
                    Demandez une nouvelle invitation à la personne qui gère la
                    console.
                  </AlertDescription>
                </Alert>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
};

export default Invitation;
