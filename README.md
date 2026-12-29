# JobSearch — plateforme de recherche d'emploi

Application Next.js 16.5.2 (App Router) pour candidats et recruteurs : recherche avancée, favoris, candidature avec CV, alertes email, dashboards et publication d'offres.

## Stack

- Next.js 16.5.2, TypeScript strict, Tailwind CSS, shadcn/ui
- Prisma + PostgreSQL
- NextAuth (Auth.js) avec rôles `CANDIDATE` et `RECRUITER`
- TanStack Query
- Resend (optionnel), UploadThing (optionnel), Adzuna (optionnel)

## Comptes de démonstration

Après le seed :

| Rôle | Email | Mot de passe |
| --- | --- | --- |
| Candidat | `candidat@demo.local` | `Demo1234!` |
| Recruteur | `recruteur@demo.local` | `Demo1234!` |

## Installation locale

Prérequis : Node.js 20+, PostgreSQL 14+.

```bash
npm install
cp .env.example .env
```

Renseignez au minimum `DATABASE_URL` et `NEXTAUTH_URL`. Si `NEXTAUTH_SECRET` est absent, l'application en génère un et le conserve en base.

Exemple PostgreSQL local :

```bash
sudo -u postgres psql -c "CREATE USER jobsearch WITH PASSWORD 'jobsearch' CREATEDB;"
sudo -u postgres psql -c "CREATE DATABASE jobsearch OWNER jobsearch;"
```

Puis :

```bash
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```

L'application est disponible sur [http://localhost:3000](http://localhost:3000).

## Variables d'environnement

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `DATABASE_URL` | oui | Connexion PostgreSQL |
| `NEXTAUTH_URL` | oui | URL publique de l'app |
| `NEXTAUTH_SECRET` | non | Secret des sessions JWT. S'il est absent, il est généré et persisté dans `AppSetting` |
| `RESEND_API_KEY` | non | Envoi des alertes email. Si absent, l'envoi est journalisé et l'app continue |
| `EMAIL_FROM` | non | Expéditeur Resend |
| `UPLOADTHING_TOKEN` | non | Upload de CV via UploadThing. Si absent, stockage local dans `storage/uploads` |
| `ADZUNA_APP_ID` | non | Offres externes Adzuna |
| `ADZUNA_APP_KEY` | non | Offres externes Adzuna |
| `ADZUNA_COUNTRY` | non | Pays Adzuna, défaut `fr` |

### Stockage des CV

1. **UploadThing** si `UPLOADTHING_TOKEN` est présent (`/api/uploadthing`). Les fichiers sont privés : l'application ne conserve que la clé et sert le CV via `/api/resumes/[applicationId]` après contrôle de session.
2. **Stockage local** sinon : les fichiers sont écrits dans `storage/uploads` et servis par `/api/uploads/[filename]` uniquement au candidat propriétaire ou au recruteur concerné. Ce mode convient au développement. Sur Vercel, le système de fichiers est éphémère : utilisez UploadThing ou S3 en production.
3. **S3 (alternative documentée)** : créez un bucket, ajoutez `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` et `AWS_S3_BUCKET`, puis remplacez `saveLocalResume` dans `src/lib/storage.ts` par un `PutObject` vers S3. Cette alternative n'est pas branchée par défaut.

## Scripts

```bash
npm run dev          # serveur de développement
npm run typecheck    # vérification TypeScript
npm run build        # prisma generate + migrate/seed + next build
npm run db:migrate   # migrations Prisma
npm run db:seed      # données de démonstration
```

## Schéma Prisma

Le fichier `prisma/schema.prisma` décrit notamment :

- `User`, `Account`, `Session` — comptes NextAuth et rôle `CANDIDATE` ou `RECRUITER`
- `CandidateProfile` — compétences, CV, lieu
- `Company` et `RecruiterProfile` — entreprise et rattachement recruteur
- `Job` — offre (titre, lieu, contrat, salaires, mots-clés, dates) avec index de recherche
- `Favorite`, `Application`, `JobAlert` — favoris, candidatures et alertes

## Routes API

### Auth

- `GET/POST /api/auth/[...nextauth]` — session NextAuth (credentials)
- `POST /api/auth/register` — inscription candidat ou recruteur

### Offres et entreprises

- `GET /api/jobs` — recherche (`q`, `location`, `contractType` répétable, `salaryMin`, `salaryMax`, `page`, `pageSize`)
- `GET /api/jobs/[id]` — détail (id ou slug), score de matching si candidat connecté
- `POST /api/jobs/[id]/apply` — candidature (`multipart`: `resume`, `coverLetter`)
- `GET /api/companies/[slug]` — profil entreprise et offres actives

### Candidat

- `GET/POST/DELETE /api/favorites` — favoris
- `GET /api/applications` — candidatures envoyées
- `GET/POST /api/alerts` — alertes email
- `PATCH/DELETE /api/alerts/[id]` — activer ou supprimer une alerte
- `GET/PUT /api/candidate/profile` — profil et compétences (matching)

### Recruteur

- `GET /api/recruiter/dashboard` — statistiques
- `GET/POST /api/recruiter/jobs` — liste et publication (déclenche les alertes)
- `PATCH/DELETE /api/recruiter/jobs/[id]` — mise à jour ou suppression
- `GET /api/recruiter/applications` — candidatures reçues
- `PATCH /api/recruiter/applications/[id]` — changement de statut
- `GET/PUT /api/recruiter/company` — profil entreprise

### Fichiers

- `POST /api/upload` — upload local de CV
- `GET /api/uploads/[filename]` — lecture d'un CV local, session et droits requis
- `GET /api/resumes/[applicationId]` — lecture du CV d'une candidature
- `GET /api/candidate/resume` — lecture du CV du candidat connecté
- `GET/POST /api/uploadthing` — UploadThing si le token est configuré

Les pages `/candidate/*` et `/recruiter/*` sont protégées par le middleware selon le rôle.

## Recherche et matching

Les index Prisma couvrent titre, lieu, type de contrat, salaires, dates de publication, mots-clés (GIN) et statuts de candidature. Les filtres se combinent côté API.

Le score de matching compare les compétences du profil candidat avec le titre, la description et les mots-clés de l'offre.

Si `ADZUNA_APP_ID` et `ADZUNA_APP_KEY` sont présents, les offres Adzuna sont enregistrées puis affichées comme les offres locales, y compris leur fiche `/jobs/adzuna-…`. Sinon, seules les offres locales seedées sont affichées.

## Déploiement Vercel

1. Créez une base PostgreSQL (Vercel Postgres, Neon, Supabase, etc.) et copiez l'URL de connexion.
2. Importez le dépôt dans Vercel.
3. Ajoutez les variables d'environnement :
   - `DATABASE_URL`
   - `NEXTAUTH_URL` (URL de production, ex. `https://votre-app.vercel.app`)
   - `NEXTAUTH_SECRET` (chaîne longue aléatoire)
   - optionnellement `RESEND_API_KEY`, `EMAIL_FROM`, `UPLOADTHING_TOKEN`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`
4. Build command : `npm run build`. Cette commande exécute, dans l'ordre, `prisma generate`, puis `node scripts/release-db.mjs` (`prisma migrate deploy` et `prisma db seed` si `DATABASE_URL` est défini), puis `next build`.
5. Output : Next.js détecté automatiquement.
6. Le seed est idempotent : s'il existe déjà des utilisateurs, il ne recrée pas les comptes de démonstration.

En production, n'utilisez pas le stockage local des CV : le disque Vercel n'est pas persistant.

## Limites connues

- Sans `RESEND_API_KEY`, les alertes sont seulement journalisées.
- Sans clés Adzuna, le catalogue se limite aux offres locales.
- Sans `UPLOADTHING_TOKEN`, les CV restent sur le disque local.
- L'intégration S3 est documentée mais non implémentée par défaut.
