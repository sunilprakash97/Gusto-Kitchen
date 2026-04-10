
export type MealPeriod = "BREAKFAST" | "BRUNCH_LUNCH" | "EVENING" | "DINNER";

const LABELS: Record<MealPeriod, string> = {
  BREAKFAST: "Breakfast",
  BRUNCH_LUNCH: "Brunch & lunch",
  EVENING: "Evening",
  DINNER: "Dinner",
};

export function getCurrentMealPeriod(d: Date = new Date()): MealPeriod {
  const h = d.getHours();
  if (h >= 6 && h < 10) return "BREAKFAST";
  if (h >= 10 && h < 17) return "BRUNCH_LUNCH";
  if (h >= 17 && h < 20) return "EVENING";
  return "DINNER";
}

export function mealPeriodLabel(p: MealPeriod): string {
  return LABELS[p];
}

export function menuItemAnchorId(id: number): string {
  return `menu-item-${id}`;
}

export function menuCategorySectionId(category: string): string {
  return `menu-${category.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase()}`;
}
