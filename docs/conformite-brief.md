# Superposition du brief officiel — audit du dépôt

Audit statique du 13 décembre 2026. « Présent » désigne une preuve dans le dépôt, pas un test Vercel ni une certification réglementaire. Les critères jury sont conservés : pertinence 20, solution/ergonomie 20, IA 20, technique 20 et présentation/pitch 20. Aucun score n’est attribué par cet audit.

Vérifications locales réussies : `npx tsc --noEmit`, `npx eslint`, 41 tests unitaires (commande du README), `npm run build`. Le build a utilisé une configuration synthétique avec lecture des fichiers `.env*` bloquée par un garde-fou externe au dépôt ; aucun seed, migration ou test connecté aux services réels n’a été exécuté. Ces contrôles ne valent pas recette des autorisations sur une base déployée.

| Exigence du brief | Statut dans le code/dépôt | Preuve ou action post-Vercel |
| --- | --- | --- |
| Centraliser communautés et référents de Lomé | Présent, contacts privés/publics séparés | `src/db/schema/communities.ts`, `src/components/dashboard/registry-detail.tsx` ; tester rattachements et visibilité. |
| Historiser événements, dates, participants et bilans | Présent pour les participations agrégées, sans fichier nominatif | `src/db/schema/events.ts`, `src/db/schema/reports.ts`, `src/server/actions/reports.ts` ; recette complète à effectuer. |
| Suivre conventions signées et échéances | Présent, alertes calculées à la consultation, pas de rappel email automatique | `src/server/queries/conventions.ts`, `src/lib/convention-status.ts`, `src/components/dashboard/registry-detail.tsx`. |
| Mesurer l’impact jeunesse | KPI et CSV des bilans validés ; participations non dédoublonnées | `src/server/queries/reports.ts`, `src/server/actions/impact-export.ts` ; moins de 26 ans, statut étudiant non mesuré. |
| Next.js / React / TypeScript / Neon / Better Auth / Vercel | Stack présente ; déploiement non attesté | `package.json`, `src/db/index.ts`, `src/lib/auth.ts` ; URL et recette Vercel à fournir. |
| Rôles stricts et étanchéité des conventions | Contrôles serveur présents ; recette HTTP non attestée | `src/lib/auth-server.ts`, `src/server/queries/dashboard.ts`, `src/server/storage/upload-access.ts`, `src/server/ai/orchestrator.ts` ; tester URL/action/RAG/fichier par rôle. |
| Journalisation `audit_logs` | Mutations métier atomiques, consultations sensibles, IA et export journalisés ; couverture globale partielle | `src/server/audit.ts`, `src/server/actions/impact-export.ts` ; authentifications ordinaires/refus, droits SQL et rétention à contrôler. |
| Minimisation des données | Projections publiques explicites, bilans agrégés, téléphone/publicContactEmail facultatifs | `src/server/queries/communities.ts`, `src/server/queries/events.ts`, `src/app/page.tsx` ; relire textes/fichiers manuellement et justifier chaque champ personnel. |
| RGPD / loi togolaise n° 2019-014 | Mention et limites présentes ; conformité non attestée | Notice `src/components/public/public-footer.tsx`, README ; faire valider bases légales, finalités, conservation, sous-traitants, transferts et droits par l’Institut. |
| Consentement explicite, daté et retirable | Incomplet : champs protégés en base, aucun parcours métier dédié | `src/db/schema/auth.ts`, `src/lib/auth.ts` ; définir finalités, preuve versionnée, recueil et retrait lorsque requis. Le bandeau cookies ne remplit pas cette exigence. |
| Français, sobriété, mobile-first et connexions modestes | Dispositions présentes ; performances/accessibilité réelles non attestées | `src/app/layout.tsx`, `src/app/globals.css`, composants publics ; mesures réseau et tests téléphone/clavier/lecteur d’écran à effectuer. |
| IA (20 pts) | Quatre agents serveur, sources autorisées, confirmation humaine ; RAG textuel | `src/server/ai/orchestrator.ts`, `src/server/ai/retrieval.ts`, `src/server/report-rag.ts` ; tester fournisseur réel. Embeddings automatiques, gratuité et quotas partagés non prouvés. |
| Dépôt GitHub documenté et procédure de déploiement | README et procédure présents | `README.md`, `docs/deploiement-vercel.md` ; appliquer la procédure sur la cible autorisée. |
| Guide rapide Admin Institut | Présent | `docs/guide-admin.md` ; faire relire et essayer par un administrateur de l’Institut. |
| Application Vercel avec comptes de test par rôle | Non attesté | Renseigner URL, commit, date et résultats ; provisionner/tester les accès hors Git. |
| Vidéo de démonstration 3–5 min | Non livrée dans le dépôt | Enregistrer le parcours et fournir un lien accessible au jury, sans secrets ni données réelles. |

## Protection des données : limites précises

La vitrine transmet une projection explicite des événements et un nombre de communautés actives, pas les fiches privées. Une requête publique de communautés existe, mais la page `/` n’affiche pas actuellement un annuaire complet de communautés/référents ; cet item de recette reste ouvert. La séparation des colonnes n’empêche pas un opérateur de copier une donnée privée dans une description publique : une revue éditoriale reste nécessaire.

Le compte conserve notamment nom/email et des métadonnées d’authentification ; les fiches conservent nom/email du référent. La nécessité de ces champs et la rétention doivent être justifiées. Les champs narratifs, pièces jointes, petits effectifs et transmissions IA nécessitent une revue particulière, notamment pour les mineurs. Pas de mécanisme d’anonymisation automatique ni de workflow complet de droits/effacement. Supprimer une fiche ne supprime pas automatiquement ses fichiers. Aucune déclaration de conformité ni consentement présumé n’est ajouté par cet audit.

## Connexions modestes : vérification statique

- Trois JPEG locaux de 110 491, 157 475 et 127 724 octets (395 690 octets sources au total). `next/image` et `sizes` adaptent les images du hero ; les trois sont chargées immédiatement, une est préchargée. Le transfert optimisé réel reste à mesurer sur Vercel.
- La vitrine lance en parallèle deux requêtes serveur (événements et comptage des communautés), avec attente gérée par `Suspense`. Sa requête des événements confirmés n’est pas plafonnée : le plafond de 100 ne s’applique qu’à l’autre mode de cette requête. Les filtres de l’agenda sont locaux, sans requête à chaque frappe. Le chargement du contenu public dépend néanmoins de ces requêtes ; mesurer et borner le volume avant montée en charge.
- Les bibliothèques SQL, auth serveur, stockage et LLM restent dans les modules serveur. Aucun import de Recharts n’a été trouvé dans `src/` : les graphiques actuels utilisent SVG. Une dépendance installée n’est pas une preuve de poids client ; pas de suppression de dépendance hors périmètre.
- Le dashboard importe directement ses panneaux et charge les événements, communautés, bilans et, pour l’admin, les textes RAG sans pagination. Ce n’est pas une garantie de légèreté à gros volume : prévoir pagination, chargements ciblés et mesure du JavaScript transféré avant montée en charge.
- Aucun `backdrop-blur` trouvé dans `src/`. Des adaptations mobile, safe-area et mouvement réduit sont présentes ; les vérifications sur réseau modeste réel, téléphone et technologies d’assistance restent ouvertes dans la checklist.
