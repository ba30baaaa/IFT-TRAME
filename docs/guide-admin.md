# Guide rapide — Admin Institut

Ce guide décrit les commandes présentes dans le dépôt, pas une recette du site en ligne. Utiliser des données fictives jusqu’à validation de l’exploitation et de la protection des données par l’Institut. La création et la récupération initiales des comptes restent à organiser avec l’exploitant : l’application ne propose pas d’inscription publique ni de parcours complet de provisionnement.

## 1. Se connecter

1. Ouvrir `/ift-trame` depuis « Accès équipe » sur la vitrine.
2. Choisir « Direction & Admin », saisir l’email et le mot de passe transmis par un canal privé, puis se connecter.
3. Vérifier l’accès à `/dashboard` et aux rubriques Conventions, Agents IA (RAG), Utilisateurs & rôles et Journal d’audit. Le choix du profil ne donne aucun droit : le serveur relit le rôle enregistré.
4. Se déconnecter après usage. Un responsable utilise « Référent Communauté » ; un visiteur consulte `/` sans compte et n’accède pas au dashboard.

Les connexions de démonstration 1-clic sont désactivées en production, y compris sur Vercel Preview. Ne jamais publier de mot de passe dans le dépôt ou la vidéo.

## 2. Communautés et référents

1. Dans « Communautés », créer une fiche ou ouvrir ses détails pour la modifier.
2. Renseigner identité, thématique et présentation ; saisir le nom et l’email privé du référent. Le téléphone est facultatif.
3. Séparer l’email public facultatif des contacts privés. Ne pas recopier de coordonnées personnelles dans la description publique. Contrôler le partenariat et la visibilité avant publication.
4. Dans « Utilisateurs & rôles », ouvrir un compte existant pour modifier son rôle et son rattachement. Un responsable doit être rattaché à une communauté ; plusieurs responsables peuvent partager la même communauté. Un changement de droits révoque les sessions actives. Ce menu ne crée pas les identifiants initiaux.
5. Préférer l’archivage pour préserver l’historique ; il retire la communauté de la vitrine. La suppression est définitive, auditée et peut être refusée si des éléments sont liés.

## 3. Événements et historique

Dans « Événements », créer ou modifier le titre, la communauté, la catégorie, les dates (heure de Lomé), le lieu précis et la participation attendue. Utiliser un nom de salle canonique et un lieu distinct pour chaque activité hors-les-murs. Les chevauchements sont contrôlés côté serveur ; deux créneaux contigus sont autorisés, les annulations ne réservent pas la salle.

Suivre les statuts Planifié, Confirmé, Terminé et Annulé. La vitrine ne présente que les événements confirmés, publiés et à venir d’une communauté publique active. Conserver les événements passés dans l’administration ; utiliser les filtres et la recherche plutôt que les supprimer. Pièces autorisées : PDF, JPG, PNG ou WebP selon l’usage, 4 Mo maximum par fichier ; aucune liste nominative de participants.

## 4. Bilans, validation et mémoire RAG

1. Passer l’événement à « Terminé » avant de soumettre son compte rendu.
2. Dans « Comptes rendus », saisir total des participations, répartitions par âge et genre, thèmes, acquis, difficultés et recommandations. Les sous-totaux ne doivent pas dépasser le total ; ne pas ajouter de données nominatives ou sensibles.
3. Ouvrir les détails, relire puis cliquer « Valider le bilan IFT ». La validation, le document RAG correspondant et l’audit sont synchronisés atomiquement côté serveur. Les indicateurs ne comptent que les bilans validés.
4. Une nouvelle soumission retire la validation IFT et RAG : relire puis valider de nouveau.
5. Dans « Agents IA (RAG) », le catalogue documentaire permet de relire/modifier le texte puis « Valider pour le RAG ». Un fichier joint reste archivé : aucun PDF n’est extrait automatiquement. Une modification invalide la validation ; les sources liées doivent exister et être autorisées.

## 5. Conventions et échéances

Dans « Conventions », renseigner partenaire, référence, engagements réciproques, périmètre matériel/financier, dates de signature et validité, statut et délai d’alerte en jours. Joindre le document signé privé si nécessaire. Les détails affichent les dates et le délai ; les alertes sont calculées à la consultation et signalées dans le dashboard. Aucun envoi automatique d’email de rappel n’est fourni.

Le renouvellement se suit par modification de la fiche, des dates et du statut ; ne pas supposer un versionnage automatique des pièces signées. L’accès aux conventions, fichiers et recherches IA associés est réservé à l’Admin Institut. Les liens signés expirent après cinq minutes ; rouvrir les détails si un lien est expiré.

## 6. Exporter l’impact

Depuis « Vue d’ensemble », utiliser l’action d’export pour télécharger `ift-impact-jeunesse.csv`. Le fichier contient les indicateurs agrégés des bilans validés, pas les documents ni les fiches détaillées. Le périmètre est global pour l’admin, limité à sa communauté pour le responsable. Les nombres sont des **participations cumulées**, non des personnes uniques ; les jeunes correspondent aux moins de 26 ans et le statut étudiant n’est pas mesuré. L’export est journalisé.

## 7. Utiliser les quatre assistants IA

Dans « Agents IA (RAG) », choisir l’agent, poser la question et, si utile, joindre des enregistrements autorisés :

| Agent | Exemple de demande |
| --- | --- |
| Communautés/CRM | Quelles communautés sont actives et quels partenariats suivre ? |
| Événements/Logistique | Prépare un brief des prochains événements et des points logistiques à confirmer. |
| Conventions | Quelles conventions arrivent à échéance et quels engagements relire ? |
| Mémoire/Bilans | Résume l’impact jeunesse à partir des bilans validés. |

Ouvrir les sources citées, vérifier les chiffres et les informations manquantes, puis faire confirmer toute décision par un humain. L’IA n’enregistre aucune modification métier ; le brouillon événement éventuel n’est pas sauvegardé. En cas d’indisponibilité du fournisseur, poursuivre dans les registres et l’export. Le RAG actuel est textuel PostgreSQL, sans génération automatique d’embeddings. Ne transmettre aucune donnée interne au fournisseur avant validation de ses conditions d’hébergement et de rétention.

## 8. Traçabilité et demandes de droits

Le « Journal d’audit » affiche les 300 dernières entrées en lecture seule dans l’interface ; cela ne prouve pas l’inaltérabilité du journal en base. Transmettre les demandes d’accès, rectification, suppression ou retrait à l’Institut selon sa procédure à formaliser. Ne pas assimiler « Gérer mes cookies » à un retrait de consentement métier, ni une suppression de fiche à la suppression de ses fichiers : les fichiers peuvent être conservés.
