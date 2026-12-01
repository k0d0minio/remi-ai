# Spec: Le profil à risque (grossesse, trouble alimentaire, rénal, ≥ 75 ans) est saisi par le praticien

- ticket: REM-239
- requests: none
- touches: packages/services/src/db/schema.ts, packages/services/src/db/migrations/, packages/services/src/db/services/patient-risk-profile/, packages/services/src/shared/risk-profile.ts, packages/services/src/server/remi/protocol/load.ts, packages/services/src/server/remi/protocol/resolve.ts, packages/agent/flows/protocole/01-resoudre/, packages/practice/src/components/patients/file/, packages/practice/src/pages/patients/file.tsx, .icm/docs/design/moteur-nutritionnel.md
- complexity: standard

## Problem

REMI ne sait pas qu'un patient a un profil qui demande plus de prudence. Le protocole résolu
(REM-212) a déjà une place pour le profil à risque au niveau 1, mais aucune donnée ne la
remplit : le profil est toujours vide. Les contrôles de sécurité (§7, contrôles 8 et 11) et la
revue des plans (REM-202) ne peuvent donc pas s'y adapter.

## Proposed change

Le dossier du patient, côté praticien, a une partie « Profil à risque » près des données de
sécurité. Elle montre quatre lignes :

- **Grossesse** : vient de la situation particulière déjà saisie (un trimestre de grossesse).
  Le praticien la change à cet endroit (Q1).
- **Antécédent de trouble alimentaire** : une case que le praticien coche ou décoche.
- **Maladie rénale** : une case que le praticien coche ou décoche.
- **75 ans ou plus** : calculé depuis la date de naissance (Q2).

Le praticien enregistre le changement. Chaque changement garde qui l'a fait, quand et quelle ligne, dans le
journal d'audit. Le changement s'applique tout de suite, comme une allergie : il n'attend pas
une nouvelle validation du protocole (sécurité, niveau 1).

Le protocole résolu lit ce profil en direct. Son niveau 1 donne la liste des drapeaux actifs,
avec un identifiant stable pour chacun : `grossesse`, `trouble-alimentaire`, `renal`,
`75-ans-et-plus`. Les étapes en aval lisent ces identifiants, jamais la base.

Le choix de la relecture reste vide (Q3). Le patient ne voit jamais son profil (Q4).

## Acceptance criteria

- [ ] Sur le dossier d'un patient, le praticien coche « Antécédent de trouble alimentaire » et « Maladie rénale », enregistre, recharge la page : les deux cases restent cochées. Il les décoche, enregistre, recharge : elles sont décochées. (verify: operator)
- [ ] Un patient avec la situation « Grossesse, 2e trimestre » montre « Grossesse » dans son profil à risque. Avec la situation « Aucune », la ligne n'est pas active. (verify: operator)
- [ ] Un patient né il y a 76 ans montre « 75 ans ou plus ». Un patient sans date de naissance montre « Date de naissance non renseignée » à cet endroit. (verify: operator)
- [ ] Le protocole résolu d'un patient avec les quatre lignes actives contient les quatre identifiants dans `safety.riskProfile.flags`. Sans ligne active, la liste est vide. Un test le prouve. (verify: CI)
- [ ] Un changement du profil est visible dans le protocole résolu suivant, sans nouvelle validation du protocole. Un test le prouve. (verify: CI)
- [ ] Une écriture du profil par un compte patient, ou par un praticien sans accès au patient, est refusée. Un test le prouve. (verify: CI)
- [ ] Chaque changement enregistré écrit un événement d'audit avec l'auteur et le nom de chaque ligne changée, jamais sa valeur : le journal d'audit ne garde aucune donnée de santé. Un test le prouve. (verify: CI)
- [ ] Aucune page du patient ne montre le profil à risque. (verify: agent)
- [ ] La vue de diagnostic de la console montre les drapeaux du profil dans le protocole résolu d'une exécution. (verify: agent)

## Out of scope

- Le choix de la relecture (toutes les recettes ou un échantillon) et la relecture elle-même : REM-202.
- Les contrôles 8 (exclusions de grossesse) et 11 (vocabulaire de déficit) de l'étape `controle` : REM-195.
- L'effet du profil sur le texte de la suggestion de repas, au-delà de ce que REM-212 fait déjà.
- L'allaitement et les autres situations particulières : elles ne sont pas des drapeaux du profil.
- L'objectif calorique et la situation particulière elle-même : REM-211 et l'écran existant.
- Les contre-indications du niveau 1 : elles restent vides.

## Open questions

- Les libellés « Antécédent de trouble alimentaire » et « Maladie rénale » sont des choix d'ingénierie. Morgane peut les changer au test UAT sans changer le comportement.
- Une case jamais cochée et une case décochée donnent le même résultat : « non ». Le profil n'a pas d'état « non renseigné ». Une absence de profil n'est donc pas un manque d'information sur le dossier.

## Decisions

Jamie, 2026-12-01, in the chat. Each answer is the default of the spec.

- Q1: « Grossesse » vient de la situation particulière déjà saisie.
- Q2: « 75 ans ou plus » est calculé depuis la date de naissance.
- Q3: le choix de la relecture reste à REM-202.
- Q4: le patient ne voit jamais son profil à risque.
- Audit (révision du 2026-12-01, Jamie, dans le chat : « Field names only ») : l'événement nomme la ligne changée, jamais sa valeur, comme la réponse « Maladie cœliaque confirmée ».
