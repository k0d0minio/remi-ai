### Q1. Quand une recette d'un jour à venir échoue (fournisseur en panne, deux refus du contrôle), que fait REMI ?
- type: single
- options: Le passage suivant réessaie le trou, sans limite | Le passage suivant réessaie, trois fois au plus pour ce repas | Rien : le repas reste sans recette
- default: Le passage suivant réessaie, trois fois au plus pour ce repas. Le jour venu, le patient lit le message d'excuse pour ce repas
- answer: _waiting_

### Q2. À quel rythme REMI remplit les sept jours ?
- type: single
- options: Une tâche chaque heure, qui remplit les trous de tous les patients actifs | Une tâche par jour à 03:00, et un lancement immédiat à l'activation et à la validation
- default: Une tâche chaque heure, qui remplit les trous. Elle tient la promesse « dans l'heure » après une nouvelle version, et étale le coût des premiers 28 repas après l'activation
- answer: _waiting_

### Q3. La journée complète ne tient pas l'objectif (protéines sous la cible, ou énergie hors des 10 %). Que fait REMI ?
- type: single
- options: Refaire une fois le repas le plus éloigné de sa part, puis garder la journée et journaliser l'écart | Refaire jusqu'à deux fois, puis retirer la journée entière | Garder la journée et journaliser l'écart seulement
- default: Refaire une fois le repas le plus éloigné de sa part, puis garder la journée et journaliser l'écart. Chaque recette a déjà passé son propre contrôle
- answer: _waiting_

### Q4. Comment les aliments « À favoriser » et « À limiter » pèsent sur le choix ?
- type: single
- options: Le modèle reçoit la liste en deux marques et la consigne de les suivre, et le code compte par semaine | Le code impose au moins un aliment « À favoriser » par jour, et au plus un « À limiter » par jour
- default: Le modèle reçoit les deux marques avec la consigne, et le code compte par semaine dans le journal. Rien n'est rejeté sur cette seule base
- answer: _waiting_

### Q5. Le bouton « Propose-moi une recette » de l'onglet « Recettes » (REM-198) reste-t-il ?
- type: single
- options: Oui, jusqu'à l'écran du jour (REM-92) | Non, retiré dans ce ticket
- default: Oui, jusqu'à REM-92. Il remplit le prochain repas sans recette au lieu d'en faire une seconde
- answer: _waiting_
