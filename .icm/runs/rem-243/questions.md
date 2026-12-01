### Q1. Comment prouver que le code CIQUAL de chaque épice existe ?
- type: single
- options: Ajouter les épices à l'extrait CIQUAL du dépôt, tiré de l'export public ANSES | Une liste code et nom écrite à la main, sans preuve contre CIQUAL
- default: Ajouter les épices à l'extrait CIQUAL du dépôt. La build télécharge l'export public CIQUAL 2025 (ANSES, Licence Ouverte), refait l'extrait avec les codes des épices, et un test vérifie chaque code et son nom dans l'extrait.
- answer: Ajouter les épices à l'extrait CIQUAL du dépôt, tiré de l'export public ANSES
- note: answered in the chat

### Q2. Que faire d'une épice qui n'existe pas dans CIQUAL (par exemple « garam masala doux », « paprika fumé doux ») ?
- type: single
- options: La remplacer par l'aliment CIQUAL le plus proche | La retirer du profil
- default: La remplacer par l'aliment CIQUAL le plus proche (par exemple « curry, poudre », « paprika »). La pull request montre chaque remplacement.
- answer: La remplacer par l'aliment CIQUAL le plus proche
- note: answered in the chat

### Q3. Qui crée et confirme les fiches « cuisinables » des épices sur l'UAT ?
- type: single
- options: Jamie, à la main sur la page « Aliments » de l'UAT, après le merge | La build ajoute une action « proposer les épices des profils », une personne confirme ensuite
- default: Jamie, à la main sur la page « Aliments » de l'UAT, après le merge. REMI propose chaque fiche avec le bouton qui existe. La pull request donne la liste des codes à confirmer.
- answer: Jamie, à la main sur la page « Aliments » de l'UAT, après le merge
- note: answered in the chat

### Q4. Quel nom le patient lit-il pour une épice dans la liste des ingrédients ?
- type: single
- options: Le mot du profil (« poivre ») | Le nom CIQUAL (« Poivre noir, poudre »)
- default: Le mot du profil (« poivre »).
- answer: Le mot du profil (« poivre »)
- note: answered in the chat

### Q5. Une épice reste-t-elle « selon le goût », sans poids ?
- type: single
- options: Oui, sans poids, et elle ne compte pas dans les nutriments | Non, un poids fixe par portion, compté dans les nutriments
- default: Oui, sans poids, et elle ne compte pas dans les nutriments (comme REM-194 l'a décidé). Le contrôle des quantités ne lit pas une ligne d'épice.
- answer: Oui, sans poids, et elle ne compte pas dans les nutriments
- note: answered in the chat

### Q6. Que se passe-t-il quand aucun profil d'un canevas n'est permis au patient ?
- type: single
- options: Le canevas n'est pas proposé au modèle | Le canevas est proposé sans épices
- default: Le canevas n'est pas proposé au modèle. Sans aucun canevas, le patient lit le message d'excuse qui existe.
- answer: Le canevas n'est pas proposé au modèle
- note: answered in the chat
