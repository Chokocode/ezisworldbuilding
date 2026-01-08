// physics.ts — Slime + collisions sphériques type "bouées dans l’eau" (rebond atténué)
// Dépendances :
// - window.state.nodes[] : { id, position:{x,y} }
// - window.nodeRect(n)   : utilisé uniquement pour estimer le rayon
//
// API :
// - WBPhysics.tick(dt, opts)
// - WBPhysics.beginDrag(id)
// - WBPhysics.setDragTarget(x,y)
// - WBPhysics.endDrag()
// - WBPhysics.kick(strength)
((): void => {
  // ⚠️ Plus de WBGlobal / AppState local : on s’appuie sur global.d.ts

  const WBPhysics: WBPhysicsAPI = {
    setEnabled: () => undefined,
    isEnabled: () => true,
    beginDrag: () => undefined,
    setDragTarget: () => undefined,
    endDrag: () => undefined,
    kick: () => undefined,
    tick: () => undefined,
  };

  let enabled = true;

  type Vel = { vx: number; vy: number };
  const vel = new Map<string, Vel>();

  function getV(id: string): Vel {
    const existing = vel.get(id);
    if (existing) return existing;
    const v: Vel = { vx: 0, vy: 0 };
    vel.set(id, v);
    return v;
  }

  const drag: { active: boolean; id: string | null; tx: number; ty: number } = {
    active: false,
    id: null,
    tx: 0,
    ty: 0,
  };

  function clamp(v: number, a: number, b: number): number {
    return Math.max(a, Math.min(b, v));
  }

  // Rayon basé sur la taille visuelle (rect) -> sphère
  function nodeRadius(n: WBNode): number {
    const nr = window.nodeRect;
    if (typeof nr === "function") {
      const r = nr(n);
      return Math.max(r.w, r.h) * 0.5;
    }
    return 90;
  }

  WBPhysics.setEnabled = (v: boolean): void => {
    enabled = !!v;
  };
  WBPhysics.isEnabled = (): boolean => enabled;

  WBPhysics.beginDrag = (id: string): void => {
    drag.active = true;
    drag.id = id;

    const n = window.state?.nodes?.find((x) => x.id === id);
    if (n) {
      drag.tx = n.position.x;
      drag.ty = n.position.y;
      const v = getV(id);
      v.vx *= 0.2;
      v.vy *= 0.2;
    }
  };

  WBPhysics.setDragTarget = (x: number, y: number): void => {
    if (!drag.active) return;
    drag.tx = x;
    drag.ty = y;
  };

  WBPhysics.endDrag = (): void => {
    drag.active = false;
    drag.id = null;
  };

  WBPhysics.kick = (s = 120): void => {
    const nodes = window.state?.nodes;
    if (!Array.isArray(nodes)) return;
    for (const n of nodes) {
      const v = getV(n.id);
      v.vx += (Math.random() * 2 - 1) * s;
      v.vy += (Math.random() * 2 - 1) * s;
    }
  };

  WBPhysics.tick = (dt: number, opts: WBPhysicsOpts = {}): void => {
    if (!enabled) return;

    const nodes = window.state?.nodes;
    if (!Array.isArray(nodes)) return;

    // --- réglages "eau" (plus inerte) ---
    const damping = opts.damping ?? 0.965; // + élevé => moins de rebond
    const maxSpeed = opts.maxSpeed ?? 1200;

    // séparation (plus douce)
    const buoyancy = opts.buoyancy ?? 900; // baisse forte vs avant
    const softness = opts.softness ?? 0.85;

    // amortissement au contact (tue le rebond)
    const contactDamp = opts.contactDamp ?? 0.65; // 0..1 (plus bas => plus amorti)
    const tangentSlip = opts.tangentSlip ?? 0.2; // glissement latéral très léger

    // drag
    const dragSpring = opts.dragSpring ?? 200;
    const dragDamp = opts.dragDamp ?? 26;
    const dragMax = opts.dragMaxForce ?? 30000;

    // --- DRAG SLIME ---
    if (drag.active && drag.id) {
      const n = nodes.find((x) => x.id === drag.id);
      if (n) {
        const v = getV(n.id);
        const dx = drag.tx - n.position.x;
        const dy = drag.ty - n.position.y;

        let fx = dx * dragSpring - v.vx * dragDamp;
        let fy = dy * dragSpring - v.vy * dragDamp;

        const mag = Math.hypot(fx, fy);
        if (mag > dragMax) {
          const s = dragMax / mag;
          fx *= s;
          fy *= s;
        }

        v.vx += fx * dt;
        v.vy += fy * dt;
      }
    }

    // --- COLLISIONS SPHÉRIQUES "BOUÉES" (sans rebond fort) ---
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];

        const dx = b.position.x - a.position.x;
        const dy = b.position.y - a.position.y;
        const dist = Math.hypot(dx, dy) || 0.0001;

        const ra = nodeRadius(a);
        const rb = nodeRadius(b);
        const minDist = ra + rb;

        if (dist >= minDist) continue;

        const nx = dx / dist;
        const ny = dy / dist;

        const penetration = minDist - dist;

        const va = getV(a.id);
        const vb = getV(b.id);

        // 1) amortissement de la vitesse le long de la normale (anti-rebond)
        const rvx = vb.vx - va.vx;
        const rvy = vb.vy - va.vy;
        const relN = rvx * nx + rvy * ny; // composante normale

        // si relN < 0 => ils se rapprochent
        if (relN < 0) {
          const kill = 1 - contactDamp; // 0..1
          const imp = -relN * kill;

          va.vx -= nx * imp * 0.5;
          va.vy -= ny * imp * 0.5;
          vb.vx += nx * imp * 0.5;
          vb.vy += ny * imp * 0.5;
        }

        // 2) poussée de séparation très douce (linéaire)
        const push = penetration * buoyancy * softness * dt;

        va.vx -= nx * push;
        va.vy -= ny * push;
        vb.vx += nx * push;
        vb.vy += ny * push;

        // 3) glissement tangent léger (effet flotteur)
        const tx = -ny;
        const ty = nx;
        const slip = penetration * tangentSlip * dt;

        va.vx += tx * slip;
        va.vy += ty * slip;
        vb.vx -= tx * slip;
        vb.vy -= ty * slip;
      }
    }

    // --- INTÉGRATION + VISCOSITÉ ---
    for (const n of nodes) {
      const v = getV(n.id);

      v.vx *= damping;
      v.vy *= damping;

      v.vx = clamp(v.vx, -maxSpeed, maxSpeed);
      v.vy = clamp(v.vy, -maxSpeed, maxSpeed);

      n.position.x += v.vx * dt;
      n.position.y += v.vy * dt;
    }
  };

  window.WBPhysics = WBPhysics;
})();
