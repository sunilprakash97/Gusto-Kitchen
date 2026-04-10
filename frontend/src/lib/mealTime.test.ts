import { describe, expect, it } from "vitest";
import {
  getCurrentMealPeriod,
  mealPeriodLabel,
  menuCategorySectionId,
  menuItemAnchorId,
} from "@/lib/mealTime";

describe("mealTime", () => {
  it("maps hours to expected meal periods", () => {
    expect(getCurrentMealPeriod(new Date("2026-04-07T06:00:00"))).toBe("BREAKFAST");
    expect(getCurrentMealPeriod(new Date("2026-04-07T09:59:59"))).toBe("BREAKFAST");
    expect(getCurrentMealPeriod(new Date("2026-04-07T10:00:00"))).toBe("BRUNCH_LUNCH");
    expect(getCurrentMealPeriod(new Date("2026-04-07T16:59:59"))).toBe("BRUNCH_LUNCH");
    expect(getCurrentMealPeriod(new Date("2026-04-07T17:00:00"))).toBe("EVENING");
    expect(getCurrentMealPeriod(new Date("2026-04-07T19:59:59"))).toBe("EVENING");
    expect(getCurrentMealPeriod(new Date("2026-04-07T20:00:00"))).toBe("DINNER");
    expect(getCurrentMealPeriod(new Date("2026-04-07T05:59:59"))).toBe("DINNER");
  });

  it("returns human labels for meal periods", () => {
    expect(mealPeriodLabel("BREAKFAST")).toBe("Breakfast");
    expect(mealPeriodLabel("BRUNCH_LUNCH")).toBe("Brunch & lunch");
    expect(mealPeriodLabel("EVENING")).toBe("Evening");
    expect(mealPeriodLabel("DINNER")).toBe("Dinner");
  });

  it("builds anchor and section ids", () => {
    expect(menuItemAnchorId(42)).toBe("menu-item-42");
    expect(menuCategorySectionId("Chef Specials & Sides")).toBe("menu-chef-specials-sides");
    expect(menuCategorySectionId("  !! Brunch ##  ")).toBe("menu-brunch");
  });
});
