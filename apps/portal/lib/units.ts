export type SellUnit = "bag" | "batta";

const has = (crop: any, word: string) => String(crop || "").toLowerCase().includes(word);

// "big bag", "small bag", "bag" or "batta"
export function unitLabel(crop: any, unit: string, size: number): string {
  if (unit === "batta") return "batta";
  if (has(crop, "rice")) {
    if (size >= 50) return "big bag";
    if (size <= 25) return "small bag";
  }
  return "bag";
}

export const plural = (label: string, count: number) => (count === 1 ? label : `${label}s`);

// What is measured inside one unit
export const baseUnit = (unit: string) => (unit === "batta" ? "L" : "kg");
export const sizeText = (unit: string, size: number) => `${Number(size) || 0} ${baseUnit(unit)}`;

// What is measured inside one unit, taken from the unit's name ("batta" holds litres, bags hold kg)
export const baseOfLabel = (label: any) => (/batta/i.test(String(label || "")) ? "L" : "kg");

// The wholesale unit each crop is priced in: one bag or one batta (never per kg or per litre)
export function boardUnit(crop: any, size?: number) {
  const p = presetsFor(crop)[0];
  const sz = Number(size) > 0 ? Number(size) : p.size;
  return { label: unitLabel(crop, p.unit, sz), size: sz, unit: p.unit, base: baseUnit(p.unit) };
}

// Quick-pick sizes for the admin form
export function presetsFor(crop: any): { label: string; unit: SellUnit; size: number }[] {
  if (has(crop, "rice")) {
    return [
      { label: "Big bag · 50 kg", unit: "bag", size: 50 },
      { label: "Small bag · 25 kg", unit: "bag", size: 25 },
    ];
  }
  if (has(crop, "palm")) return [{ label: "Batta · 20 L", unit: "batta", size: 20 }];
  if (has(crop, "cocoa")) return [{ label: "Cocoa bag · 64 kg", unit: "bag", size: 64 }];
  if (has(crop, "coffee")) return [{ label: "Coffee bag · 60 kg", unit: "bag", size: 60 }];
  return [
    { label: "Bag · 50 kg", unit: "bag", size: 50 },
    { label: "Bag · 25 kg", unit: "bag", size: 25 },
  ];
}

export function defaultPreset(crop: any) {
  return presetsFor(crop)[0];
}

export function gradesFor(crop: any): string[] {
  if (has(crop, "cocoa")) return ["Grade 1", "Grade 2", "Sub-standard"];
  return ["A", "B", "C"];
}

export function gradeNote(crop: any): string {
  if (has(crop, "cocoa")) return "Cocoa is graded Grade 1, Grade 2 or Sub-standard from fermentation and defects. Dry cocoa should be at most 8% moisture.";
  return "Graded by AgriVault when the produce arrived. A is the best.";
}

export const gradeLabel = (g: any) => {
  const s = String(g || "").trim();
  if (!s) return "";
  return /^[A-C]$/i.test(s) ? `Grade ${s.toUpperCase()}` : s;
};

// Open a WhatsApp chat with the text already typed (free, staff tap send)
export function waLink(phone: any, text: string): string {
  let d = String(phone || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("232")) {
    // already international
  } else if (d.startsWith("0")) d = "232" + d.slice(1);
  else d = "232" + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}
