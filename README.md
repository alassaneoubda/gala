# Gala des Adolescents

Site de vote et d'avis du Gala des Adolescents (Next.js + Neon, déployé sur Vercel).

- `/` accueil · `/voter` vote du défilé · `/avis` avis anonymes · `/admin` classement et modération

## Développement

```bash
cp .env.example .env.local   # puis remplir les valeurs
npm install
npm run dev
```

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Chaîne de connexion Neon (pooler) |
| `ADMIN_PASSWORD` | Mot de passe de `/admin` |
| `MAX_PARTICIPANTS` | Numéro maximum accepté au vote (défaut 99) |
| `NEXT_PUBLIC_WHATSAPP_URL` | Lien de la chaîne WhatsApp |

## Base de données

```sql
CREATE TABLE votes (
  voter_id uuid PRIMARY KEY,
  participant smallint NOT NULL CHECK (participant BETWEEN 1 AND 999),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX votes_participant_idx ON votes (participant);

CREATE TABLE reviews (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
  author_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reviews_created_at_idx ON reviews (created_at DESC);
```

## Test de charge

```bash
node --env-file=.env.local scripts/load-test.mjs 200
```

Insère 200 votes simultanés puis les supprime.
