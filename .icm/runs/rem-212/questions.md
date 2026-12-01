### Q1. Le moteur de REMI suit-il la structure par étapes du design (chaque étape a un contrat, un journal, un validateur) ?
- type: single
- options: Oui, la structure du design | Oui, mais seulement pour les appels au modèle | Non, garder la structure d'aujourd'hui
- default: Oui, la structure du design
- answer: Oui, la structure du design (Jamie, 2026-11-30)

### Q2. Où vit le journal des exécutions de REMI ?
- type: single
- options: Dans la base Postgres de l'application | Dans un outil de traçage externe | Seulement dans les journaux de Vercel
- default: Dans la base Postgres de l'application
- answer: Dans la base Postgres de l'application (Jamie, 2026-11-30)

### Q3. Combien de temps REMI garde-t-il le journal d'une exécution ?
- type: single
- options: 90 jours | 1 an | Aussi longtemps que le dossier du patient
- default: 1 an
- answer: Aussi longtemps que le dossier du patient (Jamie, 2026-11-30)

### Q4. Qui peut ouvrir la vue de diagnostic dans la console ?
- type: single
- options: L'opérateur seulement | L'opérateur et le praticien du patient
- default: L'opérateur seulement
- answer: L'opérateur seulement (Jamie, 2026-11-30)

### Q5. Une contradiction « aliment à favoriser aussi en éviction » bloque-t-elle l'activation, ou est-elle seulement signalée ?
- type: single
- options: Elle bloque l'activation | Elle est signalée, l'éviction l'emporte
- default: Elle bloque l'activation
- answer: Elle bloque l'activation (Jamie, 2026-11-30)

### Q6. Sans objectif calorique validé, la suggestion d'un repas fonctionne-t-elle quand même ?
- type: single
- options: Oui, avec la sécurité et le cadre seulement | Non, aucune suggestion
- default: Oui, avec la sécurité et le cadre seulement
- answer: Oui, avec la sécurité et le cadre seulement (Jamie, 2026-11-30)

### Q7. Une préférence du patient qui contredit une allergie : que fait REMI ?
- type: single
- options: Il ignore la préférence et le signale au praticien | Il ignore la préférence sans signal
- default: Il ignore la préférence et le signale au praticien
- answer: Il ignore la préférence et le signale au praticien (Jamie, 2026-11-30)

### Q8. Le prompt de la suggestion liste-t-il aussi les évictions en cours, pas encore validées ?
- type: single
- options: Oui, les évictions en cours aussi | Non, les évictions validées seulement
- default: Oui, les évictions en cours aussi
- answer: Oui, les évictions en cours aussi (Jamie, 2026-12-01)
