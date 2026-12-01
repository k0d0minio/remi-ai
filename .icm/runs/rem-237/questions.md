### Q1. Quand l'AFSCA ou le Conseil Supérieur de la Santé n'a pas de texte pour une règle, quelle source REMI prend-il ?
- type: single
- options: la valeur officielle la plus stricte, avec sa source | ANSES et santé.fr d'abord, puis les autres | seulement une source belge, la règle attend sinon
- default: la valeur officielle la plus stricte, avec sa source. L'ordre de recherche est AFSCA, CSS, EFSA, ANSES et santé.fr, puis Santé Canada, FSIS, NHS et Food Standards Scotland. Le fichier dit pour chaque règle qu'aucune source belge n'existe.
- answer: la valeur officielle la plus stricte, avec sa source
- note: answered in the chat

### Q2. Le contrôle unique des recettes (REM-195) n'existe pas encore. Que livre ce ticket ?
- type: single
- options: un contrôle de sécurité sanitaire autonome et testé, que REM-195 appelle | les constantes seulement, le refus arrive avec REM-195
- default: un contrôle de sécurité sanitaire autonome et testé, que REM-195 appelle. Il rend la liste des raisons de refus, chacune avec un code.
- answer: les constantes seulement, le refus arrive avec REM-195
- note: answered in the chat

### Q3. Une recette ne dit pas aujourd'hui la température à cœur d'une viande. Comment REMI vérifie-t-il la cuisson ?
- type: single
- options: une étape de cuisson peut porter une température à cœur, et une recette avec viande, volaille ou œuf sans elle est refusée | REMI lit la température à cœur dans le texte de l'étape | pas de contrôle de cuisson dans ce ticket
- default: une étape de cuisson peut porter une température à cœur. Une recette générée avec viande, volaille, poisson ou œuf cuit sans cette température est refusée (inconnu jamais sûr, D-30). Les recettes de la bibliothèque ne changent pas.
- answer: une étape de cuisson peut porter une température à cœur, et une recette avec viande, volaille ou œuf sans elle est refusée
- note: answered in the chat

### Q4. Une recette ne dit pas quand le riz est cuit et mangé. Où vit la règle du riz réchauffé ?
- type: single
- options: une règle pour le plan de la semaine, que le plan appelle | un champ « se garde » sur la recette
- default: une règle pour le plan de la semaine (REM-91 l'appelle) : riz refroidi en 1 heure, mangé dans les 24 heures, réchauffé une fois. Le contrôle d'une recette refuse seulement un texte qui réchauffe le riz deux fois.
- answer: une règle pour le plan de la semaine, que le plan appelle
- note: answered in the chat

### Q5. Pour un profil grossesse, que refuse le contrôle d'une recette ?
- type: multi
- options: fromage et lait au lait cru | viande crue ou peu cuite et charcuterie crue | foie et produits de foie | poisson cru, fruits de mer crus, poisson fumé | œuf cru ou coulant | espadon, requin, marlin
- default: toutes les options. Les limites par semaine (thon, poissons gras, caféine) vont au plan de la semaine, hors de ce ticket. L'alcool est déjà hors des recettes.
- answer: fromage et lait au lait cru | viande crue ou peu cuite et charcuterie crue | foie et produits de foie | poisson cru, fruits de mer crus, poisson fumé | œuf cru ou coulant | espadon, requin, marlin
- note: answered in the chat

### Q6. Quels profils à risque reçoivent les températures plus strictes (toute viande à 70 °C au moins, sans rose) ?
- type: single
- options: tous les profils à risque | la grossesse seulement | aucun, les mêmes valeurs pour tous
- default: tous les profils à risque que REM-239 saisit.
- answer: la grossesse seulement
- note: answered in the chat
