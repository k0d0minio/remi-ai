### Q1. La colonne « Validation médicale » (Oui, Selon praticien, Non) de chaque ligne n'est pas dans le dépôt. Elle est seulement dans « Recommandations alimentaires.docx » du 24 octobre. Que fait REMI ?
- type: single
- options: Jamie ou Morgane donne la colonne, et la construction attend | Chaque ligne de génotype vaut « Oui » jusqu'à ce que la colonne arrive | La construction lit le document sur le Drive
- default: Chaque ligne de génotype vaut « Oui » (le praticien doit confirmer) jusqu'à ce que la colonne arrive. DEFAULT vaut « Non ». Rien ne s'applique sans le praticien, et rien n'est inventé
- answer: _waiting_

### Q2. La table de référence est la table de la page « Connaissances génotypes » de la documentation (27 lignes et E2/E4, avec E2/E3 · H · M et E3/E4 · A · M). Est-ce la table du 24 octobre ?
- type: single
- options: Oui, cette table | Non, attendre le document du 24 octobre
- default: Oui. La page de la documentation est la copie de la table du 24 octobre
- answer: _waiting_
