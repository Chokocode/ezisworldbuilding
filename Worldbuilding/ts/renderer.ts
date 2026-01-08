((): void => {
  const Utils = window.WB?.Utils;
  const Store = window.WB?.Store;
  const Filters = window.WB?.Filters;
  if (!Utils || !Store || !Filters) throw new Error("Dépendances manquantes (Utils/Store/Filters).");

  const TYPE_LABEL: Record<string, string> = {
    initial: "Initial",
    event: "Événement",
    character: "Personnage",
    item: "Objet",
    creature: "Créature",
    place: "Lieu",
    faction: "Faction",
    ressource: "Ressource",
  };

  const TYPE_COLOR: Record<string, string> = {
    initial: "#94a3b8",
    event: "#ef4444",
    character: "#60a5fa",
    item: "#a78bfa",
    creature: "#f97316",
    place: "#22c55e",
    faction: "#f59e0b",
    ressource: "#14b8a6",
  };

  const Renderer: WBRendererAPI = {
    canvas: null,
    ctx: null,
    DPR: 1,

    init: () => undefined,
    resize: () => undefined,
    worldToScreen: () => ({ x: 0, y: 0 }),
    screenToWorld: () => ({ x: 0, y: 0 }),
    draw: () => undefined,
  };

  const LABEL_MIN_ZOOM = 0.2;

  Renderer.init = (): void => {
    Renderer.canvas = document.getElementById("c") as HTMLCanvasElement | null;
    if (!Renderer.canvas) throw new Error('Canvas "#c" introuvable.');
    Renderer.ctx = Renderer.canvas.getContext("2d");
    if (!Renderer.ctx) throw new Error("Contexte 2D introuvable.");
    window.addEventListener("resize", Renderer.resize);
    Renderer.resize();
  };

  Renderer.resize = (): void => {
    const c = Renderer.canvas;
    const ctx = Renderer.ctx;
    if (!c || !ctx) return;

    Renderer.DPR = window.devicePixelRatio || 1;
    const rect = c.getBoundingClientRect();
    c.width = Math.floor(rect.width * Renderer.DPR);
    c.height = Math.floor(rect.height * Renderer.DPR);
    ctx.setTransform(Renderer.DPR, 0, 0, Renderer.DPR, 0, 0);
    Renderer.draw();
  };

  Renderer.worldToScreen = (wx: number, wy: number) => {
    const z = Store.state.view.z;
    return { x: (wx - Store.state.view.x) * z, y: (wy - Store.state.view.y) * z };
  };

  Renderer.screenToWorld = (sx: number, sy: number) => {
    const z = Store.state.view.z;
    return { x: sx / z + Store.state.view.x, y: sy / z + Store.state.view.y };
  };

  function nodeRect(n: WBNode): { x: number; y: number; w: number; h: number } {
    const w = 220;
    const h = 74;
    return { x: n.position.x - w / 2, y: n.position.y - h / 2, w, h };
  }
  window.nodeRect = nodeRect;

  function drawGrid(): void {
    const c = Renderer.canvas;
    const ctx = Renderer.ctx;
    if (!c || !ctx) return;

    const rect = c.getBoundingClientRect();
    const wpx = rect.width;
    const hpx = rect.height;
    const z = Store.state.view.z;

    const spacingWorld = 120;
    const spacing = spacingWorld * z;
    const ox = (-Store.state.view.x * z) % spacing;
    const oy = (-Store.state.view.y * z) % spacing;

    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.beginPath();
    for (let x = ox; x < wpx; x += spacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, hpx);
    }
    for (let y = oy; y < hpx; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(wpx, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function getNode(id: string): WBNode | null {
    return Store.state.nodes.find((n) => n.id === id) || null;
  }

  function drawLinks(visibleIds: Set<string>): void {
    const ctx = Renderer.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.lineWidth = 2;
    ctx.font = `12px ${getComputedStyle(document.body).fontFamily}`;

    for (const n of Store.state.nodes) {
      if (!visibleIds.has(n.id)) continue;
      for (const l of n.links || []) {
        if (!visibleIds.has(l.targetId)) continue;
        const t = getNode(l.targetId);
        if (!t) continue;

        const a = Renderer.worldToScreen(n.position.x, n.position.y);
        const b = Renderer.worldToScreen(t.position.x, t.position.y);

        const rel = Utils.normalizeSpaces(l.relation);
        if (!rel) continue;

        ctx.strokeStyle = "rgba(255,255,255,0.18)";
        ctx.fillStyle = "rgba(255,255,255,0.35)";

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const arrowSize = 10;
        const ax = b.x - Math.cos(angle) * 16;
        const ay = b.y - Math.sin(angle) * 16;

        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - Math.cos(angle - Math.PI / 6) * arrowSize, ay - Math.sin(angle - Math.PI / 6) * arrowSize);
        ctx.lineTo(ax - Math.cos(angle + Math.PI / 6) * arrowSize, ay - Math.sin(angle + Math.PI / 6) * arrowSize);
        ctx.closePath();
        ctx.fill();

        
      }
    }

    ctx.restore();
  }

  function drawNodes(visibleIds: Set<string>): void {
    const ctx = Renderer.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.textBaseline = "middle";

    const sel = Store.state.selectedId;
    const z = Store.state.view.z;
    const showLabels = z >= LABEL_MIN_ZOOM;

    for (const n of Store.state.nodes) {
      if (!visibleIds.has(n.id)) continue;

      const r = nodeRect(n);
      const p = Renderer.worldToScreen(r.x, r.y);
      const wpx = r.w * z;
      const hpx = r.h * z;

      const typeColor = TYPE_COLOR[n.type] || "#94a3b8";
      const isSel = n.id === sel;

      ctx.save();
      ctx.fillStyle = "rgba(11,18,36,0.88)";
      ctx.strokeStyle = isSel ? "rgba(96,165,250,0.85)" : "rgba(255,255,255,0.10)";
      ctx.lineWidth = isSel ? 3 : 2;

      Utils.roundRect(ctx, p.x, p.y, wpx, hpx, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = typeColor;
      Utils.roundRect(ctx, p.x + 10 * z, p.y + 10 * z, 8 * z, hpx - 20 * z, 8 * z);
      ctx.fill();

      if (showLabels) {
        const name = n.name || "Sans nom";
        const nameShort = name.length > 22 ? `${name.slice(0, 22)}…` : name;

        const fontSize = Utils.clamp(13 * z, 11, 18);
        ctx.font = `${fontSize}px ${getComputedStyle(document.body).fontFamily}`;
        ctx.fillStyle = "rgba(229,231,235,0.95)";
        ctx.fillText(nameShort, p.x + 28 * z, p.y + 26 * z);

        ctx.fillStyle = "rgba(156,163,175,0.9)";
        const sub = TYPE_LABEL[n.type] || String(n.type);
        const subSize = Utils.clamp(11 * z, 10, 14);
        ctx.font = `${subSize}px ${getComputedStyle(document.body).fontFamily}`;
        ctx.fillText(sub, p.x + 28 * z, p.y + 50 * z);

        const tCount = n.tags?.length || 0;
        if (tCount) {
          ctx.fillStyle = "rgba(156,163,175,0.85)";
          const t = `${tCount} tag${tCount > 1 ? "s" : ""}`;
          const tw = ctx.measureText(t).width;
          ctx.fillText(t, p.x + wpx - tw - 14 * z, p.y + 50 * z);
        }
      }

      ctx.restore();
    }

    ctx.restore();
  }

  Renderer.draw = (): void => {
    const c = Renderer.canvas;
    const ctx = Renderer.ctx;
    if (!c || !ctx) return;

    const rect = c.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    const f = Filters.getActive();
    const visibleIds = Filters.visibleIds(f);

    drawGrid();
    drawLinks(visibleIds);
    drawNodes(visibleIds);

    const hudZoom = document.getElementById("hudZoom");
    if (hudZoom) hudZoom.textContent = `${Math.round(Store.state.view.z * 100)}%`;

    const sel = Store.state.nodes.find((n) => n.id === Store.state.selectedId) || null;
    const hudSel = document.getElementById("hudSel");
    if (hudSel) hudSel.textContent = sel ? sel.name || "Sans nom" : "—";
  };

  window.WB = window.WB || ({} as any);
  window.WB.Renderer = Renderer;
})();
