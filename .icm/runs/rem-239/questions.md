### Q1. D'où vient la grossesse du profil à risque ?
- type: single
- options: De la situation particulière déjà saisie | Une case à cocher à part
- default: De la situation particulière déjà saisie. Un des trois trimestres de grossesse met « Grossesse » dans le profil. Le praticien ne saisit pas deux fois la même chose, et les deux valeurs ne peuvent pas se contredire.
- answer: De la situation particulière déjà saisie
- note: answered in the chat

### Q2. D'où vient « 75 ans ou plus » ?
- type: single
- options: Calculé depuis la date de naissance | Une case à cocher à part
- default: Calculé depuis la date de naissance, à la date du protocole résolu. Sans date de naissance, le profil n'a pas cette ligne et le dossier montre « Date de naissance non renseignée ».
- answer: Calculé depuis la date de naissance
- note: answered in the chat

### Q3. Le praticien choisit-il aussi la relecture des recettes (toutes ou un échantillon) dans ce ticket ?
- type: single
- options: Non, REM-202 le fait | Oui, avec le profil
- default: Non, REM-202 le fait. La décision sur la relecture à 100 % est reportée au début de la génération des recettes (Jamie, 2026-11-30). Jusque-là, un profil à risque bloque la génération des recettes, comme le prévoit le contrôle des contradictions. La suggestion de repas n'est pas bloquée.
- answer: Non, REM-202 le fait
- note: answered in the chat

### Q4. Le patient voit-il son profil à risque ?
- type: single
- options: Non, jamais | Oui, dans son profil
- default: Non, jamais. Le profil est une donnée de travail du praticien. Un antécédent de trouble alimentaire ne doit pas être affiché au patient.
- answer: Non, jamais
- note: answered in the chat
