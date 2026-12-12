# Socle de données IFT

`schema.ts` est l'interface d'export unique ; les définitions sont réparties par domaine
dans `schema/`. Les identifiants texte sont compatibles avec Better Auth.
Les dates sont stockées avec fuseau ; Lomé est en UTC.
`updatedAt` est maintenu par Drizzle, pas par un trigger SQL pour les écritures externes.

## Préparation ultérieure, sur cible autorisée

1. Remplacer les valeurs d'exemple de `.env` ; générer un vrai secret Better Auth aléatoire.
2. Activer `CREATE EXTENSION IF NOT EXISTS vector;` dans la console SQL Neon.
3. Générer et relire les migrations avec `npm run db:generate`. En production,
   utiliser des migrations versionnées ; `db:push` reste un outil de prototypage.
4. Appliquer le schéma uniquement après confirmation de la cible.
5. Sur une branche Neon dédiée sans données réelles, définir `IFT_DEMO_SEED=true`
   et `IFT_DEMO_PASSWORD` (aléatoire, au moins 16 caractères, hors Git), puis `npm run db:seed`.

Le seed est atomique via `db.batch` Neon HTTP et idempotent par identifiants fixes.
Il n'écrase aucune ligne existante ; un conflit d'adresse/slug avec une autre identité
annule le lot. Les dates sont relatives au premier lancement ; les relances ne les déplacent pas.
Les trois comptes utilisent le mot de passe fourni, haché avec Better Auth, sans session
précréée, sans consentement inventé et sans prétendre vérifier une adresse électronique.
Les coordonnées de référents sont fictives (`example.org`) ; les téléphones sont omis.

## Limites et sécurité à terminer

- Better Auth, le RBAC et la connexion jury sont configurés côté serveur ; voir
  `src/server/README.md` pour les contrats et limites. Les transactions interactives
  sont désactivées ; les champs rôle, communauté et consentement sont protégés.
- Le schéma ne remplace pas les autorisations serveur : aucune exposition publique directe
  de tables, contacts privés, conventions ou documents ; tester les trois rôles.
- L'index salle/dates accélère la détection, mais ne bloque pas les réservations concurrentes.
  Les actions utilisent un verrou transactionnel PostgreSQL dans un batch Neon HTTP ;
  les écritures directes et imports doivent respecter le même protocole.
- Les statistiques peuvent être partielles (non-réponses) mais ne dépassent jamais le total.
  Les champs narratifs ne doivent contenir ni listes nominatives ni données sensibles.
- Les sources RAG sont polymorphes : vérifier existence, validation, droits et nettoyage côté
  serveur. Ne jamais récupérer une convention pour un non-admin, même via recherche vectorielle.
  Les embeddings restent NULL jusqu'à leur génération réelle ; pas de vecteurs factices.
- `audit_logs` conserve le rôle au moment de l'action ; protéger le journal en écriture seule
  via des droits PostgreSQL dédiés et définir la rétention. La table seule ne journalise pas les accès.
- Les secrets, jetons et données sensibles ne doivent pas apparaître dans les logs.
  Définir aussi la conservation des IP et agents utilisateurs standard de Better Auth.

Aucun `db:push`, seed ou accès Neon n'est nécessaire pour `npx tsc --noEmit`.
