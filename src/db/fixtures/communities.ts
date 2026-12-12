import type { NewCommunity, NewUser } from "../schema";

// Jeu fictif de démonstration, sans coordonnées personnelles réelles.
export const demoIds = {
  admin: "demo-ift-admin", referent: "demo-ift-referent", visitor: "demo-ift-visiteur",
  communities: ["demo-lome-python", "demo-togo-web", "demo-cybersec", "demo-cloud", "demo-design"],
} as const;

export const communityFixtures: NewCommunity[] = [
  {
    id: demoIds.communities[0], name: "Lomé Python & Data", slug: "lome-python-data",
    description: "Communauté de pratique autour de Python, des données ouvertes et de l'IA à Lomé.",
    domain: "IA & Data", referentName: "Référente Data (fictive)", referentEmail: "data@example.org",
    publicContactEmail: "contact-data@example.org", partnershipStatus: "active",
    membersCountEstimate: 120, isPublic: true,
  },
  {
    id: demoIds.communities[1], name: "Togo Web & Mobile Builders", slug: "togo-web-mobile-builders",
    description: "Ateliers collectifs de développement web et mobile pour les jeunes de Lomé.",
    domain: "Web & Mobile", referentName: "Référent Web (fictif)", referentEmail: "web@example.org",
    publicContactEmail: "contact-web@example.org", partnershipStatus: "active",
    membersCountEstimate: 95, isPublic: true,
  },
  {
    id: demoIds.communities[2], name: "CyberSec Lomé", slug: "cybersec-lome",
    description: "Sensibilisation à l'hygiène numérique et initiation à la cybersécurité défensive.",
    domain: "Cybersécurité", referentName: "Référente Cyber (fictive)", referentEmail: "cyber@example.org",
    publicContactEmail: "contact-cyber@example.org", partnershipStatus: "en_cours",
    membersCountEstimate: 60, isPublic: true,
  },
  {
    id: demoIds.communities[3], name: "Cloud & DevOps Togo", slug: "cloud-devops-togo",
    description: "Partage d'expériences sur le déploiement et les infrastructures sobres en ressources.",
    domain: "Cloud & DevOps", referentName: "Référent Cloud (fictif)", referentEmail: "cloud@example.org",
    partnershipStatus: "suspendue", membersCountEstimate: 45, isPublic: false,
  },
  {
    id: demoIds.communities[4], name: "Design & Produit Lomé", slug: "design-produit-lome",
    description: "Collectif de design accessible et de conception de produits adaptés aux usages locaux.",
    domain: "Design & Produit", referentName: "Référente Design (fictive)", referentEmail: "design@example.org",
    partnershipStatus: "archivee", membersCountEstimate: 35, isPublic: false,
  },
];

export const userFixtures: NewUser[] = [
  { id: demoIds.admin, name: "Admin Institut", email: "admin@ift-togo.org", role: "admin_institut" },
  {
    id: demoIds.referent, name: "Responsable communauté", email: "referent@lometech.tg",
    role: "responsable_communaute", communityId: demoIds.communities[0],
  },
  { id: demoIds.visitor, name: "Visiteur public", email: "visiteur@ift-togo.org", role: "visiteur_public" },
];
