((): void => {
  // ⚠️ Plus de WBGlobal / AppState / types locaux : on s’appuie sur global.d.ts
  const Utils = window.WB?.Utils;
  const Store = window.WB?.Store;
  const Filters = window.WB?.Filters;
  const Renderer = window.WB?.Renderer;

  if (!Utils || !Store || !Filters || !Renderer) {
    throw new Error("Dépendances manquantes (Utils/Store/Filters/Renderer).");
  }

  const Interaction: WBInteractionAPI = {
    init: () => undefined,
  };

  let isPanning = false;
  let isDraggingNode = false;
  let dragNodeId: string | null = null;
  let lastMouse: { x: number; y: number } = { x: 0, y: 0 };

  function pickNodeAtScreen(sx: number, sy: number): WBNode | null {
    const visibleIds = Filters.visibleIds(Filters.getActive());
    const wpt = Renderer.screenToWorld(sx, sy);

    const nr = window.nodeRect;
    if (!nr) return null;

    for (let i = Store.state.nodes.length - 1; i >= 0; i--) {
      const n = Store.state.nodes[i];
      if (!visibleIds.has(n.id)) continue;

      const r = nr(n);
      if (wpt.x >= r.x && wpt.x <= r.x + r.w && wpt.y >= r.y && wpt.y <= r.y + r.h) {
        return n;
      }
    }
    return null;
  }

  Interaction.init = (): void => {
    const canvas = Renderer.canvas;
    if (!canvas) {
      throw new Error("Renderer.canvas manquant (Renderer.init doit être appelé avant Interaction.init).");
    }

    canvas.addEventListener("mousedown", (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      lastMouse = { x: sx, y: sy };

      const hit = pickNodeAtScreen(sx, sy);
      if (hit) {
        Store.state.selectedId = hit.id;

        // Bring to front
        Store.state.nodes = Store.state.nodes.filter((n) => n.id !== hit.id).concat([hit]);

        isDraggingNode = true;
        dragNodeId = hit.id;

        window.WBPhysics?.beginDrag?.(hit.id);

        Store.save();
        Renderer.draw();
        return;
      }

      isPanning = true;
      canvas.style.cursor = "grabbing";
    });

    window.addEventListener("mousemove", (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (isDraggingNode && dragNodeId) {
        const wpt = Renderer.screenToWorld(sx, sy);
        window.WBPhysics?.setDragTarget?.(wpt.x, wpt.y);
        return;
      }

      if (isPanning) {
        const dx = sx - lastMouse.x;
        const dy = sy - lastMouse.y;
        Store.state.view.x -= dx / Store.state.view.z;
        Store.state.view.y -= dy / Store.state.view.z;
        lastMouse = { x: sx, y: sy };
        Store.save();
        Renderer.draw();
      }
    });

    window.addEventListener("mouseup", () => {
      isPanning = false;
      isDraggingNode = false;
      dragNodeId = null;
      canvas.style.cursor = "default";
      window.WBPhysics?.endDrag?.();
    });

    canvas.addEventListener("dblclick", (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const hit = pickNodeAtScreen(sx, sy);
      if (hit) {
        Store.state.selectedId = hit.id;
        Store.save();
        window.WB?.Modal?.open?.(hit.id);
      }
    });

    canvas.addEventListener(
      "wheel",
      (e: WheelEvent) => {
        e.preventDefault();

        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;

        const before = Renderer.screenToWorld(sx, sy);

        const delta = -e.deltaY;
        const zoomFactor = Math.exp(delta * 0.0012);
        Store.state.view.z = Utils.clamp(Store.state.view.z * zoomFactor, 0.05, 2.8);

        const after = Renderer.screenToWorld(sx, sy);
        Store.state.view.x += before.x - after.x;
        Store.state.view.y += before.y - after.y;

        Store.save();
        Renderer.draw();
      },
      { passive: false }
    );
  };

  window.WB = window.WB || {};
  window.WB.Interaction = Interaction;
})();
