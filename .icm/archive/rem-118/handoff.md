# Handoff rem-118

## Next action

Jamie lit la pull request #263, teste, puis coche Ready to merge. Ensuite : `release REM-118`.

## Ce qui change

- `packages/services/scripts/connection-retry.mjs` (nouveau) : la règle commune. 4 tentatives au plus, attentes de 2 s, 4 s et 8 s. Seule une erreur de connexion est relancée. La décision lit le texte de l'erreur et le SQLSTATE, jamais le code de sortie.
- `migrate.mjs` : relance `drizzle-kit migrate` après une coupure de connexion. Une migration en échec arrête le build à la première tentative.
- `verify.mjs` : relance la requête de vérification (un nouveau client `pg` par tentative).
- `.icm/docs/ENV.md` : les autres variables de l'intégration Neon (`PGHOST`, `POSTGRES_URL`, …) sont absentes de `turbo.json` volontairement.
- Décision de Jamie, 2026-11-30 : « Fresh run (a) ». L'ancienne branche de la PR #209 est conservée sous `archive/rem-118-pr-209`. Cette run repart de `main` et reprend la logique de #209 sur `db.sh build`.

Aucun utilisateur ne voit de différence : seul le build de l'admin change, et seulement quand la connexion à la base tombe.

## How to test

Ouvrez le journal du build de la préversion admin de la PR #263. Vous voyez la ligne `[db:migrate] ... applying the checked-in migrations` puis `[db:verify] schema verified`. Une ligne `attempt 1 of 4` n'apparaît que si la connexion tombe.

## Blockers

- none

## Do not touch

- none
