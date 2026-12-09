# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind 4, Prisma 7 + Neon Postgres, déployé sur Vercel. Choix de l'utilisateur.

## Users

Adolescents et invités présents au Gala des Adolescents (église), dans la salle, sur leur téléphone, souvent dans la pénombre. Un organisateur (admin) suit les résultats et modère les avis.

## Product Purpose

Site de l'événement « Gala des Adolescents » — thème « Adolescent, Visionnaire et Responsable », 24–25 décembre, 20h00–06h00, Salle Royale de Grand-Bassam. Trois usages :

1. Voter pour le défilé en saisissant le numéro d'un participant.
2. Donner son avis de façon anonyme (avis visibles par tous).
3. Rejoindre la chaîne WhatsApp pour les photos et vidéos.

Succès : chacun vote en quelques secondes, un seul vote par personne, 200 votes simultanés sans erreur, classement en direct pour l'admin.

## Capabilities and Constraints

- Vote : aucune photo ni nom de participant, uniquement un numéro. Un numéro WhatsApp = un vote : le votant envoie un message pré-rempli (référence courte) au numéro du gala, le webhook WhatsApp Cloud API confirme (gratuit, conversation initiée par l'utilisateur). Repli : codes individuels activables depuis l'admin.
- Admin (identifiant + mot de passe haché) : tableau de bord, classement en direct, export CSV, remise à zéro confirmée, avis + historique des suppressions, codes, réglages (lien WhatsApp, infos de l'événement, nombre de participants, ouverture du vote), changement de mot de passe, journal d'audit.
- Avis : texte libre sans nom, sans email ni téléphone ; actualisation sans rechargement ; anti-spam (Turnstile, limites, pot de miel).
- Lien de la chaîne WhatsApp : configurable dans l'admin (bouton « Voir photos & vidéos sur WhatsApp » sur toutes les pages, menu et pied de page).
- Aucune statistique inventée, aucun bouton sans fonction, aucune sécurité seulement côté navigateur.

## Brand Commitments

Palette officielle imposée, aucune autre couleur dans l'interface (les photos peuvent en contenir) : Marron Mocha #6F4E37 (titres, header), Saumon #FA8072 (boutons importants, texte blanc), Blanc Ivoire #FFFFF0 (fond), Beige #F5F5DC (cadres, boîtes de vote et de commentaires). Gros boutons, utilisable au téléphone dans le noir.

Référence visuelle imposée par l'utilisateur : https://comfordev.com/portfolio/my-place-events/ (structure, UX, animations, typographies Playfair Display / Poppins / Quicksand), transposée dans la palette ci-dessus.

## Evidence on Hand

Aucun logo ni photo réelle du gala. Photos libres Pexels (personnes) et images générées (salle, décor) dans public/images, crédits dans public/images/CREDITS.md ; la galerie est présentée comme illustration. Ne pas inventer de participants, de noms, de partenaires ni de chiffres.

## Product Principles

- Une action par écran, atteignable en un geste.
- Anonymat réel pour les avis ; aucun nom affiché nulle part.
- Fiabilité du comptage avant tout : la base de données fait foi.

## Accessibility & Inclusion

Lecture dans une salle sombre sur téléphone : textes et cibles tactiles grands, contraste élevé.
