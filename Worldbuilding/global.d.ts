export {};

declare global {
  // ===== Types de base =====
  type WBNodeType =
    | "initial"
    | "event"
    | "character"
    | "place"
    | "faction"
    | "item"
    | "creature"
    | "ressource"
    | string;

  type WBNodeLink = { targetId: string; relation: string };
  type WBNodePosition = { x: number; y: number };

  // Champs spécifiques par type (stockage)
  type WBFieldValue = string | number | boolean | null;
  type WBTypeData = Record<string, Record<string, WBFieldValue>>;

  type WBNode = {
    id: string;
    type: WBNodeType;
    name: string;

    // Modules communs
    description: string;
    image: string | null;

    // Tags / position / liens
    tags: string[];
    position: WBNodePosition;
    links: WBNodeLink[];

    // ✅ Module référence (PDF) (100 chars max)
    reference?: string | null;

    // ✅ Données spécifiques par type
    typeData?: WBTypeData;
  };

  type WBCatalog = {
    tags: Record<string, number>;
    relations: Record<string, number>;
  };

  type WBView = { x: number; y: number; z: number };

  type WBState = {
    nodes: WBNode[];
    view: WBView;
    selectedId: string | null;
    catalog: WBCatalog;
  };

  type WBProjectBg = { type: "grid" } | { type: "image"; dataUrl: string };

  type WBProjectMeta = {
    id: string;
    name: string;
    createdAt: number;
    updatedAt: number;
    nodeCount: number;
    bg: WBProjectBg;
  };

  type WBFiltersState = { q: string; type: string; tag: string };

  // ===== APIs =====
  interface WBUtilsAPI {
    clamp(v: number, a: number, b: number): number;
    escapeHtml(s?: string | null): string;
    normalizeSpaces(s?: string | null): string;
    normTags(str?: string | null): string[];
    download(filename: string, text: string): void;
    fileToBase64(file: File): Promise<string>;
    roundRect(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ): void;
    uid(): string;
  }

  interface WBStoreAPI {
    state: WBState;
    activeProjectId: string | null;

    save(): void;
    load(): void;
    setState(st: WBState): void;
    getState(): WBState;
    exportJSON: (filename: string) => void;
    resetAllStorage?: () => void;

    importJSON(text: string, TYPE_LABEL: Record<string, unknown>): void;

    cleanup(): void;
    rebuildCatalog(): void;
    bumpCatalog(map: Record<string, number>, key: string): void;
    ensureCatalog(): void;

    getTopKeys(map: Record<string, number>, limit?: number): string[];

    projects: {
      list(): WBProjectMeta[];
      getActiveId(): string | null;
      getActiveMeta(): WBProjectMeta | null;
      create(name: string): string;
      rename(id: string, name: string): void;
      remove(id: string): void;
      switchTo(id: string): void;
      setBackground(id: string, bg: WBProjectBg): void;
      getBackground(id: string): WBProjectBg;
    };
  }

  interface WBFiltersAPI {
    getActive(): WBFiltersState;
    nodeMatches(n: WBNode, f: WBFiltersState): boolean;
    visibleIds(f: WBFiltersState): Set<string>;
  }

  interface WBRendererAPI {
    canvas: HTMLCanvasElement | null;
    ctx: CanvasRenderingContext2D | null;
    DPR: number;

    init(): void;
    resize(): void;
    worldToScreen(wx: number, wy: number): { x: number; y: number };
    screenToWorld(sx: number, sy: number): { x: number; y: number };
    draw(): void;
  }

  interface WBSidebarAPI {
    toast(msg: string): void;
    focusNode(id: string): void;
    render(): void;
    init(): void;
  }

  interface WBModalAPI {
    open(nodeId: string): void;
    close(): void;
    init(): void;
  }

  interface WBInteractionAPI {
    init(): void;
  }

  // ===== Physique (global) =====
  type WBPhysicsOpts = {
    damping?: number;
    maxSpeed?: number;

    buoyancy?: number;
    softness?: number;

    contactDamp?: number;
    tangentSlip?: number;

    dragSpring?: number;
    dragDamp?: number;
    dragMaxForce?: number;
  };

  interface WBPhysicsAPI {
    setEnabled(v: boolean): void;
    isEnabled(): boolean;

    beginDrag(id: string): void;
    setDragTarget(x: number, y: number): void;
    endDrag(): void;

    kick(s?: number): void;
    tick(dt: number, opts?: WBPhysicsOpts): void;
  }

  // ===== Seed demo =====
  type WBSeedFn = (uid: () => string) => WBNode[];

  // ===== Registry global WB =====
  interface WBRegistry {
    Utils?: WBUtilsAPI;
    Store?: WBStoreAPI;
    Filters?: WBFiltersAPI;
    Renderer?: WBRendererAPI;
    Sidebar?: WBSidebarAPI;
    Modal?: WBModalAPI;
    Interaction?: WBInteractionAPI;
    [k: string]: any;
  }

  // ===== Window augment =====
  interface Window {
    WB: WBRegistry;
    state?: WBState;
    nodeRect?: (n: WBNode) => { x: number; y: number; w: number; h: number };
    WBPhysics?: WBPhysicsAPI;
    WB_SEED?: WBSeedFn;

    WBMapWindow?: {
      open(args: { projectId: string; projectName: string; mapUrl: string }): void;
    };
  }
}
