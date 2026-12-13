export const aiErrorMessages = {
  AI_NETWORK: "La connexion au service d'analyse est momentanément interrompue. Réessayez dans quelques instants.",
  AI_TIMEOUT: "L'analyse prend plus de temps que prévu. Essayez avec une question plus courte.",
  AI_ACCESS_DENIED: "L'accès au moteur d'analyse a été refusé par le fournisseur. Vérifiez l'autorisation du service.",
  AI_MODEL_NOT_FOUND: "Le modèle d'analyse configuré est introuvable chez le fournisseur.",
  AI_RATE_LIMIT: "Le service d'analyse est temporairement sollicité au-delà de sa limite. Patientez quelques secondes.",
  AI_PROVIDER_ERROR: "Le fournisseur d'analyse rencontre un incident technique temporaire.",
  AI_RESPONSE_SIZE: "La réponse reçue du service d'analyse est vide ou trop volumineuse pour être traitée.",
  AI_BAD_ENVELOPE: "Le format de réponse du fournisseur externe n'est pas reconnu par l'assistant.",
  AI_BAD_JSON: "L'assistant n'a pas pu structurer sa réponse correctement. Reformulez votre demande.",
  AI_SCHEMA_MISMATCH: "La synthèse générée ne respecte pas les règles de validation de l'Institut.",
} as const;

export type AiErrorCode = keyof typeof aiErrorMessages;

/** Ne jamais afficher un message fournisseur non contrôlé pour une erreur du moteur. */
export function agentErrorMessage(error: { code: string; message: string }): string {
  if (Object.hasOwn(aiErrorMessages, error.code)) return aiErrorMessages[error.code as AiErrorCode];
  return error.message;
}
