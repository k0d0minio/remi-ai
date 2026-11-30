# Handoff rem-216

## Next action

Jamie teste la preview `marketing`, coche Ready to merge, puis dit `release REM-216`.

## How to test

Sur la preview marketing, carte « REMI + analyse génétique » : la première ligne est « Consultation avec un médecin spécialisé en génotype », puis « Test ADN ciblé ». Dans « Comprendre l’analyse génétique », l’étape 1 de « Du test à votre assiette » est la consultation, l’étape 2 le test. Le mot « heure » n’apparaît plus pour cette consultation, ni dans « Pourquoi 349 € ? ».

## Choices to check

- Texte de l’étape 1 : « Avant le test, il fait le point avec vous. Ensuite, il interprète vos résultats et définit vos recommandations. » L’ancien texte disait seulement « interprète vos résultats », faux pour une consultation avant le test.
- « Pourquoi 349 € ? » : l’ordre suit aussi le pilote (consultation, puis test).
- La phrase d’accroche de la carte et l’intro de la section gardent leur ordre (« Un test ADN ciblé, un médecin spécialisé… »). Le ticket ne les nomme pas.
- La carte « REMI + consultation nutritionnelle » ne change pas.

## Blockers

- Linear : l’état du ticket n’a pas bougé et le finding F1 (CGV) n’est pas créé. Le classificateur de permissions a refusé l’écriture Linear.

## Do not touch

- `packages/services/src/consent/texts/cgv/1.fr-BE.md` : finding F1, nouvelle version des CGV dans un autre ticket.
