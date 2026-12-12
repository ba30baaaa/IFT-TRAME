# Architecture serveur IFT-TRAME

- Auth : `lib/auth.ts`, route `/api/auth/*`, client typé et gardes `auth-server.ts`.
  Inscription publique désactivée ; rôle, communauté et consentement non modifiables
  via les endpoints utilisateur Better Auth. Le consentement nécessite une mutation
  dédiée et datée, pas une simple mise à jour client du booléen.
- `proxy.ts` contrôle réellement la session et le rôle en base, mais chaque requête
  privée et action vérifie aussi les droits indépendamment du proxy. Aucun cache
   de session côté cookie. Les données du dashboard sont filtrées avant transmission au client.
- Les actions et requêtes retournent `Result<T>` : succès `{ ok: true, data }`,
  échec `{ ok: false, error: { code, message } }`, sans détails SQL ni secrets.
- Les créations de communautés sont réservées à l'Institut : un responsable a déjà
  une communauté obligatoire en base. Le rôle `responsable_communaute` consulte sa fiche ;
  sa modification reste réservée à `admin_institut`. Les événements et bilans sont limités à sa communauté.
- Les projections publiques excluent les contacts personnels et les documents internes.
  Les conventions, leurs documents et échéances sont strictement réservés à l'admin.
  Neon Object Storage utilise le bucket privé `uploads` : contrôle de l'entité, de la communauté,
  de l'usage et du rattachement avant émission d'une URL signée valable 300 secondes.
  Une URL déjà émise reste utilisable jusqu'à expiration, même après révocation de session.
- Audit et mutations métier sont liés par CTE dans une instruction atomique ; une
  défaillance d'audit annule la mutation. Les consultations de conventions sont aussi journalisées.
- Conflits de salle : intervalles semi-ouverts, créneaux contigus autorisés, annulations
  ignorées. Un batch Neon HTTP verrouille la table événements avant le contrôle et
  l'écriture. Toutes les instances utilisent le même verrou PostgreSQL. Les imports
  externes et SQL directs doivent suivre la même règle ; l'index seul n'est pas une
  contrainte d'exclusion. Utiliser des noms de salles canoniques ; préciser le lieu
  exact hors-les-murs plutôt qu'un nom collectif.
- Un bilan nécessite un événement terminé. Toute re-soumission invalide la validation
  et le document RAG ; validation admin, synchronisation RAG et audit sont atomiques.
  Un contenu changé perd son embedding ; aucun vecteur artificiel n'est généré.
  Les mises à jour de conventions, fiches et événements invalident aussi leurs notes RAG.
- Les KPI sont calculés en SQL sur les bilans validés : admin global, responsable limité
  à sa communauté. Les totaux comptent des participations, pas des personnes uniques.
  Certaines requêtes sont plafonnées à 100 lignes ; le chargement principal du dashboard
  n'est pas paginé. Prévoir une pagination pour les volumes importants.

## Démonstration et exploitation

`IFT_DEMO_LOGIN=true` active la connexion 1-clic uniquement hors production, avec
`IFT_DEMO_PASSWORD` côté serveur. Garder cette option sur une branche sans données réelles.
La connexion est auditée et limitée en base à dix tentatives par minute et par rôle
(trois lignes réservées dans `verification`, aucune IP collectée).

Les routes Better Auth ont leur limiteur mémoire standard : en déploiement multi-instance,
ajouter un limiteur partagé ou une protection à l'entrée pour les routes d'authentification.
Ce limiteur mémoire ne remplace pas un contrôle distribué en production.
Configurer une URL HTTPS et un vrai secret aléatoire avant lancement. Le provisionnement
et la récupération des comptes de production restent à définir avec l'Institut.

Le seed ajoute une fiche institutionnelle IFT et les trois événements fournis de décembre
2026 en `Africa/Lome` (UTC). Faute d'enum événement RAG, leurs résumés utilisent
`note_cadrage` avec `metadata.eventId` ; validation éditoriale encore requise.
L'action serveur `runAiAgent` réserve les quatre assistants à `admin_institut`.
La récupération vérifie `rag_documents.is_validated`, l'existence des sources et,
pour les bilans, `is_validated_by_ift`. Les conventions ne sont recherchées que
pour l'assistant Conventions. La validation d'un bilan synchronise son document
RAG dans la même instruction SQL ; une resoumission révoque les deux validations.
La recherche utilise le Full-Text français et les trigrammes PostgreSQL ; les
embeddings ne sont pas générés automatiquement.

Les instructions documentaires sont traitées comme des données non fiables.
Les citations retournées sont limitées aux sources autorisées, sans garantir
l'exactitude de chaque affirmation : une confirmation humaine reste obligatoire.
Le fournisseur ne dispose d'aucun outil de mutation. Les réponses sont bornées à
200 000 octets ; la FIFO accepte au plus huit générations actives ou en attente
par processus. Ces limites ne remplacent pas des quotas distribués.

Les tests TypeScript et le seed ne constituent pas une recette fonctionnelle du RBAC.
La recette HTTP, la politique de conservation et les permissions d'écriture du journal
restent à vérifier sur le déploiement cible, selon `CHECKLIST.md`.
