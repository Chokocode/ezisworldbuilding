export {};
// data.ts (optionnel)

type NodeLink = {
  targetId: string;
  relation: string;
};

type NodePosition = {
  x: number;
  y: number;
};

type WBNode = {
  id: string;
  type: string;
  name: string;
  description: string;
  tags: string[];
  image: string | null;
  position: NodePosition;
  links: NodeLink[];
};

interface WBGlobal extends Window {
  WB_SEED?: (uid: () => string) => WBNode[];
}

const w = window as unknown as WBGlobal;

w.WB_SEED = function seedDemo(uid: () => string): WBNode[] {
  const a: WBNode = {
    id: uid(),
    type: "character",
    name: "Sir Aedran",
    description: "Paladin de l’Ordre Solaire.",
    tags: ["ordre solaire", "capitale"],
    image: null,
    position: { x: -120, y: -40 },
    links: [],
  };

  const b: WBNode = {
    id: uid(),
    type: "item",
    name: "Relique de l’Aube",
    description: "Une lame qui brûle d’une lumière froide.",
    tags: ["ordre solaire", "relique"],
    image: null,
    position: { x: 180, y: -10 },
    links: [],
  };

  const c: WBNode = {
    id: uid(),
    type: "place",
    name: "Temple de Verre",
    description: "Sanctuaire de la capitale.",
    tags: ["capitale", "temple"],
    image: null,
    position: { x: 40, y: 160 },
    links: [],
  };

  a.links.push({ targetId: b.id, relation: "possède" });
  a.links.push({ targetId: c.id, relation: "sert" });
  b.links.push({ targetId: c.id, relation: "gardé au" });

  return [a, b, c];
};
