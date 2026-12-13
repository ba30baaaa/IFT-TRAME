# Recette officielle du hackathon

Institut Français du Togo × Les Pros de la Tech — Deadline : 15 déc. 2026.
Une case cochée exige une preuve reproductible ; ce document n'atteste pas la conformité juridique.

## Étape 1 — Socle technique et sécurité
Critère : Réalisation technique — 20 pts.
- [ ] Next.js 16 App Router, TypeScript strict, Tailwind v4 ; compilation sans erreur.
- [ ] Neon Postgres + Drizzle ORM, driver HTTP exclusif, secrets hors Git.
- [ ] Activer `CREATE EXTENSION IF NOT EXISTS vector;` sur la cible autorisée avant les tables.
- [ ] Générer et relire les migrations SQL ; tester les contraintes sur une branche dédiée.
- [ ] Better Auth : adaptateur Drizzle, champs supplémentaires non modifiables par le client,
  cookies sécurisés, limitation des tentatives et protection des mutations.
- [ ] Contrôles serveur des rôles `admin_institut`, `responsable_communaute`, `visiteur_public`.
- [ ] Responsable limité à sa communauté ; visiteur limité aux champs publics explicites.
- [ ] Conventions : refus serveur hors admin, y compris documents, exports, recherches,
  caches, RAG et réponses IA ; stockage privé et liens temporaires autorisés.
- [ ] Comptes jury 1-clic réservés à une démonstration isolée, désactivés en production.
- [ ] Tester accès direct par identifiant, élévation de privilèges et absence de fuite inter-rôles.
- [ ] Seed idempotent : 3 comptes, 5 communautés, 6 événements, 3 conventions, 3 bilans.

## Étape 2 — Modules métier Phase 1
Critères : Pertinence — 20 pts ; Qualité de la solution — 20 pts.
- [ ] Vitrine publique légère : annuaire, agenda, chiffres clés, uniquement données publiables.
- [ ] Annuaire des communautés et référents ; contacts privés distincts du contact public.
- [ ] Programmation : création, modification, statuts et filtres des événements.
- [ ] Conflits dates/salles : chevauchement `début < autre fin ET fin > autre début`,
  exclusion des annulations, créneaux contigus autorisés ; tester modifications et concurrence.
- [ ] Définir la capacité et l'identité des salles ; ne pas bloquer tout « Hors-les-murs » ensemble.
- [ ] Conventions : engagements, pièces privées, échéances, renouvellement et alertes configurables.
- [ ] Reporting jeunesse Recharts : bilans agrégés, cohérence des totaux, validation IFT,
  filtres communauté/période et restitution accessible sans graphique.
- [ ] Démontrer un parcours complet communauté → événement → bilan → indicateurs.

## Étape 3 — Conformité réglementaire transversale
- [ ] Examiner les obligations de la Loi togolaise n° 2019-014 et du RGPD selon leur applicabilité.
- [ ] Minimisation : aucun fichier nominatif de participants ; statistiques agrégées uniquement.
- [ ] Consentement explicite et daté lorsqu'il est requis ; retrait, information et droits documentés.
- [ ] Définir bases légales, durées de conservation, suppression/anonymisation, hébergement
  et transferts aux sous-traitants ; précautions renforcées pour les mineurs et petits effectifs.
- [ ] `audit_logs` : journaliser authentifications, mutations, refus, validations, accès sensibles
  et exports ; pas de mots de passe, jetons ni documents privés dans les détails.
- [ ] Journal protégé contre modification/suppression ; IP hachée avec secret et rétention limitée.

## Étape 4 — Couche IA Phase 2
Critère : Utilisation de l'IA — 20 pts.
- [ ] Orchestrateur serveur + schémas Zod partagés + API LLM gratuite ; quotas et repli sans IA.
- [ ] Quatre sous-agents : Communautés/CRM, Événements/Logistique, Conventions,
  Mémoire/Bilans RAG `pgvector` (768 dimensions, modèle d'embedding compatible).
- [ ] Brief Intelligent : synthèse contextualisée avec besoins, calendrier, risques et indicateurs.
- [ ] Trois garde-fous : sources citées, mention « À confirmer », validation humaine obligatoire
  avant toute écriture ; aucune mutation autonome de l'IA.
- [ ] RAG : documents validés, filtrage des droits avant récupération, pas de conventions hors admin.
- [ ] Gérer sources supprimées/modifiées, embeddings manquants et injections dans les documents.

## Étape 5 — Ergonomie et livrables
Critère : Présentation & Pitch — 20 pts. Total jury : 100 pts.
- [ ] UI 100 % française, sobre, zéro emoji, icônes Lucide, mobile-first et accessible.
- [ ] PWA installable légère ; manifest, icônes, HTTPS ; aucun cache hors-ligne de données privées.
- [ ] Tester faible débit à Lomé, clavier, lecteurs d'écran, safe-area et petits écrans.
- [ ] README complet : installation, variables, schéma, seed, sécurité et limites connues.
- [ ] Procédure de déploiement IFT-TRAME vérifiée sur sa cible réelle ; migrations, secrets et sauvegardes.
- [ ] Guide administrateur IFT : communautés, programmation, conventions, bilans et validations IA.
- [ ] Démo 3–5 min : contexte, trois rôles, conflit salle, alerte convention, bilan, Brief Intelligent.
- [ ] Répétition avant le 15 décembre 2026 ; accès jury vérifié sans exposer de données réelles.
