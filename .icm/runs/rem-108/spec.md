# Spec: REMI détient la table de référence des génotypes et propose la répartition, ou DEFAULT

- ticket: REM-108
- requests: none
- touches: packages/services/src/shared/genotype-macro-table.ts, packages/services/src/shared/genotype-macro-table.test.ts, packages/services/src/shared/macro-profile.ts, packages/services/src/shared/macro-profile.test.ts, packages/services/src/shared/calculations.ts, packages/services/src/shared/index.ts, packages/services/src/db/services/patient-calculations/, packages/services/src/db/schema.ts, packages/services/src/db/migrations/
- complexity: standard

## Problem

`macroProfile()` (récit 4) renvoie DEFAULT pour chaque trio de génotypes, parce qu'aucune table n'existe. Le récit 10 fournit la table. La procédure du 24 octobre la complète : 28 lignes de génotypes et la ligne DEFAULT, chacune avec une orientation, trois plages et un mode de validation médicale.

## Proposed change

REMI a la table de référence des génotypes dans un seul fichier de données : APOE, DIO2, AMY1A (une valeur, ou « toutes »), l'indice, l'orientation en français, la plage de glucides, la plage de lipides, la plage de protéines et le mode de validation médicale (`required`, `practitioner`, `none`). La source des lignes est Q2. La source des modes est Q1.

`macroProfile()` cherche le trio exact et donne sa ligne. Sans test génétique, sans consentement ou avec un trio incomplet, REMI donne DEFAULT (45 / 30 / 25, « Méditerranéen équilibré »). Un trio absent donne DEFAULT avec la raison `absent`. Rien n'est déduit d'une ligne voisine. Tant que l'indicateur de correspondance du laboratoire est désactivé, chaque trio donne DEFAULT avec la raison `mapping-unvalidated`. L'indicateur reste désactivé (question 3 de Morgane). E2/E4 donne des plages de glucides et de lipides vides, et des protéines de 20 à 25 %.

La proposition est enregistrée comme estimation dans une nouvelle ligne `macro` des calculs du patient, avec le trio, l'indice de la ligne et la raison. Le praticien ne voit rien de nouveau dans ce ticket : l'affichage est REM-109.

## Acceptance criteria

- [ ] Le fichier de données contient les 28 lignes de génotypes et la ligne DEFAULT, avec un test par ligne. (verify: CI)
- [ ] Un patient sans génotype obtient DEFAULT 45 / 30 / 25 et l'orientation « Méditerranéen équilibré ». (verify: CI)
- [ ] Un trio qui correspond à une ligne donne les trois plages de cette ligne, son orientation et son mode de validation, quand l'indicateur est activé. (verify: CI)
- [ ] Un trio absent de la table donne DEFAULT avec la raison `absent`. (verify: CI)
- [ ] Tant que l'indicateur de correspondance est désactivé, chaque trio donne DEFAULT avec la raison `mapping-unvalidated`. (verify: CI)
- [ ] E2/E4 donne des plages de glucides et de lipides vides et la plage de protéines de 20 à 25 %. (verify: CI)
- [ ] La ligne d'estimation `macro` garde le trio, l'indice de la ligne et la raison. La migration s'applique sur une base vide. (verify: CI)
- [ ] Les calculs existants (IMC, protéines, énergie) ne changent pas. (verify: CI)

## Out of scope

- Le résumé dans l'onglet « Calculs » et « Modifier » (REM-109).
- La génération (REM-110).
- L'activation de l'indicateur de correspondance : il attend la réponse de Morgane sur le laboratoire.
- LCT/MCM6.

## Open questions

- Q1 et Q2 sont dans le corps de la pull request. Chaque défaut est écrit ci-dessus.
- La page « Connaissances génotypes » écrit l'indice avec des flèches (« 3→3,5←4 »). Le fichier garde le texte de l'indice tel quel, et aucun calcul ne le lit.
