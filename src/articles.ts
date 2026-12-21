import type { Key } from "./domain.ts";
const med = "https://medlineplus.gov/";
const ods = (n: string) =>
  "https://ods.od.nih.gov/factsheets/" + n + "-HealthProfessional/";
export const articles: Record<
  Key,
  {
    name: string;
    group: string;
    tag: string;
    body: string;
    tip: string;
    context: string;
    url: string;
  }
> = {
  protein: {
    name: "Protein",
    group: "Macronutrient",
    tag: "Growth & tissue repair",
    body: "Protein supplies amino acids. Your body uses them to build and repair tissues and make molecules such as enzymes. Some amino acids must come from food.",
    tip: "Compare a cup of cooked lentils with one egg. The portions differ in size, so check the grams too. A variety of plant proteins across the day can provide essential amino acids.",
    context:
      "Getting too little protein can compromise tissue maintenance. People with kidney disease may need individualized guidance about protein intake.",
    url: med + "ency/article/002467.htm",
  },
  carbs: {
    name: "Carbohydrates",
    group: "Macronutrient",
    tag: "Energy & digestion",
    body: "Sugars, starches and fiber are carbohydrates. Your body breaks down most sugars and starches into glucose. Fiber behaves differently and helps support digestion.",
    tip: "Try rice and lentils in the same meal. This guide shows total carbohydrate, including fiber. It cannot tell you how much added sugar a food contains.",
    context:
      "A total alone says little about food quality. Whole fruits and legumes supply other nutrients alongside carbohydrate. Diabetes management needs more context than a weekly sum.",
    url: med + "carbohydrates.html",
  },
  fat: {
    name: "Fat",
    group: "Macronutrient",
    tag: "Energy & vitamin absorption",
    body: "Fat supplies energy and essential fatty acids. It helps your body absorb vitamins A, D, E and K. Foods typically contain a mixture of different fats.",
    tip: "Compare a few walnut halves with a cup of milk. The amounts represent total fat across all types. Walnuts are one source of unsaturated fats.",
    context:
      "Fat type matters for heart health. Replacing saturated fats with unsaturated fats can help reduce LDL cholesterol. Total fat alone cannot show that balance.",
    url: med + "dietaryfats.html",
  },
  vitc: {
    name: "Vitamin C",
    group: "Vitamin",
    tag: "Collagen & iron absorption",
    body: "Vitamin C, also called ascorbic acid, helps your body make collagen, a structural protein in skin and other tissues. It also helps you absorb the nonheme iron in plant foods.",
    tip: "Try an orange alongside lentils. Heat and prolonged storage can reduce vitamin C. Steaming can help limit losses. Compare raw and boiled spinach by weight, since a cooked cup packs in more leaves.",
    context:
      "Prolonged severe deficiency can cause scurvy. Extra vitamin C can leave through urine, but large doses can still cause diarrhea and stomach cramps.",
    url: ods("VitaminC"),
  },
  iron: {
    name: "Iron",
    group: "Mineral",
    tag: "Oxygen transport",
    body: "Iron helps hemoglobin carry oxygen in your blood. Meat can supply heme iron. Lentils, leafy greens and fortified grains supply nonheme iron, which is absorbed differently.",
    tip: "Pair a plant source with vitamin C at the same meal. The planner counts iron in the food. Absorption depends on your iron stores and what else you eat.",
    context:
      "Iron deficiency can cause anemia, but anemia has other causes too. Excess supplemental iron can cause serious poisoning, particularly in children. Keep iron products out of their reach.",
    url: ods("Iron"),
  },
  magnesium: {
    name: "Magnesium",
    group: "Mineral",
    tag: "Muscles & nerve function",
    body: "Magnesium supports hundreds of enzyme reactions, including those involved in energy production and muscle and nerve function. Much of the body’s magnesium is stored in bone.",
    tip: "Leafy greens, nuts and legumes are useful sources. Compare a few walnut halves with boiled spinach using the amounts you would eat.",
    context:
      "The kidneys regulate magnesium loss in urine. High supplemental doses may cause diarrhea. Impaired kidney function increases the risk of magnesium toxicity. Food and supplements have different safety guidance.",
    url: ods("Magnesium"),
  },
};
export const symbol = (key: Key) =>
  articles[key].group === "Macronutrient" ? "g" : "mg";
