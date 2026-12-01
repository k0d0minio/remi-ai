### Q1. Où le patient demande-t-il une recette générée, en attendant le plan de sept jours (REM-91) ?
- type: single
- options: Un bouton dans l'onglet « Recettes » du patient | Un bouton du praticien sur le dossier du patient, dans la console | Aucun écran : le service seul, l'écran vient avec REM-91
- default: Un bouton dans l'onglet « Recettes » du patient. Il génère une recette pour le prochain repas pris du jour. La recette s'ajoute à sa liste, ou le patient lit le message d'excuse.
- answer: Un bouton dans l'onglet « Recettes » du patient
- note: answered in the chat

### Q2. Quand plusieurs canevas conviennent au repas, qui choisit le canevas ?
- type: single
- options: Le code, le canevas que le patient a eu le moins récemment pour ce repas | Le code, au hasard | Le modèle, dans la même étape que les aliments
- default: Le code, le canevas que le patient a eu le moins récemment pour ce repas. Le modèle choisit seulement les aliments et le profil de saveur.
- answer: Le code, le canevas que le patient a eu le moins récemment pour ce repas
- note: answered in the chat

### Q3. Quels objectifs de repas reçoit l'assembleur tant que la part de chaque repas (REM-197) n'existe pas ?
- type: single
- options: Les valeurs validées du jour divisées par le nombre de repas pris | Le milieu des fourchettes du canevas, sans objectif
- default: Les valeurs validées du jour (énergie, protéines) divisées par le nombre de repas pris. Sans valeur validée : le milieu des fourchettes du canevas.
- answer: Les valeurs validées du jour divisées par le nombre de repas pris
- note: answered in the chat

### Q4. Que refait la régénération après un premier refus du contrôle ?
- type: single
- options: Les deux étapes (choix et rédaction), avec les codes du refus dans la demande | Seulement la rédaction, si le refus vient du texte
- default: Les deux étapes, avec les codes du refus dans la demande au modèle. Jamais un texte du patient.
- answer: Les deux étapes (choix et rédaction), avec les codes du refus dans la demande
- note: answered in the chat
