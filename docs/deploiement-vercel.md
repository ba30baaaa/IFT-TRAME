# Déploiement IFT-TRAME — Vercel et Neon

Procédure documentée, **non exécutée sur une cible réelle dans cet audit**. Aucun déploiement, compte de production, migration distante ni seed n’est attesté. Ne pas ouvrir le service avec des données réelles avant levée des réserves de sécurité et de conformité.

## 1. Préparer les environnements Neon

1. Créer ou sélectionner le projet Neon autorisé. Séparer les branches et identifiants Development, Preview et Production ; ne pas brancher une Preview sur des données réelles.
2. Récupérer la chaîne PostgreSQL TLS dans la console Neon, avec `sslmode=require`. L’application utilise exclusivement `@neondatabase/serverless` et `drizzle-orm/neon-http` (`src/db/index.ts`). Ne pas substituer un driver TCP.
3. Sur la cible explicitement autorisée, activer `vector` et `pg_trgm` avant création des tables et index. Générer les migrations avec `npm run db:generate`, relire le SQL puis organiser son application versionnée par l’exploitant. Il n’existe pas de script `db:migrate` prêt à lancer dans ce dépôt. Ne pas lancer `db:push` sur Production ; il est réservé au prototypage sur branche dédiée.
4. Préparer la recherche française/trigrammes avec le SQL de `src/db/setup-fts.ts` ; `npm run db:fts` écrit dans la base et requiert la même autorisation. Vérifier tables, contraintes, index, droits SQL et sauvegardes/restauration.
5. Pour les fichiers, créer/vérifier le bucket **privé** `uploads` de Neon Object Storage (`neon.ts`). Obtenir des identifiants limités à l’environnement et l’endpoint S3 auprès de Neon. Le fichier `neon.ts` ne prouve pas que le bucket distant existe ni qu’il est privé.

## 2. Importer le dépôt dans Vercel

Importer le dépôt GitHub, choisir le preset Next.js, la racine du dépôt et une version de Node.js compatible avec Next.js 16. Conserver `npm run build` et la sortie Next.js par défaut. La branche de production est `main`. Ne mettre aucune opération de migration ou seed dans le build ; celui-ci ne doit pas dépendre de données réelles.

Configurer les variables **séparément** dans les scopes Preview et Production, sans valeur secrète dans Git, un ticket ou une capture d’écran. `.env.example` est uniquement un gabarit fictif local, pas une configuration Vercel.

| Variable | Usage / règle |
| --- | --- |
| `DATABASE_URL` | Obligatoire dès import serveur ; chaîne TLS de la branche Neon correspondante. |
| `BETTER_AUTH_SECRET` | Obligatoire ; secret aléatoire réel d’au moins 32 caractères, distinct par environnement. Le placeholder est refusé. |
| `BETTER_AUTH_URL` | Obligatoire ; origine HTTPS exacte du déploiement, sans identifiants dans l’URL. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Requis pour les fichiers ; identifiants privés du stockage correspondant. |
| `AWS_ENDPOINT_URL_S3`, `AWS_REGION` | Requis pour les fichiers ; valeurs fournies par le stockage, pas une région déduite arbitrairement. |
| `LLM_BASE_URL` | Requise pour l’IA ; base HTTPS sans identifiants, paramètres ni fragment. |
| `LLM_API_KEY`, `LLM_MODEL` | Requis pour l’IA ; accès fournisseur et identifiant du modèle. |
| `LLM_API_FORMAT` | Facultative : `chat_completions` (défaut) ou `responses`. |
| `LLM_MIN_INTERVAL_MS` | Facultative : intervalle local, `1000` par défaut ; ce n’est pas un quota distribué. |
| `NEXT_PUBLIC_APP_URL` | Facultative ; origine publique, jamais de secret. Le navigateur utilise son origine courante. |

Ne pas définir `IFT_DEMO_LOGIN`, `IFT_DEMO_PASSWORD` ni `IFT_DEMO_SEED` sur Vercel. Laisser la plateforme gérer `NODE_ENV`, `VERCEL` et `VERCEL_URL`. Preview exécute aussi le mode production : la connexion démo y est bloquée. `VERCEL_URL` ne remplace pas `BETTER_AUTH_URL` ; si l’URL Preview n’est pas encore connue, obtenir son domaine puis renseigner l’origine et redéployer avant de tester la connexion. Redéployer après toute modification des variables. Ne jamais préfixer une clé privée par `NEXT_PUBLIC_`.

## 3. Préparer les comptes jury sans exposer leurs accès

L’inscription publique est désactivée. L’Institut et l’exploitant doivent définir et exécuter un provisionnement sécurisé compatible Better Auth, incluant identifiants hachés, rôles et rattachements, puis tester connexion et récupération. Le menu « Utilisateurs & rôles » modifie des comptes existants, il ne fournit pas ce provisionnement initial. Ne pas insérer un mot de passe en clair en SQL ni attribuer un rôle à partir d’une saisie client.

Prévoir un compte Admin Institut, un Responsable communauté rattaché et, pour la recette des refus, un Visiteur public ; la vitrine reste accessible anonymement. Transmettre les accès au jury hors Git. Le seed n’est qu’une option sur une base de démonstration isolée explicitement autorisée, jamais une étape automatique de production. Les comptes de test sur la cible Vercel restent **à créer et vérifier**.

## 4. Déployer puis effectuer la recette

1. Lancer le déploiement et relever son URL HTTPS, le commit déployé et la date de recette dans `CHECKLIST.md`, sans identifiants secrets.
2. Contrôler `/`, `/ift-trame`, `/dashboard`, la connexion et déconnexion. Vérifier cookies Secure et les en-têtes de `next.config.ts`.
3. Tester les trois rôles : accès admin complet ; responsable limité à sa communauté ; visiteur refusé dans le dashboard. Essayer les identifiants d’une autre communauté, actions directes, pièces privées et conventions via recherches/export/RAG ; vérifier les refus côté serveur et l’absence de contenu privé dans le flux public.
4. Créer une communauté fictive, un événement puis un bilan après passage à Terminé ; valider le bilan, vérifier KPI, CSV et document RAG. Soumettre de nouveau et vérifier la révocation des validations.
5. Vérifier conventions, alerte d’échéance et liens privés expirant après 300 secondes. Tester un PDF valide proche de 4 Mo et le refus d’un dépassement ; le corps inclut 64 Kio de marge multipart sous le plafond Vercel standard de 4,5 Mo.
6. Tester les quatre assistants avec sources validées et fournisseur autorisé, puis son indisponibilité ; vérifier sources citées, réserves et absence d’écriture automatique. Confirmer les tarifs/quotas réels du fournisseur : la gratuité n’est pas prouvée par le code.
7. Sur téléphone et réseau limité, tester première visite, navigation, images, formulaires, clavier et lecteurs d’écran. Mesurer le poids transféré et le temps de réponse ; aucune mesure réelle à Lomé n’est attestée.
8. Vérifier la journalisation attendue, les permissions SQL du journal, sa rétention, les sauvegardes et la procédure de restauration. Confirmer notice d’information et processus de droits avec l’Institut.

## 5. Réserves avant ouverture publique

- Limiteur Better Auth et file/quota IA locaux au processus : ajouter une protection partagée adaptée au multi-instance, puis tester les abus.
- Consentement métier explicite/daté et retrait non implémentés ; bases légales, conservation et sous-traitants à valider avant données réelles.
- Journal d’audit métier présent, mais couverture des authentifications ordinaires/refus à compléter ou vérifier ; aucune preuve d’inaltérabilité SQL ni de rétention définie.
- Dashboard non paginé et catalogue documentaire chargé avec le dashboard : tester les volumes avant exploitation à grande échelle.
- CSP autorise encore les scripts inline ; réévaluer son durcissement. Les alertes et tests du dépôt ne constituent pas une homologation de production.

Voir [le guide Admin](guide-admin.md), [l’audit du brief](conformite-brief.md) et [la recette](../CHECKLIST.md).
