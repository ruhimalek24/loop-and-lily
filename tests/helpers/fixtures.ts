/** A valid product payload for the API / service (override any field per test). */
export function validProductInput(overrides: Record<string, unknown> = {}) {
  return {
    name: "Test Sunflower Pot",
    category: "flowers",
    price: 1299,
    compareAtPrice: null,
    shortDescription: "A cheerful crochet sunflower in a little pot.",
    description: "Worked in soft cotton with a sturdy wire stem, this sunflower brightens any desk or shelf.",
    details: ["Cotton yarn", "22 cm tall"],
    availability: "in-stock",
    badges: ["new"],
    featured: false,
    makingHours: 6,
    stock: 5,
    image: { kind: "illustration", motif: "sunflower", palette: { yarn: "#E9C46A", accent: "#7F9178", backdrop: "#F7EDD5" } },
    ...overrides,
  };
}
