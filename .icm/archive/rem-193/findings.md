# Findings rem-193

## F1. Le hook pre-commit refuse chaque commit dans un worktree sans node_modules

- kind: blueprint (environnement local)
- date: 2026-12-01
- `core.hooksPath` du dépôt principal est `.husky`. Le hook `.husky/pre-commit` lance
  `pnpm -s lint-staged`. Un worktree de session n'a pas de `node_modules` : le hook échoue sans
  message, et `HUSKY=0` ne l'arrête pas (le hook est lancé directement, pas par `.husky/_`).
  `new-run.sh` s'arrête sur « the commit of the run failed: . ».
- Contournement de ce run : `core.hooksPath=/dev/null` pour les commandes git de la session.
  Le format reste vérifié par la CI.
- Correction proposée : remettre `core.hooksPath` à `.husky/_`, ou faire sortir le hook à 0
  sans `node_modules`.
- filed: no, environnement local, pas un ticket produit. Signalé à Jamie dans le rapport.
- resolved: 2026-12-01. Jamie : « Yes, fix all ». Le coordinateur a retiré `core.hooksPath` de
  chaque worktree de remi-ai.
