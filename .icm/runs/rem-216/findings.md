# Findings rem-216

## F1. Les CGV décrivent encore « Consultation d’une heure avec un médecin spécialisé »
- kind: Finding or follow-up
- where: `packages/services/src/consent/texts/cgv/1.fr-BE.md`, ligne 26
- text: Les CGV (version 1) listent l’offre génétique avec « Test ADN ciblé ; Consultation d’une heure avec un médecin spécialisé ». Le site marketing dit maintenant « Consultation avec un médecin spécialisé en génotype », avant le test. Les CGV sont un texte de consentement versionné. Une correction demande une nouvelle version (2), et le patient accepte alors cette nouvelle version. Ce n’est pas dans le périmètre de REM-216.
- filed: no, l’écriture Linear de cette session a été refusée par le classificateur de permissions. Jamie crée le ticket.

## F2. Le brief de la landing garde « une heure »
- kind: note
- where: `apps/docs/app/business/brief-landing/page.mdx`, ligne 55
- text: Le brief est le texte de Morgane, daté. Pas de correction dans ce run.
- filed: no, note seulement
