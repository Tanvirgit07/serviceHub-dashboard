/** Category → photo, used for category cards and business covers. */
const u = (id: string, w = 1200) => `https://images.unsplash.com/${id}?q=80&w=${w}&auto=format&fit=crop`;

export const DEFAULT_CATEGORY_IMAGE = u("photo-1581578731548-c64695cc6952");
const IDS: Record<string, string> = {
  Appliances: "photo-1621905251189-08b45d6a269e",
  Cleaning: "photo-1581578731548-c64695cc6952",
  Plumbing: "photo-1585704032915-c3400ca199e7",
  Electrical: "photo-1621905252507-b35492cc74b4",
  Painting: "photo-1562259949-e8e7689d7828",
  Beauty: "photo-1560066984-138dadb4c035",
  Gardening: "photo-1416879595882-3373a0480b5b",
  Moving: "photo-1600518464441-9154a4dea21b",
  "Pest Control": "photo-1584622650111-993a426fbf0a",
};

export const categoryImage = (name: string, w = 1200) => (IDS[name] ? u(IDS[name], w) : DEFAULT_CATEGORY_IMAGE);
