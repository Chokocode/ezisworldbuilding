((): void => {
  const Utils = window.WB?.Utils;
  if (!Utils) throw new Error("WB.Utils manquant (charger utils.ts avant store.ts).");

  const LEGACY_KEY = "wb_canvas_v1";
  const INDEX_KEY = "wb_projects_index_v1";
  const ACTIVE_KEY = "wb_active_project_v1";
  const projectKey = (id: string): string => `wb_project_v1_${id}`;

  const Store: WBStoreAPI = {
    state: {
      nodes: [],
      view: { x: 0, y: 0, z: 1 },
      selectedId: null,
      catalog: { tags: {}, relations: {} },
    },
    activeProjectId: null,

    exportJSON: (filename: string) => {
      const safe = (Utils.normalizeSpaces(filename || "") || "worldbuilding").replace(/[^\w\-\.]+/g, "_");
      const name = safe.toLowerCase().endsWith(".json") ? safe : `${safe}.json`;

      // On exporte l'état courant du projet actif
      const payload = JSON.stringify(Store.state, null, 2);
      const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);

      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();

      URL.revokeObjectURL(url);
    },

    resetAllStorage: () => {
      // Supprime index + active + legacy
      localStorage.removeItem(LEGACY_KEY);
      localStorage.removeItem(INDEX_KEY);
      localStorage.removeItem(ACTIVE_KEY);

      // Supprime tous les projets wb_project_v1_*
      const toDelete: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("wb_project_v1_")) toDelete.push(k);
      }
      for (const k of toDelete) localStorage.removeItem(k);

      // Remet un état propre
      Store.activeProjectId = null;
    },
    
    save: () => {
      ensureCatalog();
      const id = Store.activeProjectId || getActiveId();
      if (!id) return;
      saveProjectData(id, Store.state);
      touchMeta(id, Store.state);
    },

    load: () => {
      ensureIndexAndActive();

      const id = Store.activeProjectId || getActiveId();
      let st = id ? loadProjectData(id) : null;

      if (!st) {
        let pname = "Projet";
        try {
          const idx = readIndex();
          const pm = idx.find((x) => x.id === id);
          if (pm?.name) pname = pm.name;
        } catch {}
        st = defaultState(pname);
        if (id) saveProjectData(id, st);
      }

      Store.state = st;
      ensureCatalog();
      cleanup();
      rebuildCatalog();

      window.state = Store.state; // physics.js
    },

    setState: (st) => {
      if (!st || !Array.isArray(st.nodes)) throw new Error("State invalide (nodes manquant).");
      Store.state = st;
      ensureCatalog();
      cleanup();
      rebuildCatalog();
      window.state = Store.state;
    },

    getState: () => Store.state,

    importJSON: (text, TYPE_LABEL) => {
      const parsedUnknown: unknown = JSON.parse(text);
      const parsed = parsedUnknown as Partial<WBState> & { nodes?: unknown[] };
      if (!parsed || !Array.isArray(parsed.nodes)) throw new Error("Format invalide (nodes manquant).");

      const nodes: WBNode[] = parsed.nodes.map((nAny) => {
        const n = (nAny ?? {}) as any;

        const id = String(n.id || Utils.uid());
        const typeCandidate = String(n.type ?? "");
        const type = Object.prototype.hasOwnProperty.call(TYPE_LABEL, typeCandidate)
          ? typeCandidate
          : "character";

        const name = Utils.normalizeSpaces(String(n.name || ""));
        const description = String(n.description || "");

        const tags = Array.isArray(n.tags)
          ? n.tags.map((x: any) => Utils.normalizeSpaces(String(x))).filter(Boolean)
          : [];

        // ✅ accepte data:image ET http(s) (tu utilises aussi des liens)
        const image =
          typeof n.image === "string" &&
          (n.image.startsWith("data:image") || /^https?:\/\//i.test(n.image))
            ? n.image
            : null;

        const reference = typeof n.reference === "string" ? n.reference.slice(0, 100) : "";

        const typeData =
          n.typeData && typeof n.typeData === "object" ? (n.typeData as any) : undefined;

        const position: WBNodePosition = {
          x: Number(n.position?.x ?? 0),
          y: Number(n.position?.y ?? 0),
        };

        const links: WBNodeLink[] = Array.isArray(n.links)
          ? n.links
              .map((l: any) => ({
                targetId: String(l.targetId || ""),
                relation: Utils.normalizeSpaces(String(l.relation || "")),
              }))
              .filter((l: WBNodeLink) => l.targetId && l.relation)
          : [];

        return { id, type, name, description, tags, image, reference, typeData, position, links };
      });

      const view: WBView =
        parsed.view && typeof parsed.view === "object"
          ? {
              x: Number((parsed.view as any).x ?? 0),
              y: Number((parsed.view as any).y ?? 0),
              z: Utils.clamp(Number((parsed.view as any).z ?? 1), 0.25, 2.8),
            }
          : { x: 0, y: 0, z: 1 };

      const selectedId =
        typeof parsed.selectedId === "string" ? parsed.selectedId : (nodes[0]?.id ?? null);

      Store.setState({
        nodes,
        view,
        selectedId,
        catalog: { tags: {}, relations: {} },
      });
      Store.save();
    },

    cleanup,
    rebuildCatalog,
    bumpCatalog,
    ensureCatalog,

    getTopKeys: (map, limit = 120) =>
      Object.entries(map || {})
        .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
        .slice(0, limit)
        .map(([k]) => k),

    projects: {
      list: () => readIndex().slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
      getActiveId: () => Store.activeProjectId || getActiveId(),
      getActiveMeta: () => {
        const id = Store.projects.getActiveId();
        if (!id) return null;
        return readIndex().find((p) => p.id === id) || null;
      },

      create: (name) => {
        const idx = readIndex();
        const meta = newProjectMeta(name);
        const st = defaultState(meta.name);
        meta.nodeCount = st.nodes.length;

        idx.push(meta);
        writeIndex(idx);
        saveProjectData(meta.id, st);
        setActiveId(meta.id);

        Store.load();
        Store.save();
        return meta.id;
      },

      rename: (id, name) => {
        const idx = readIndex();
        const p = idx.find((x) => x.id === id);
        if (!p) return;
        p.name = Utils.normalizeSpaces(name || "") || p.name;
        p.updatedAt = Date.now();
        writeIndex(idx);
      },

      remove: (id) => {
        const idx = readIndex();
        const next = idx.filter((p) => p.id !== id);
        if (next.length === idx.length) return;

        localStorage.removeItem(projectKey(id));
        writeIndex(next);

        const active = Store.projects.getActiveId();
        if (active === id) {
          const newActive = next[0]?.id || null;
          if (newActive) {
            setActiveId(newActive);
            Store.load();
          } else {
            localStorage.removeItem(ACTIVE_KEY);
            Store.activeProjectId = null;
            ensureIndexAndActive();
            Store.load();
          }
        }
      },

      switchTo: (id) => {
        const idx = readIndex();
        if (!idx.some((p) => p.id === id)) throw new Error("Projet introuvable.");
        Store.save();
        setActiveId(id);
        Store.load();
        Store.save();
      },

      setBackground: (id, bg) => {
        const idx = readIndex();
        const p = idx.find((x) => x.id === id);
        if (!p) return;

        if (!bg || (bg.type !== "grid" && bg.type !== "image")) return;

        if (bg.type === "image") {
          if (typeof bg.dataUrl !== "string" || !bg.dataUrl.startsWith("data:image")) return;
          p.bg = { type: "image", dataUrl: bg.dataUrl };
        } else {
          p.bg = { type: "grid" };
        }

        p.updatedAt = Date.now();
        writeIndex(idx);
      },

      getBackground: (id) => {
        const p = readIndex().find((x) => x.id === id);
        return p?.bg || { type: "grid" };
      },
    },
  };

  function safeParse<T>(raw: string | null, fallback: T): T {
    try {
      if (raw == null) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  function readIndex(): WBProjectMeta[] {
    const idx = safeParse<WBProjectMeta[]>(localStorage.getItem(INDEX_KEY), []);
    return Array.isArray(idx) ? idx : [];
  }

  function writeIndex(idx: WBProjectMeta[]): void {
    localStorage.setItem(INDEX_KEY, JSON.stringify(idx));
  }

  function getActiveId(): string | null {
    return localStorage.getItem(ACTIVE_KEY) || null;
  }

  function setActiveId(id: string): void {
    localStorage.setItem(ACTIVE_KEY, id);
    Store.activeProjectId = id;
  }

  function saveProjectData(id: string, state: WBState): void {
    localStorage.setItem(projectKey(id), JSON.stringify(state));
  }

  function loadProjectData(id: string): WBState | null {
    const raw = localStorage.getItem(projectKey(id));
    if (!raw) return null;
    const parsed = safeParse<WBState | null>(raw, null);
    return parsed && Array.isArray(parsed.nodes) ? parsed : null;
  }

  function newProjectMeta(name: string): WBProjectMeta {
    const now = Date.now();
    return {
      id: Utils.uid(),
      name: Utils.normalizeSpaces(name || "Nouveau projet") || "Nouveau projet",
      createdAt: now,
      updatedAt: now,
      nodeCount: 0,
      bg: { type: "grid" },
    };
  }

  function ensureIndexAndActive(): void {
    const idx = readIndex();

    if (idx.length === 0) {
      const legacyRaw = localStorage.getItem(LEGACY_KEY);
      if (legacyRaw) {
        const legacy = safeParse<Partial<WBState> | null>(legacyRaw, null);
        const meta = newProjectMeta("Projet 1");

        const st =
          legacy && Array.isArray((legacy as any).nodes)
            ? (legacy as WBState)
            : defaultState();

        meta.nodeCount = st.nodes.length;

        idx.push(meta);
        writeIndex(idx);
        saveProjectData(meta.id, st);
        setActiveId(meta.id);
        return;
      }

      const meta = newProjectMeta("Projet 1");
      const st = defaultState(meta.name);
      meta.nodeCount = st.nodes.length;

      idx.push(meta);
      writeIndex(idx);
      saveProjectData(meta.id, st);
      setActiveId(meta.id);
      return;
    }

    const active = getActiveId();
    if (active && idx.some((p) => p.id === active)) {
      Store.activeProjectId = active;
      return;
    }

    setActiveId(idx[0].id);
  }

  function touchMeta(id: string, st: WBState): void {
    const idx = readIndex();
    const p = idx.find((x) => x.id === id);
    if (!p) return;
    p.updatedAt = Date.now();
    p.nodeCount = st.nodes.length;
    writeIndex(idx);
  }

  function ensureCatalog(): void {
    const s = Store.state as Partial<WBState>;
    if (!s.catalog || typeof s.catalog !== "object") s.catalog = { tags: {}, relations: {} };
    if (!s.catalog.tags) s.catalog.tags = {};
    if (!s.catalog.relations) s.catalog.relations = {};
  }

  function bumpCatalog(map: Record<string, number>, key: string): void {
    const k = Utils.normalizeSpaces(key);
    if (!k) return;
    map[k] = (map[k] || 0) + 1;
  }

  function cleanup(): void {
    const s = Store.state;
    const ids = new Set(s.nodes.map((n) => n.id));

    for (const n of s.nodes) {
      n.name = Utils.normalizeSpaces(n.name || "");
      n.tags = (n.tags || [])
        .map(Utils.normalizeSpaces)
        .filter(Boolean)
        .filter((v, i, a) => a.indexOf(v) === i);

      n.reference = typeof n.reference === "string" ? n.reference.slice(0, 100) : (n.reference ?? "");

      if (n.typeData && typeof n.typeData !== "object") n.typeData = undefined;

      n.links = (n.links || [])
        .map((l) => ({
          targetId: String(l.targetId || ""),
          relation: Utils.normalizeSpaces(l.relation || ""),
        }))
        .filter((l) => ids.has(l.targetId) && !!l.relation);
    }
  }

  function rebuildCatalog(): void {
    ensureCatalog();
    const s = Store.state;
    s.catalog.tags = {};
    s.catalog.relations = {};
    for (const n of s.nodes) {
      for (const t of n.tags || []) bumpCatalog(s.catalog.tags, t);
      for (const l of n.links || []) bumpCatalog(s.catalog.relations, l.relation || "");
    }
  }

  function defaultState(projectName = "Projet"): WBState {
    const initialNode: WBNode = {
      id: Utils.uid(),
      type: "initial",
      name: Utils.normalizeSpaces(projectName) || "Projet",
      description: "",
      tags: ["initial"],
      image: null,
      reference: "",
      typeData: {},
      position: { x: 0, y: 0 },
      links: [],
    };

    return {
      nodes: [initialNode],
      view: { x: 0, y: 0, z: 1 },
      selectedId: initialNode.id,
      catalog: { tags: {}, relations: {} },
    };
  }

  window.WB = window.WB || {};
  window.WB.Store = Store;
})();
