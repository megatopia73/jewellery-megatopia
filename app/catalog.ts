export const metals = [
  "18K Yellow Gold",
  "18K Rose Gold",
  "White Gold",
  "Platinum",
  "Black Rhodium",
];
export const gems = ["Diamond", "Emerald", "Ruby", "Sapphire", "Black Diamond"];
export const studios = [
  "Midnight Studio",
  "Warm Gallery",
  "Crimson Chamber",
  "Natural Daylight",
];
export const metalColors = [
  "#edbd70",
  "#e7a485",
  "#dbd8cf",
  "#ccd4e0",
  "#3d3b40",
];
export const gemColors = [
  "#fbfaff",
  "#007858",
  "#b5082b",
  "#1b45aa",
  "#27262b",
];
export const products = [
  {
    name: "The Fracture Ring",
    kind: "Rings",
    price: 4850,
    m: 0,
    g: 0,
    dim: "7 mm centre stone · 5 mm band",
    copy: "Two sweeping arms hold a single brilliant in open air. A thread of pavé traces the curve of the polished band.",
  },
  {
    name: "Orbit No. 07",
    kind: "Rings",
    price: 3270,
    m: 3,
    g: 3,
    dim: "6 mm centre stone · 3 mm rails",
    copy: "Two intersecting orbits meet at a single point of light. The space between them changes with every turn of the hand.",
  },
  {
    name: "The Suspended Tear",
    kind: "Earrings",
    price: 3690,
    m: 0,
    g: 0,
    dim: "28 mm drop · 6 mm width · pair",
    copy: "A pair of sculpted gold hoops suspends two pear-shaped drops. Each draws a fine line of light along the jaw.",
  },
  {
    name: "Eclipse Bracelet",
    kind: "Bracelets",
    price: 5890,
    m: 1,
    g: 0,
    dim: "5 mm band · 9 mm centre stone",
    copy: "A broad oval cuff casts a slender shadow. A solitary stone marks the point where its ends almost meet.",
  },
  {
    name: "Crimson Paradox",
    kind: "Rings",
    price: 4620,
    m: 0,
    g: 2,
    dim: "8 mm centre stone · 4 mm band",
    copy: "A faceted oval sits between two rising gold shoulders. The open seat admits light from every side.",
  },
  {
    name: "The Infinite Thread",
    kind: "Necklaces",
    price: 5200,
    m: 0,
    g: 0,
    dim: "1.8 mm links · 14 mm pendant",
    copy: "A loop folds in on itself, leaving a small stone suspended at the crossing. Each link turns freely against the next.",
  },
  {
    name: "Gravity Pendant",
    kind: "Necklaces",
    price: 2980,
    m: 3,
    g: 1,
    dim: "1.5 mm chain · 11 mm drop",
    copy: "A single drop pulls a fine chain into a long, clean line. A polished rim frames its facets.",
  },
  {
    name: "The Unfinished Circle",
    kind: "Earrings",
    price: 2740,
    m: 1,
    g: 0,
    dim: "21 mm diameter · 3 mm width · pair",
    copy: "Two mirrored arcs taper to brilliant tips. Their open ends leave the last part of the circle to the eye.",
  },
];
export const sizes: Record<string, string[]> = {
  Rings: ["4", "5", "6", "7", "8", "9", "10", "11"],
  Earrings: ["Pair"],
  Bracelets: ["15 cm", "17 cm", "19 cm"],
  Necklaces: ["40 cm", "45 cm", "50 cm"],
};
export type Config = {
  id: number;
  m: number;
  g: number;
  size: string;
  engraving: string;
};
export const choices = (id: number) => sizes[products[id].kind];
export const defaults = (id: number): Config => ({
  id,
  m: products[id].m,
  g: products[id].g,
  size: choices(id)[
    id === 0 || products[id].kind === "Rings"
      ? 3
      : choices(id).length > 1
        ? 1
        : 0
  ],
  engraving: "",
});
export const price = (c: Config) => {
  const p = products[c.id],
    mm = [0, 100, 200, 550, 280],
    gg = [800, 380, 600, 400, 0];
  return (
    p.price + mm[c.m] - mm[p.m] + gg[c.g] - gg[p.g] + (c.engraving ? 60 : 0)
  );
};
export const money = (v: number) => "$" + v.toLocaleString("en-US");
export const num = (i: number) => String(i + 1).padStart(2, "0");
export const info = [
  [
    "Band",
    "18K gold",
    "The band broadens at the shoulders to balance the weight of the stone.",
  ],
  [
    "Inner rail",
    "Mirror polish",
    "A rounded inside edge keeps the band smooth against the hand.",
  ],
  [
    "Setting",
    "Open gallery",
    "Light reaches the pavilion through a hollow seat below the stone.",
  ],
  [
    "Claws",
    "Four points",
    "Tapered tips grip the girdle without covering the crown.",
  ],
  [
    "Centre stone",
    "Brilliant cut",
    "A flat table and a deep pavilion send light back up through the crown.",
  ],
  [
    "Pavé",
    "Graduated brilliants",
    "Small stones follow the changing radius of the shoulder.",
  ],
  [
    "Beading",
    "Polished gold",
    "Pairs of tiny beads separate and secure the pavé.",
  ],
];
