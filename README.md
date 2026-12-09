# Gala des Adolescents

Site de la soirée « Adolescent, Visionnaire et Responsable » (24 – 25 décembre, 20h – 06h, Salle Royale de Grand-Bassam) :
présentation de l'événement, vote pour le défilé, avis anonymes en direct, lien vers les photos et vidéos sur WhatsApp,
et une administration complète.

- **Stack** : Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, PostgreSQL (Neon) avec Prisma 7.
- **Hébergement** : Vercel (application) + Neon (base de données).
- **Coût** : gratuit (offres gratuites Vercel, Neon, Cloudflare Turnstile ; WhatsApp Cloud API gratuit pour les conversations
  ouvertes par l'invité).

## Sommaire

1. [Fonctionnement du vote](#fonctionnement-du-vote)
2. [Installation locale](#installation-locale)
3. [Variables d'environnement](#variables-denvironnement)
4. [Base de données](#base-de-données)
5. [Déploiement sur Vercel](#déploiement-sur-vercel)
6. [Configurer WhatsApp (gratuit)](#configurer-whatsapp-gratuit)
7. [Le jour J](#le-jour-j)
8. [Administration](#administration)
9. [Sécurité](#sécurité)
10. [Tests](#tests)
11. [Architecture](#architecture)

## Fonctionnement du vote

Aucune photo, aucun nom : on vote avec le **numéro du participant**.

**Par WhatsApp (mode principal)**

1. L'invité saisit le numéro du participant sur `/voter`.
2. Le site prépare un message du type `VOTE N°07 · réf K7PM3X` et ouvre WhatsApp (lien `wa.me` vers le numéro du gala).
3. L'invité envoie le message depuis son téléphone. Meta transmet le message au site (webhook `/api/whatsapp/webhook`).
4. Le serveur vérifie la signature de Meta, retrouve la référence, et enregistre le vote **une seule fois par numéro
   WhatsApp** (contrainte d'unicité en base, insensible aux envois simultanés et aux renvois de Meta).
5. La page de l'invité se met à jour toute seule (« Merci, ton vote est enregistré ») et l'invité reçoit une réponse WhatsApp.

Le numéro de téléphone n'est jamais stocké en clair : seule une empreinte HMAC (avec `APP_SECRET`) est conservée.
Une référence est valable 15 minutes. C'est l'invité qui écrit en premier, donc la réponse du site est gratuite (fenêtre de 24 h).

**Par code (secours)**

Si WhatsApp pose problème, l'admin génère des codes individuels (`XXXX-XXXX`) à imprimer et distribuer, et active le mode
« Codes » ou « WhatsApp et codes » dans les Réglages. Un code = un vote.

## Installation locale

Prérequis : Node.js 20.9 ou plus récent, un projet Neon.

```bash
npm install                 # installe et génère le client Prisma
cp .env.example .env.local  # puis remplir les valeurs (voir ci-dessous)
npm run db:deploy           # crée les tables (ou npm run db:migrate-http, voir plus bas)
npm run dev                 # http://localhost:3000
```

- Site : `http://localhost:3000`
- Admin : `http://localhost:3000/admin` (identifiant `ADMIN_USERNAME`, mot de passe `ADMIN_INITIAL_PASSWORD` à la
  première connexion)

## Variables d'environnement

Toutes sont décrites dans [`.env.example`](.env.example). Aucune n'est envoyée au navigateur, sauf
`NEXT_PUBLIC_TURNSTILE_SITE_KEY` (clé publique par nature).

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Connexion Neon (pooled) |
| `APP_SECRET` | Secret HMAC, 32 caractères minimum. **Ne jamais le changer pendant l'événement.** |
| `ADMIN_USERNAME`, `ADMIN_INITIAL_PASSWORD` | Premier compte admin |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Anti-robot Cloudflare (obligatoire en production) |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | WhatsApp Cloud API |
| `WHATSAPP_CHANNEL_URL` | Valeur initiale du lien de la chaîne (modifiable dans l'admin) |
| `SITE_URL` | Facultatif, URL publique (déduite sur Vercel) |

## Base de données

Le schéma est dans [`prisma/schema.prisma`](prisma/schema.prisma), les migrations dans `prisma/migrations`.

- `npm run db:deploy` applique les migrations (connexion PostgreSQL directe, port 5432).
- `npm run db:migrate-http` applique les mêmes migrations **via HTTPS** (driver serverless Neon), utile si le port 5432 est
  bloqué par le réseau. Il tient à jour la table `_prisma_migrations`, compatible avec `prisma migrate deploy`.

Les anciennes tables `votes` et `reviews` de la première version ne sont plus utilisées. Elles peuvent être supprimées
manuellement quand vous le souhaitez (`DROP TABLE votes, reviews;`), après avoir vérifié qu'elles ne contiennent rien à garder.

## Déploiement sur Vercel

1. Pousser le dépôt sur GitHub, puis **Import Project** sur [vercel.com](https://vercel.com).
2. Dans **Settings → Environment Variables**, ajouter toutes les variables de `.env.example` (Production).
   L'intégration Neon de Vercel peut remplir `DATABASE_URL` automatiquement.
3. Déployer. Le `postinstall` génère le client Prisma ; appliquer les migrations une fois avec `npm run db:deploy`
   (ou `db:migrate-http`) depuis votre poste, avec l'URL de production.
4. Ouvrir `https://<votre-site>/admin`, se connecter, **changer le mot de passe** (Mon compte), puis remplir les Réglages.
5. Cloudflare Turnstile : ajouter le domaine Vercel (et votre domaine personnalisé) dans la configuration du site Turnstile.

## Configurer WhatsApp (gratuit)

Il faut un numéro **dédié** (une SIM qui n'est pas déjà utilisée sur l'application WhatsApp, ou dont le compte WhatsApp
a été supprimé).

1. Créer un compte sur [developers.facebook.com](https://developers.facebook.com), puis **Créer une app** → type
   **Business** → ajouter le produit **WhatsApp**.
2. Dans **WhatsApp → API Setup**, ajouter le numéro du gala et le vérifier par SMS ou appel.
   Noter le **Phone number ID** → `WHATSAPP_PHONE_NUMBER_ID`.
3. Créer un **token permanent** : Business Settings → Users → **System users** → créer un utilisateur système (Admin),
   lui assigner l'app et le compte WhatsApp, **Generate token** avec les permissions `whatsapp_business_messaging` et
   `whatsapp_business_management` → `WHATSAPP_ACCESS_TOKEN`.
4. **App settings → Basic → App secret** → `WHATSAPP_APP_SECRET`.
5. Choisir une chaîne aléatoire pour `WHATSAPP_VERIFY_TOKEN`, l'ajouter sur Vercel et **redéployer**.
6. **WhatsApp → Configuration → Webhook** :
   - Callback URL : `https://<votre-site>/api/whatsapp/webhook`
   - Verify token : la valeur de `WHATSAPP_VERIFY_TOKEN`
   - Puis **Webhook fields → messages → Subscribe**.
7. Passer l'app en mode **Live** (App Mode) et renseigner une politique de confidentialité si Meta la demande.
8. Dans l'admin → Réglages : saisir le **numéro WhatsApp du gala** au format international sans `+`
   (ex. `2250700000000`).
9. Test : ouvrir `/voter` (vote ouvert), envoyer le message, vérifier la confirmation sur la page et la réponse WhatsApp.

Les messages envoyés par le site sont uniquement des réponses à l'invité dans la fenêtre de 24 h : pas de modèle de message
payant.

## Le jour J

- **Avant** : vote fermé, lien de la chaîne WhatsApp renseigné, nombre de participants à jour, test complet d'un vote
  (puis **Votes → Remettre à zéro**).
- **Au moment du défilé** : Tableau de bord → **Ouvrir le vote**. Le classement se met à jour toutes les 4 secondes.
- **Si WhatsApp ne répond pas** : Codes → générer un lot, imprimer, puis Réglages → mode « Codes » ou « WhatsApp et codes ».
- **Fin** : **Fermer le vote**, puis **Exporter (CSV)** pour garder les résultats.

## Administration

`/admin` (non indexé par les moteurs de recherche) :

- **Tableau de bord** : votes, votants uniques, avis publiés et supprimés, top 5 en direct, ouverture/fermeture du vote,
  alertes de configuration.
- **Votes** : classement complet en direct, export CSV (compatible Excel), remise à zéro protégée (taper
  `RÉINITIALISER` + mot de passe ; le classement est conservé dans le journal).
- **Avis** : suppression avec motif, historique des suppressions, rétablissement.
- **Codes** : génération par lots (affichés une seule fois, téléchargement CSV, impression), révocation.
- **Réglages** : événement, lien de la chaîne WhatsApp, numéro du gala, participants, vote/avis ouverts, mode de vote.
- **Journal** : toutes les actions d'administration (connexions, échecs, réglages, exports, remises à zéro…).
- **Mon compte** : changement de mot de passe (déconnecte les autres appareils).

## Sécurité

- Mots de passe admin hachés (bcrypt, coût 12) ; session aléatoire dont seule l'empreinte SHA-256 est stockée ; cookie
  `__Host-` httpOnly, Secure, SameSite=Strict, 12 h.
- Chaque action admin vérifie la session côté serveur ; le proxy ne fait qu'une redirection rapide.
- Validation de toutes les entrées côté serveur (Zod) ; requêtes paramétrées (Prisma) ; avis affichés comme texte brut
  (aucun HTML interprété), caractères invisibles retirés, liens refusés.
- Limitation de débit en base (connexion, votes, avis, webhook), adaptée au Wi-Fi partagé de la salle.
- Cloudflare Turnstile vérifié côté serveur ; champ piège anti-robot sur les avis.
- Server Actions protégées contre le CSRF (vérification d'origine par Next.js) ; webhook WhatsApp vérifié par signature
  HMAC-SHA256.
- En-têtes : CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- Données personnelles minimales : ni nom, ni email ; numéros de téléphone et IP uniquement sous forme d'empreinte.

## Tests

```bash
npm run test:votes   # tests d'intégration sur la base : concurrence, double vote, codes, webhook rejoué, expiration, reset
```

`test:votes` modifie la base (votes, réglages) puis la remet en état : à lancer sur une base de test ou avant l'événement,
jamais pendant.

## Architecture

```
src/
  app/
    (site)/           pages publiques : accueil, /voter, /avis
    admin/            connexion et panneau d'administration
    api/              webhook WhatsApp, statut d'un vote, avis publics, résultats et export admin
  components/         interface (site, admin, éléments communs)
  content/            textes alternatifs des images
  server/
    db/               client Prisma (driver Neon)
    security/         hachage, limitation de débit, Turnstile, cookies visiteur
    services/         règles métier : votes, avis, réglages, admin, journal
    whatsapp/         appels à l'API WhatsApp Cloud
prisma/               schéma et migrations
public/images/        photos optimisées (crédits dans public/images/CREDITS.md)
scripts/              migrations HTTP, tests, optimisation des images
```
