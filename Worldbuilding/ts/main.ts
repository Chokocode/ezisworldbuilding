((): void => {
  // ⚠️ Plus de WBGlobal local : on s’appuie sur global.d.ts
  const Store = window.WB?.Store;
  const Renderer = window.WB?.Renderer;
  const Interaction = window.WB?.Interaction;
  const Modal = window.WB?.Modal;
  const Sidebar = window.WB?.Sidebar;

  if (!Store || !Renderer || !Interaction || !Modal || !Sidebar) {
    throw new Error("Dépendances manquantes (Store/Renderer/Interaction/Modal/Sidebar).");
  }

  Store.load(); // définit aussi window.state pour physics.js
  Renderer.init();
  Modal.init();
  Sidebar.init();
  Interaction.init();

  Sidebar.render();

  // boucle physique (temps réel)
  let lastT = performance.now();

  function loop(t: number): void {
    const dt = Math.min(0.033, (t - lastT) / 1000);
    lastT = t;

    if (window.WBPhysics?.isEnabled?.()) {
      window.WBPhysics.tick(dt, {
        damping: 0.965,
        maxSpeed: 1200,

        buoyancy: 900,
        softness: 0.85,
        contactDamp: 0.65,
        tangentSlip: 0.2,

        dragSpring: 200,
        dragDamp: 26,
        dragMaxForce: 30000,
      });

      Renderer.draw();
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();