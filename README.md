# IFT-TRAME

Plateforme de pilotage événementiel, communautaire et d’impact de l’Institut français du Togo, dans le cadre du hackathon Institut français du Togo × Les Pros de la Tech.

## Fonctionnalités

- **Vitrine publique `/`** : programmation confirmée et publiée, présentation de l’Institut et des espaces.
- **Administration Institut** : gestion des communautés, événements, conventions privées, bilans, utilisateurs et validations ; journal d’audit et indicateurs d’impact.
- **Espace Référent de communauté** : consultation de sa communauté, gestion de ses événements et soumission de ses bilans. Les données des autres communautés ne sont pas accessibles.
- **Quatre assistants IA**, réservés à l’administration : Communautés/CRM, Événements/Logistique, Conventions et Mémoire/Bilans. La recherche RAG exploite les documents validés et les sources autorisées. Les réponses citent leurs sources et nécessitent une confirmation humaine ; aucune écriture métier autonome n’est effectuée.

Le portail interne est accessible sur `/ift-trame`, puis `/dashboard` selon les permissions du compte. Les statistiques comptent des participations, pas des personnes uniques.

## Stack technique

Next.js 16 App Router, React, TypeScript strict, Tailwind CSS v4, Neon PostgreSQL avec Drizzle ORM et driver HTTP, Better Auth, Neon Object Storage privé, Recharts et Lucide. L’IA utilise un fournisseur compatible avec les API Chat Completions ou Responses.

## Installation locale

Prérequis : Node.js compatible avec Next.js 16, npm et une branche Neon dédiée au développement.

```powershell
npm install
Copy-Item .env.example .env.local
```

Renseigner localement `DATABASE_URL`, un `BETTER_AUTH_SECRET` aléatoire d’au moins 32 caractères et `BETTER_AUTH_URL` (`http://localhost:3000` en local). Ne jamais publier les fichiers de configuration secrets. Les variables `LLM_*` sont nécessaires pour utiliser les assistants IA ; les identifiants `AWS_*` du stockage sont fournis par la configuration Neon locale.

### Préparation de la base

Ces commandes ne doivent viser qu’une branche explicitement autorisée. Les outils de base utilisent `dotenv` ; dans PowerShell, préciser le fichier local :

```powershell
$env:DOTENV_CONFIG_PATH = ".env.local"
npm run db:generate
```

Activer les extensions PostgreSQL `vector` et `pg_trgm` sur la cible autorisée avant de créer les tables et leurs index. Relire les migrations générées et organiser leur application versionnée en production. Pour un prototype sur une branche de développement uniquement :

```powershell
npm run db:push
npm run db:fts
```

Le seed est facultatif, réservé à une branche de démonstration isolée : définir localement `IFT_DEMO_SEED=true` et un `IFT_DEMO_PASSWORD` aléatoire d’au moins 16 caractères, puis lancer `npm run db:seed`. Ne jamais lancer ces opérations sur une base de production sans procédure et autorisation dédiées.

### Lancement

```powershell
npm run dev
```

Ouvrir `http://localhost:3000`. Pour vérifier le mode production local :

```powershell
npm run build
npm run start
```

HTTPS et cookies Secure sont imposés en production, avec une exception HTTP pour `localhost` et `127.0.0.1` hors Vercel.

## Vérifications

```powershell
npx tsc --noEmit
npx eslint
$tests = Get-ChildItem -Path src -Recurse -Filter *.test.ts | ForEach-Object { $_.FullName }
node --conditions=react-server --import tsx --test $tests
npm run build
```

## Sécurité et limites

Les autorisations sont vérifiées côté serveur. Les conventions et leurs documents restent réservés à `admin_institut`. Les fichiers privés sont accessibles par des liens signés de cinq minutes ; un lien déjà émis reste utilisable jusqu’à son expiration. Une nouvelle soumission de bilan révoque sa validation et celle de sa représentation RAG.

Les routes d’authentification ont une limitation en mémoire : une protection partagée reste nécessaire en déploiement multi-instance. La FIFO IA est également locale au processus. Le RAG utilise actuellement la recherche textuelle PostgreSQL ; les embeddings ne sont pas générés automatiquement. Vérifier les conditions d’hébergement et de rétention du fournisseur IA avant de lui transmettre des données internes.

Les comptes de démonstration sont réservés à un environnement isolé. Aucun mot de passe n’est livré dans le dépôt ; le provisionnement des comptes de production est à organiser avec l’Institut. Les procédures d’exploitation et la recette de déploiement restent à valider sur la cible réelle.

Voir [`src/server/README.md`](src/server/README.md), [`src/db/README.md`](src/db/README.md) et [`CHECKLIST.md`](CHECKLIST.md).
