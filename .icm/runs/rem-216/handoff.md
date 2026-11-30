# Handoff rem-216

## Next action

Jamie teste la preview `marketing`, coche Ready to merge, puis dit `release REM-216`.

## How to test

Sur la preview marketing, carte « REMI + analyse génétique » : la première ligne est « Consultation avec un médecin spécialisé en génotype », puis « Test ADN ciblé ». Dans « Comprendre l’analyse génétique », l’intro, l’étape 1 et « Pourquoi 349 € ? » nomment le médecin avant le test, sans « une heure ». Sur la page CGV, la date est 30.11.2026 et l’offre génétique a le même ordre.

## Decisions (Jamie, 2026-11-30, in chat)

- Texte de l’étape 1 : garder « Avant le test, il fait le point avec vous. Ensuite, il interprète vos résultats et définit vos recommandations. »
- Le médecin avant le test, partout : la phrase d’accroche de la carte et l’intro de la section suivent aussi.
- Les CGV dans ce PR : version 2 du texte de consentement `cgv` (`packages/services/src/consent/texts/cgv/2.fr-BE.md`), même ordre, sans « une heure ». La page CGV du site lit les offres de `landing.ts`. Sa date passe au 30.11.2026. Un nouvel inscrit accepte la version 2. Les lignes déjà acceptées gardent la version 1.
- La carte « REMI + consultation nutritionnelle » ne change pas.

## Blockers

- Linear : l’état du ticket n’a pas bougé. Le classificateur de permissions a refusé l’écriture Linear.

## Do not touch

- none

## Permission rule (Jamie, 2026-11-30, in chat: "Yes, add rule")

- `.claude/settings.json` allows `~/baxter_live/system/bin/baxter_tool run linear *`. A session makes its Linear acts (`features/linear-writes.md`) without a refusal of the auto-mode classifier.
