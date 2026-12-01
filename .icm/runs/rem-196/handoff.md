# Handoff rem-196

## Next action

Jamie teste la section « Aliments permis » sur la prévisualisation de la console, coche
Ready to merge sur la pull request #268, puis dit `release REM-196`.

## How to test

Dans la console, ouvrir la fiche d'un patient de test, segment Dossier, ligne « Aliments
permis ». La liste montre les aliments permis avec leurs marques, et « Aliments retirés »
replié avec la raison de chacun. Choisir un autre jour change la saison et les évictions.

## Critères d'acceptation

- CI (verte au commit 82b3cb1, run 46557823600) : liste sans aliment refusé par le contrôle (allergie,
  intolérance, régime, éviction) ; éviction terminée, future, finie non terminée (Q1) ;
  marques favoriser, limiter avec niveau, repère belge seulement là où le protocole ne dit
  rien, saison ; « pas de liste » pour une intolérance sans table et pour une réponse
  manquante ; aliment non confirmé jamais listé ; contrat `generation/01-aliments-permis`
  relié à son code (`code-steps.test.ts`) ; lecture dans le périmètre (D-26, D-27) par
  `loadProtocolSources`.
- agent : non vérifié. `review-shots` n'a pris aucune image : la prévisualisation et la console
  demandent une connexion. Jamie vérifie la section au test.

## Écarts avec la spec

- La section est dans `packages/practice/` (la fiche patient y vit depuis REM-217), pas
  dans `apps/admin/app/(admin)/patients/[id]/`. La console et l'app produit la montrent.
- Le contrôle de compatibilité lit les évictions de la version validée et de la copie de
  travail : `gateSafetyOf` de `server/remi/protocol/resolve.ts` (même ensemble que le
  protocole résolu).
- La console appelle la fonction pure, sans écrire le journal (hors périmètre de la spec).

## Blockers

- Ready to merge n'est pas coché.

## Do not touch

- Les types des valeurs CIQUAL (REM-235).
- Le contrôle de compatibilité `packages/services/src/ai/compatibility.ts`.
