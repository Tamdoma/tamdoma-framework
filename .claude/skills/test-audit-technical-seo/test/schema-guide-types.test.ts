import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const GUIDE = join(import.meta.dir, "..", "libraries", "schema-structured-data-guide.md");

// Criterion 2 boundary: the parsed category -> subtypes map of the
// "Canonical LocalBusiness Subtypes Reference" table.
const subtypeTable = (guide: string): Record<string, string[]> => {
  const section = guide.split("## Canonical LocalBusiness Subtypes Reference")[1] ?? "";
  const rows = section.split(/\r?\n/).filter((line) => line.startsWith("| "));
  const table: Record<string, string[]> = {};
  for (const row of rows) {
    const [category, subtypes] = row
      .split("|")
      .slice(1, 3)
      .map((cell) => cell.trim());
    if (category === "Category" || category.startsWith("-")) continue;
    table[category] = subtypes.split(",").map((item) => item.trim());
  }
  return table;
};

describe("schema-structured-data-guide canonical subtypes", () => {
  const guide = readFileSync(GUIDE, "utf8");

  test("the guide names no MedicalSpa type anywhere", () => {
    expect(guide).not.toContain("MedicalSpa");
  });

  test("the subtype table keeps every row except MedicalSpa", () => {
    expect(subtypeTable(guide)).toEqual({
      HomeAndConstructionBusiness: ["Electrician", "Plumber", "HVACBusiness", "RoofingContractor", "GeneralContractor", "Locksmith", "MovingCompany"],
      HealthAndBeautyBusiness: ["BeautySalon", "DaySpa", "HairSalon", "NailSalon"],
      AutomotiveBusiness: ["AutoRepair", "AutoBodyShop", "AutoDealer"],
      ProfessionalService: ["Attorney", "Accountant", "Notary"],
      MedicalBusiness: ["Dentist", "Physician", "Optician"],
      FoodEstablishment: ["Restaurant", "Bakery", "BarOrPub", "CafeOrCoffeeShop"],
      Store: ["HardwareStore", "HomeGoodsStore", "PetStore"],
    });
  });
});
