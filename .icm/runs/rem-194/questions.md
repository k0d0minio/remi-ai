### Q1. Le canevas n'a pas d'étapes au niveau demandé (par exemple niveau 3 pour un canevas qui s'arrête au niveau 2) : que fait l'assemblage ?
- type: single
- options: Prendre le niveau le plus haut sous le niveau demandé | Refuser et donner la raison
- default: Prendre le niveau le plus haut sous le niveau demandé. Un niveau trop bas pour le canevas (niveau 1 pour un canevas « pas pour débutants ») est toujours refusé.
- answer: Prendre le niveau le plus haut sous le niveau demandé
- note: answered in the chat

### Q2. Les étapes disent « les épices du profil ». Comment ces épices entrent-elles dans la recette ?
- type: single
- options: Chaque épice du profil devient un ingrédient sans quantité, nommé dans l'étape | L'étape retire la mention et la recette n'a pas d'épices du profil
- default: Chaque épice du profil devient un ingrédient sans quantité (« selon le goût »), et l'étape les nomme. Le contrôle de compatibilité lit ces noms comme les autres ingrédients.
- answer: Chaque épice du profil devient un ingrédient sans quantité, nommé dans l'étape
- note: answered in the chat

### Q3. Un emplacement facultatif reste vide (pas d'acide, par exemple). Que deviennent les étapes qui le nomment ?
- type: single
- options: La mention disparaît de la phrase, et une étape qui ne garde rien disparaît | Refuser : chaque emplacement doit avoir un aliment
- default: La mention disparaît de la phrase (« avec {acide} et {herbes} » devient « avec {herbes} »). Une étape qui ne nomme plus aucun ingrédient disparaît.
- answer: La mention disparaît de la phrase, et une étape qui ne garde rien disparaît
- note: answered in the chat

### Q4. Pour combien de portions l'assemblage écrit-il les quantités ?
- type: single
- options: Une portion | Le nombre de portions donné en entrée
- default: Le nombre de portions donné en entrée, une par défaut. Les fourchettes du canevas valent pour une portion, et les grammes sont multipliés.
- answer: Le nombre de portions donné en entrée
- note: answered in the chat
