import "server-only";
import { extractedEventSchema } from "@/lib/validations/ai";
import { checkVenueConflict, upcomingEvents } from "../facts";
import { factCitation, type Agent } from "./types";

export const eventsAgent: Agent = async () => {
  const events = await upcomingEvents();
  return {
    instructions: "Assistant actif : Événements. Périmètre : prochains événements, annonces, dates et salles. Pour une simple question sur le programme, réponds avec les événements fournis, sans créer de brouillon. Pour une annonce brute, extrais dans extractedPayload exactement {title, description, eventType, venue, startDate, endDate}. eventType : atelier, meetup, formation, conference ou hackathon. Fuseau Africa/Lome (UTC+00:00) ; dates ISO terminées par Z. N’invente ni année, ni heure, ni salle, ni type manquant : omets le payload et liste les informations manquantes. Pour une demande de conflit sans salle et créneau précis, demande ces précisions en une phrase ; aucune liste globale de conflits n’est fournie. Le serveur vérifiera les conflits après extraction ; ne conclus jamais toi-même sur leur absence.",
    facts: { upcomingEvents: events, timeZone: "Africa/Lome" },
    sources: events.map((row) => factCitation(row.id, row.title, "evenement", "/dashboard?section=events")),
    missingInfo: [],
    finalize: async (response) => {
      const parsed = extractedEventSchema.safeParse(response.extractedPayload);
      if (!parsed.success) return { ...response, extractedPayload: undefined,
        missingInfo: [...response.missingInfo, "Créneau ou annonce incomplet : vérification des conflits impossible."],
        answer: `${response.answer}\n\nAucun créneau exploitable : conflit non vérifié.` };
      const event = parsed.data;
      const conflict = await checkVenueConflict({ venue: event.venue,
        startDate: new Date(event.startDate), endDate: new Date(event.endDate) });
      const notice = conflict.hasConflict
        ? `Chevauchement de salle détecté : ${event.venue}, du ${conflict.occupiedPeriod?.startDate.toISOString()} au ${conflict.occupiedPeriod?.endDate.toISOString()}.`
        : "Aucun chevauchement détecté pour cette salle et ce créneau à cet instant. À revérifier avant enregistrement.";
      return { ...response, extractedPayload: { ...event, timeZone: "Africa/Lome", venueConflict: conflict },
        answer: `${response.answer}\n\n${notice}`,
        missingInfo: [...response.missingInfo, "Le nom exact de la salle doit être confirmé pour vérifier sa disponibilité."] };
    },
  };
};
