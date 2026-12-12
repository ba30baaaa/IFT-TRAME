import type { DashboardData } from "@/server/queries/dashboard";

type Person = { id: string; name: string; role: string };
export function UserAvatar({ person, size = 40 }: { person: Person; size?: number }) {
  const hash = Array.from(`${person.role}:${person.id}`).reduce((value, char) => (Math.imul(value, 31) + char.charCodeAt(0)) >>> 0, 7);
  const admin = person.role === "admin_institut";
  const offset = hash % 9;
  // Le motif encode l'identité complète : il ne dépend pas seulement d'une couleur ou d'initiales.
  const signature = Array.from(person.id).flatMap((char) => Array.from({ length: 16 }, (_, bit) => (char.charCodeAt(0) >> bit) & 1));
  return <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={person.name} className="shrink-0 rounded-full border border-[#0E0E0E]/15">
    <rect width="64" height="64" fill={admin ? "#0E0E0E" : "#C6D8FF"} />
    <path d={admin ? "M0 64V44L32 30 64 44V64" : `M0 64V${45 + offset}Q32 27 64 ${45 - offset}V64`} fill={admin ? "#C6D8FF" : "#1E4D6B"} />
    <ellipse cx={32 + offset / 3} cy="28" rx="13" ry="17" fill="#F4F3EF" />
    <path d={`M18 26Q${23 + offset} 2 46 19L44 27 38 17 20 29Z`} fill="#0E0E0E" />
    <path d="M26 29h2m10 0h2M30 39q4 3 7-1" fill="none" stroke="#0E0E0E" strokeWidth="2" strokeLinecap="round" />
    {admin && <path d="M19 28h12v7H19zm15 0h12v7H34zm-3 2h3" fill="none" stroke="#1E4D6B" strokeWidth="2" />}
    {signature.map((bit, i) => bit ? <rect key={i} x={2 + i % 60} y={57 + Math.floor(i / 60) % 6} width=".65" height=".65" fill="#F4F3EF" /> : null)}
  </svg>;
}

export function communityPerson(data: DashboardData, communityId: string | null) {
  return data.people.find((person) => person.communityId === communityId && person.role === "responsable_communaute")
    ?? { id: `community-${communityId}`, name: data.communities.find((item) => item.id === communityId)?.referentName ?? "Référent non renseigné", role: "responsable_communaute" };
}
