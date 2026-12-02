### Q1. L'ancienne adresse à jeton des recettes affiche aujourd'hui la page « le lien a changé » (REM-86). Le ticket demande une erreur 404. Que garder ?
- type: single
- options: Garder la page « le lien a changé » pour toute l'adresse à jeton | Mettre une erreur 404 sur la seule adresse des recettes
- default: Garder la page « le lien a changé ». Elle ne montre aucune donnée, et le patient qui a gardé un ancien favori trouve son chemin
- answer: _waiting_

### Q2. Les favoris n'existent pas encore. L'entrée « Mes favoris » sous la journée doit-elle apparaître ?
- type: single
- options: Non, elle arrive avec le ticket des favoris | Oui, une entrée grisée « Bientôt disponible »
- default: Non. Elle arrive avec le ticket des favoris
- answer: _waiting_

### Q3. Un jour qui a des recettes, mais pas pour un repas (la génération de ce repas a échoué), que lit le patient pour ce repas ?
- type: single
- options: « Désolé pour ce désagrément. Réessaie dans un petit moment. » | Le repas n'apparaît pas
- default: Le message d'excuse, à la place du repas manquant, comme le dit REM-91
- answer: _waiting_

### Q4. La liste actuelle de l'onglet (toutes les recettes du patient et le bouton « Propose-moi une recette ») disparaît-elle ?
- type: single
- options: Oui, l'onglet montre seulement le jour | Non, la liste reste sous la journée
- default: Oui. L'onglet montre seulement le jour. Une recette d'un autre jour reste ouverte par son adresse
- answer: _waiting_
