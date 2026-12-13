# IFT-TRAME

Plateforme de pilotage événementiel, communautaire et d’impact de l’Institut français du Togo, dans le cadre du hackathon Institut français du Togo × Les Pros de la Tech.

## Fonctionnalités

- **Vitrine publique `/`** : programmation confirmée et publiée, présentation de l’Institut et des espaces.
- **Administration Institut** : gestion des communautés, événements, conventions privées, bilans, utilisateurs et validations ; journal d’audit et indicateurs d’impact.
- **Espace Référent de communauté** : consultation de sa communauté, gestion de ses événements et soumission de ses bilans. Les données des autres communautés ne sont pas accessibles.
- **Quatre assistants IA**, réservés à l’administration : Communautés/CRM, Événements/Logistique, Conventions et Mémoire/Bilans. La recherche RAG exploite les documents validés et les sources autorisées. Les réponses citent leurs sources et nécessitent une confirmation humaine ; aucune écriture métier autonome n’est effectuée.

Le portail interne est accessible sur `/ift-trame`, puis `/dashboard` selon les permissions du compte. Les statistiques comptent des participations, pas des personnes uniques.

### Accès pour le jury

Application : <https://ift-trame.vercel.app>. Le **Visiteur public accède anonymement à `/`**, sans compte ; il ne dispose pas d’espace interne. Les accès Admin Institut et Référent communauté sont transmis confidentiellement au jury dans le dossier de soumission, jamais dans ce dépôt ni dans la vidéo. Sur `/ift-trame`, choisir respectivement « Direction & Admin » ou « Référent Communauté ». La connexion rapide de démonstration reste désactivée sur Vercel.

Recette HTTP du 13/12/2026 : les deux connexions et les pages Admin fonctionnent ; le Référent est refusé sur Conventions, Agents IA et Audit ainsi que sur les actions IA et documents de conventions. L’accès anonyme au dashboard redirige vers le portail. Un PDF fictif envoyé par l’Admin a été accepté et lu par URL signée ; l’upload convention est refusé en anonyme (401) et au Référent (403). Le fichier de recette non rattaché est conservé dans le stockage privé ; aucun registre métier n’a été créé. Les sessions de recette ont été fermées. Ces contrôles HTTP ne remplacent pas une recette visuelle complète ni les tests de fuite entre toutes les communautés.

Les quatre assistants IA sont déployés sur Vercel : questions rapides par domaine, citations vérifiables, confirmation humaine obligatoire et contrôles de cloisonnement des données côté serveur. Vérification manuelle en production confirmée par le porteur du projet : interface des quatre assistants et questions rapides dynamiques en ligne, réponse avec sources et erreur d’indisponibilité résolue. Les protections du prompt sont publiées ; elles ne garantissent pas à elles seules l’absence d’injection.

## Stack technique

Next.js 16 App Router, React, TypeScript strict, Tailwind CSS v4, Neon PostgreSQL avec Drizzle ORM et driver HTTP, Better Auth, Neon Object Storage privé et Lucide. Les graphiques actuels sont en SVG ; Recharts est installé mais non importé dans `src/`. L’IA utilise un fournisseur compatible avec les API Chat Completions ou Responses.

## Guides et livrables jury

- [Déploiement pas-à-pas sur Vercel et configuration Neon](docs/deploiement-vercel.md).
- [Guide rapide Admin Institut](docs/guide-admin.md) : connexion, communautés, événements, bilans, conventions, export et quatre assistants IA.
- [Audit comparatif du brief officiel](docs/conformite-brief.md) : preuves, limites réglementaires et faible débit.
- [Recette et livrables jury](CHECKLIST.md) : accès, stockage privé et assistants IA vérifiés en production selon les preuves indiquées ; vidéo et validations institutionnelles ou exhaustives encore à finaliser.
- Vidéo de démonstration (3 à 5 min) : *lien ajouté avant soumission finale*.

## Données personnelles et information

Le RGPD selon son applicabilité et la loi togolaise n° 2019-014 constituent le cadre à examiner avec l’Institut ; ce dépôt ne certifie pas la conformité juridique. La notice « Confidentialité & Données » du pied de page les cite déjà et indique comment demander accès ou rectification à l’accueil de l’IFT.

Les projections publiques excluent les contacts privés des référents ; un contact public distinct est facultatif. Les bilans utilisent des nombres agrégés, sans registre nominatif des participants. Ne saisir ni données sensibles ni noms de participants dans les textes libres ou fichiers ; leur contenu n’est pas automatiquement anonymisé. Les champs de compte et de référent restent des données personnelles nécessaires à justifier, et les petits effectifs peuvent rester identifiants.

Le bandeau cookies enregistre un choix local d’information, pas un consentement aux traitements métier. Aucun traceur facultatif n’est activé. Les champs `consentGiven` / `consentDate` sont protégés et cohérents en base, mais **aucun parcours dédié de recueil, preuve et retrait du consentement métier n’est implémenté**. Lorsqu’un traitement exige ce consentement, ne pas l’activer avant ce parcours. L’Institut doit préciser les bases légales, finalités, durées, droits, sous-traitants, transferts et mesures pour les mineurs avant l’utilisation de données réelles ; voir [les réserves détaillées](docs/conformite-brief.md).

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

Les comptes de démonstration sont réservés à un environnement isolé. Aucun mot de passe n’est livré dans le dépôt ; les comptes jury distincts ont été vérifiés en production et leurs accès sont transmis confidentiellement. Le provisionnement pérenne reste à organiser avec l’Institut. La politique de sauvegardes automatisées et de restauration, la validation juridique finale et l’audit complet d’accessibilité et de fonctionnement à faible débit restent à attester.

Voir [`src/server/README.md`](src/server/README.md), [`src/db/README.md`](src/db/README.md) et [`CHECKLIST.md`](CHECKLIST.md).
