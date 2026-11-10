// Sierra Leone: 5 regions, 16 districts
export const REGIONS: Record<string, string[]> = {
  "Northern Region": ["Bombali", "Falaba", "Koinadugu", "Tonkolili"],
  "North West Region": ["Kambia", "Karene", "Port Loko"],
  "Southern Region": ["Bo", "Bonthe", "Moyamba", "Pujehun"],
  "Eastern Region": ["Kailahun", "Kenema", "Kono"],
  "Western Area": ["Western Area Rural", "Western Area Urban"],
};

// All 16 in one flat list, for simple dropdowns
export const ALL_DISTRICTS: string[] = Object.values(REGIONS).flat();
