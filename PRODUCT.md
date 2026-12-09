# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) déployé sur Vercel, base de données Neon Postgres. Choix de l'utilisateur.

## Users

Adolescents et invités présents au Gala des Adolescents (église), dans la salle, sur leur téléphone, souvent dans la pénombre. Un organisateur (admin) suit les résultats et modère les avis.

## Product Purpose

Site de l'événement « Gala des Adolescents » — thème « Adolescent, Visionnaire et Responsable », 24–25 décembre, 20h00–06h00, Salle Royale de Grand-Bassam. Trois usages :

1. Voter pour le défilé en saisissant le numéro d'un participant.
2. Donner son avis de façon anonyme (avis visibles par tous).
3. Rejoindre la chaîne WhatsApp pour les photos et vidéos.

Succès : chacun vote en quelques secondes, un seul vote par personne, 200 votes simultanés sans erreur, classement en direct pour l'admin.

## Capabilities and Constraints

- Vote : aucune photo ni nom de participant, uniquement un numéro. Message après vote : « Merci, ton vote a bien été compté ! ». Revote : « Tu as déjà voté. Merci ! ».
- Admin protégé par mot de passe : classement en direct, total des votes, remise à zéro (tests), suppression d'avis insultants.
- Avis : texte libre sans nom, bouton « Envoyer ».
- Lien de la chaîne WhatsApp : à fournir par l'organisateur (non connu à ce jour).
- Pas de comptes utilisateurs ; l'unicité du vote repose sur un identifiant d'appareil (cookie).

## Brand Commitments

Palette officielle imposée, aucune autre couleur : Marron Mocha #6F4E37 (titres, header), Saumon #FA8072 (boutons importants, texte blanc), Blanc Ivoire #FFFFF0 (fond), Beige #F5F5DC (cadres, boîtes de vote et de commentaires). Gros boutons, utilisable au téléphone dans le noir.

## Evidence on Hand

Aucune photo, logo ni visuel fourni. Ne pas inventer de participants, de noms ou de partenaires.

## Product Principles

- Une action par écran, atteignable en un geste.
- Anonymat réel pour les avis ; aucun nom affiché nulle part.
- Fiabilité du comptage avant tout : la base de données fait foi.

## Accessibility & Inclusion

Lecture dans une salle sombre sur téléphone : textes et cibles tactiles grands, contraste élevé.
