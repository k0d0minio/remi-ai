### Q1. Le praticien peut-il modifier un canevas dans la console, ou seulement le lire et le marquer « vérifié » ?
- type: single
- options: Lire et marquer seulement, une correction passe par une demande | Lire, modifier et marquer dans la console
- default: Lire et marquer seulement. Le praticien demande une correction avec le bouton de demande. Une correction livrée remet le canevas à « non vérifié ».
- answer: Lire et marquer seulement, une correction passe par une demande
- note: answered in the chat

### Q2. Quels trois canevas REMI rédige-t-il en premier ?
- type: single
- options: Poêlée légumes-légumineuse-céréale, plaque au four, curry doux | Poêlée, soupe-repas, omelette ou frittata | Poêlée, salade composée, bol de céréales chaudes
- default: Poêlée de légumes, légumineuse et céréale (niveaux 1 à 3), plat au four sur une plaque (niveaux 1 à 3), curry doux (niveaux 2 et 3, donc jamais proposé à un débutant).
- answer: Poêlée, soupe-repas, omelette ou frittata
- note: answered in the chat

### Q3. Les profils de saveur et la table des techniques doivent-ils aussi être marqués « vérifié » par le praticien ?
- type: single
- options: Non, seul le canevas est vérifié | Oui, chaque profil et chaque technique aussi
- default: Non. Le praticien vérifie le canevas, avec les profils et les techniques qu'il nomme, qu'il voit sur la même page.
- answer: Non, seul le canevas est vérifié
- note: answered in the chat

### Q4. Où une recette générée montre-t-elle son canevas et s'il est vérifié ?
- type: single
- options: Dans la console seulement, pour le praticien | Dans la console et dans l'application du patient
- default: Dans la console seulement. Le patient ne voit pas le mot « non vérifié ». La recette enregistre le canevas et son état au moment de la génération.
- answer: Dans la console seulement, pour le praticien
- note: answered in the chat

### Q5. Sur l'environnement de test, qu'est-ce qu'un patient fictif ?
- type: single
- options: Tout patient de l'environnement de test et des aperçus | Un patient marqué « fictif » dans la console
- default: Tout patient de l'environnement de test et des aperçus. Ces bases ne contiennent aucun vrai patient. En production, seul un canevas « vérifié » sert à une génération.
- answer: Tout patient de l'environnement de test et des aperçus
- note: answered in the chat
