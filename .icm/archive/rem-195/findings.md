# Findings rem-195

## F1. Équipement par défaut : deux valeurs
REM-199 (spec) donne « plaques et four » à un patient sans réponse. Q2 de REM-195 donne « plaques seulement ». Le contrôle applique Q2 seulement quand le protocole résolu n'a aucun équipement. Quand le lecteur de REM-199 alimente le niveau 5, sa valeur par défaut gagne. Une seule valeur doit rester : à trancher par Jamie.

## F2. Le mot « cru » dans un nom CIQUAL
`food-safety.ts` dit : un aliment est cru quand son nom ou sa note contient un mot de `RAW_WORDS`, ou quand aucune étape de cuisson ne l'utilise. Lu à la lettre, chaque saumon « cru, élevage » cuit au four serait une exclusion de grossesse, et chaque yaourt serait « lait cru ». Le contrôle lit « cru » dans la note seulement, et le lait cru par un mot cru seulement (design, 9 septies). Morgane peut relire ce choix.

## F3. Les noms d'ingrédients et la porte
La porte lit le nom de chaque ingrédient. Un nom CIQUAL complet (« Courgette, pulpe et peau, crue ») contient des mots que le lexique ne connaît pas : la porte rend `uncertain`, et le contrôle refuse. REM-194 doit écrire un nom court que le lexique lit (« courgette »).
- decision: Jamie, 2026-12-01, in the chat: "Hob only stays". The default equipment of a patient with no answer is the hob only. REM-199 changes its reader default to match.
