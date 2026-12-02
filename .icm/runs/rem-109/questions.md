### Q1. Quand REMI dit-il que l'objectif de protéines en g/jour et le pourcentage de protéines de la répartition sont en désaccord ?
- type: single
- options: Quand les g/jour convertis en % de l'objectif calorique validé sortent de la plage de protéines | Quand l'écart dépasse 5 points de pourcentage | Jamais en automatique : le praticien compare lui-même
- default: Quand les g/jour (4 kcal par gramme), en % de l'objectif calorique validé, sortent de la plage de protéines de la répartition. La ligne affiche les deux valeurs et ne change rien
- answer: _waiting_

### Q2. Le praticien valide le protocole alors qu'une répartition « À confirmer » ou « Appliquer / Ne pas appliquer » n'a pas de décision. Que se passe-t-il ?
- type: single
- options: La validation passe, la répartition reste non appliquée et l'écran de validation le signale | La validation est refusée tant que la décision manque
- default: La validation passe. La répartition reste non appliquée, et l'écran de validation affiche « Répartition : décision en attente ». Aucune génération ne la lit
- answer: _waiting_

### Q3. Tant que la correspondance du laboratoire n'est pas validée, chaque patient reçoit DEFAULT. Quel texte lit le praticien ?
- type: single
- options: « Répartition par défaut : la lecture des génotypes attend la validation de la correspondance du laboratoire » | Aucun texte, DEFAULT seul
- default: Le premier texte, à côté de DEFAULT, pour que le praticien sache pourquoi le génotype ne change rien
- answer: _waiting_
