# Recette officielle du hackathon

Institut Français du Togo × Les Pros de la Tech — Deadline : 15 déc. 2026.
Une case cochée exige une preuve reproductible ; ce document n'atteste pas la conformité juridique.
Preuves disponibles : 44 tests unitaires locaux réussis, TypeScript et ESLint sans erreur ; recette HTTP ciblée du 13/12/2026 ; confirmation manuelle du porteur du projet sur la page Agents IA en production. Aucun nouvel appel au LLM n’a été effectué pour cette mise à jour documentaire. Les cases cochées ci-dessous sont limitées au périmètre décrit ; elles ne valent pas audit exhaustif.

## Étape 1 — Socle technique et sécurité
Critère : Réalisation technique — 20 pts.
- [x] Next.js 16 App Router, TypeScript strict, Tailwind v4 ; compilation sans erreur (TypeScript, ESLint, tests et build locaux du 13/12/2026).
- [x] Neon Postgres + Drizzle ORM, driver HTTP exclusif, secrets hors Git (configuration du dépôt et recette de connexion ; seul `.env.example` fictif est suivi).
- [ ] Activer `CREATE EXTENSION IF NOT EXISTS vector;` sur la cible autorisée avant les tables.
- [ ] Générer et relire les migrations SQL ; tester les contraintes sur une branche dédiée.
- [ ] Better Auth : adaptateur Drizzle, champs supplémentaires non modifiables par le client,
  cookies sécurisés, limitation des tentatives et protection des mutations.
- [x] Contrôles serveur des rôles `admin_institut`, `responsable_communaute`, `visiteur_public` (`src/lib/auth-server.ts`, `src/app/dashboard/page.tsx` ; recette HTTP distincte ci-dessous).
- [x] Responsable limité à sa communauté ; visiteur limité aux champs publics explicites (gardes serveur, `src/server/queries/dashboard.ts`, `src/app/page.tsx` ; preuve statique).
- [x] Conventions : gardes serveur hors admin, documents et actions IA refusés au Référent ; stockage privé et liens signés vérifiés par recette HTTP. Tests locaux des documents/RAG et cloisonnement ; ne vaut pas test distant exhaustif des exports, recherches et caches.
- [x] Comptes jury 1-clic réservés à une démonstration isolée, désactivés en production (`src/server/actions/auth-actions.ts`).
- [ ] Tester accès direct par identifiant, élévation de privilèges et absence de fuite inter-rôles.
- [x] Recette HTTP ciblée du 13/12/2026 sur Vercel : connexions Admin/Référent, cookies Secure, fermeture des sessions ; refus Référent des pages Conventions/Agents IA/Audit (redirections React) et actions IA/documents de conventions (`FORBIDDEN`). Ne vaut pas recette exhaustive inter-communautés.
- [x] Upload convention : PDF fictif Admin accepté (201), URL signée lisible (200), refus anonyme (401) et Référent (403). Fichier de recette privé non rattaché conservé ; expiration effective et taille frontière restent à tester.
- [ ] Seed idempotent : 3 comptes, 5 communautés, 6 événements, 3 conventions, 3 bilans.

## Étape 2 — Modules métier Phase 1
Critères : Pertinence — 20 pts ; Qualité de la solution — 20 pts.
- [ ] Vitrine publique légère : annuaire, agenda, chiffres clés, uniquement données publiables.
- [x] Annuaire des communautés et référents ; contacts privés distincts du contact public (registre interne, schéma et projections dans `src/server/queries/communities.ts`).
- [x] Programmation : création, modification, statuts et filtres des événements (`src/server/actions/events.ts`, `src/components/dashboard/events-registry.tsx`).
- [ ] Conflits dates/salles : chevauchement `début < autre fin ET fin > autre début`,
  exclusion des annulations, créneaux contigus autorisés ; tester modifications et concurrence.
- [ ] Définir la capacité et l'identité des salles ; ne pas bloquer tout « Hors-les-murs » ensemble.
- [x] Conventions : engagements, pièces privées, échéances, renouvellement et alertes configurables (`registry-detail.tsx`, `src/lib/convention-status.ts`, tests ; alertes à la consultation, sans email automatique).
- [ ] Reporting jeunesse Recharts : bilans agrégés, cohérence des totaux, validation IFT,
  filtres communauté/période et restitution accessible sans graphique.
- [ ] Démontrer un parcours complet communauté → événement → bilan → indicateurs.

## Étape 3 — Conformité réglementaire transversale
- [ ] Examiner les obligations de la Loi togolaise n° 2019-014 et du RGPD selon leur applicabilité (validation juridique par l’Institut non attestée).
- [ ] Minimisation : aucun fichier nominatif de participants ; statistiques agrégées uniquement.
- [ ] Consentement explicite et daté lorsqu'il est requis ; retrait, information et droits documentés (aucun parcours métier dédié ; choix cookies distinct du consentement métier).
- [x] Mentions RGPD / loi n° 2019-014 et limites de conformité dans la notice du pied de page et `README.md` ; analyse de minimisation dans `docs/conformite-brief.md` (pas une certification).
- [ ] Définir bases légales, durées de conservation, suppression/anonymisation, hébergement
  et transferts aux sous-traitants ; précautions renforcées pour les mineurs et petits effectifs.
- [ ] `audit_logs` : journaliser authentifications, mutations, refus, validations, accès sensibles
  et exports ; pas de mots de passe, jetons ni documents privés dans les détails.
- [ ] Journal protégé contre modification/suppression ; IP hachée avec secret et rétention limitée.

## Étape 4 — Couche IA Phase 2
Critère : Utilisation de l'IA — 20 pts.
- [ ] Orchestrateur serveur + schémas Zod partagés + API LLM gratuite ; quotas et repli sans IA.
- [x] Quatre assistants déployés : Communautés, Événements, Conventions, Mémoire & Impact ; interface et questions rapides dynamiques confirmées manuellement en production par le porteur du projet. Recherche RAG textuelle PostgreSQL actuelle, sans génération automatique d’embeddings.
- [ ] Recherche vectorielle `pgvector` : embeddings 768 dimensions et modèle compatible à attester si exigés par le brief.
- [ ] Brief Intelligent : synthèse contextualisée avec besoins, calendrier, risques et indicateurs.
- [x] Trois garde-fous : sources citées, mention « À confirmer », validation humaine obligatoire
  avant toute écriture ; aucune mutation autonome de l'IA (`src/server/ai/generation.ts`, orchestrateur et tests).
- [x] RAG : documents validés, filtrage des droits avant récupération, pas de conventions hors admin (`src/server/ai/retrieval.ts`, orchestrateur et tests locaux ; refus distant des actions IA au Référent vérifié).
- [ ] Gérer sources supprimées/modifiées, embeddings manquants et injections dans les documents.
- [x] IA en production : erreur d’indisponibilité résolue et réponse avec sources confirmées manuellement par le porteur du projet sur https://ift-trame.vercel.app ; interface des quatre assistants et questions rapides dynamiques en ligne. Cette confirmation ne constitue pas une recette fonctionnelle exhaustive des quatre domaines.
- [x] Prompt renforcé et tests d’isolation RAG/pièces jointes publiés ; réponses concises demandées, citations structurées et plafond de 1 000 tokens testés hors ligne dans les deux formats d’API. Résistance réelle du modèle aux injections non certifiée.

## Étape 5 — Ergonomie et livrables
Critère : Présentation & Pitch — 20 pts. Total jury : 100 pts.
- [ ] UI 100 % française, sobre, zéro emoji, icônes Lucide, mobile-first et accessible.
- [ ] PWA installable légère ; manifest, icônes, HTTPS ; aucun cache hors-ligne de données privées.
- [ ] Tester faible débit à Lomé, clavier, lecteurs d'écran, safe-area et petits écrans.
- [x] README complet : installation, variables, schéma, seed, sécurité et limites connues (liens vers guides de déploiement, administration et conformité).
- [x] Procédure pas-à-pas Vercel / Neon documentée dans `docs/deploiement-vercel.md` : variables, base, stockage privé, comptes et recette.
- [x] Déploiement Vercel accessible et recette ciblée exécutée sur la cible réelle : connexions, rôles et stockage privé ; page Agents IA actualisée confirmée manuellement par le porteur du projet.
- [ ] Faire valider la politique de sauvegardes automatisées et tester la restauration ; attester la procédure de migrations de production avec l’Institut.
- [x] URL Vercel HTTPS en ligne : https://ift-trame.vercel.app ; vitrine et portail HTTP 200 le 13/12/2026, dashboard anonyme redirigé vers `/ift-trame`. Mise en ligne de l’interface Agents IA actualisée confirmée par le porteur du projet ; identité exacte du commit déployé non vérifiée automatiquement.
- [x] Connexions Admin Institut et Référent communauté vérifiées le 13/12/2026 après rotation distincte et révocation de huit anciennes sessions ; Visiteur public anonyme sur `/`, sans espace interne. Accès à transmettre confidentiellement au jury, jamais dans Git ou la vidéo ; connexion du compte visiteur non testée.
- [x] Guide rapide Admin Institut : connexion, communautés/référents, programmation, conventions/alertes, bilans/validation RAG, export et quatre assistants IA (`docs/guide-admin.md`).
- [ ] Vidéo de démonstration 3–5 min : contexte, trois rôles, conflit salle, alerte convention, bilan, Brief Intelligent (vidéo et lien jury à fournir).
- [ ] Répétition avant le 15 décembre 2026 ; accès jury vérifié sans exposer de données réelles.
