(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // data.ts
  var w;
  var init_data = __esm({
    "data.ts"() {
      w = window;
      w.WB_SEED = function seedDemo(uid) {
        const a = {
          id: uid(),
          type: "character",
          name: "Sir Aedran",
          description: "Paladin de l\u2019Ordre Solaire.",
          tags: ["ordre solaire", "capitale"],
          image: null,
          position: { x: -120, y: -40 },
          links: []
        };
        const b = {
          id: uid(),
          type: "item",
          name: "Relique de l\u2019Aube",
          description: "Une lame qui br\xFBle d\u2019une lumi\xE8re froide.",
          tags: ["ordre solaire", "relique"],
          image: null,
          position: { x: 180, y: -10 },
          links: []
        };
        const c = {
          id: uid(),
          type: "place",
          name: "Temple de Verre",
          description: "Sanctuaire de la capitale.",
          tags: ["capitale", "temple"],
          image: null,
          position: { x: 40, y: 160 },
          links: []
        };
        a.links.push({ targetId: b.id, relation: "poss\xE8de" });
        a.links.push({ targetId: c.id, relation: "sert" });
        b.links.push({ targetId: c.id, relation: "gard\xE9 au" });
        return [a, b, c];
      };
    }
  });

  // physics.ts
  var require_physics = __commonJS({
    "physics.ts"() {
      (() => {
        const WBPhysics = {
          setEnabled: () => void 0,
          isEnabled: () => true,
          beginDrag: () => void 0,
          setDragTarget: () => void 0,
          endDrag: () => void 0,
          kick: () => void 0,
          tick: () => void 0
        };
        let enabled = true;
        const vel = /* @__PURE__ */ new Map();
        function getV(id) {
          const existing = vel.get(id);
          if (existing) return existing;
          const v = { vx: 0, vy: 0 };
          vel.set(id, v);
          return v;
        }
        const drag = {
          active: false,
          id: null,
          tx: 0,
          ty: 0
        };
        function clamp(v, a, b) {
          return Math.max(a, Math.min(b, v));
        }
        function nodeRadius(n) {
          const nr = window.nodeRect;
          if (typeof nr === "function") {
            const r = nr(n);
            return Math.max(r.w, r.h) * 0.5;
          }
          return 90;
        }
        WBPhysics.setEnabled = (v) => {
          enabled = !!v;
        };
        WBPhysics.isEnabled = () => enabled;
        WBPhysics.beginDrag = (id) => {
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
        WBPhysics.setDragTarget = (x, y) => {
          if (!drag.active) return;
          drag.tx = x;
          drag.ty = y;
        };
        WBPhysics.endDrag = () => {
          drag.active = false;
          drag.id = null;
        };
        WBPhysics.kick = (s = 120) => {
          const nodes = window.state?.nodes;
          if (!Array.isArray(nodes)) return;
          for (const n of nodes) {
            const v = getV(n.id);
            v.vx += (Math.random() * 2 - 1) * s;
            v.vy += (Math.random() * 2 - 1) * s;
          }
        };
        WBPhysics.tick = (dt, opts = {}) => {
          if (!enabled) return;
          const nodes = window.state?.nodes;
          if (!Array.isArray(nodes)) return;
          const damping = opts.damping ?? 0.965;
          const maxSpeed = opts.maxSpeed ?? 1200;
          const buoyancy = opts.buoyancy ?? 900;
          const softness = opts.softness ?? 0.85;
          const contactDamp = opts.contactDamp ?? 0.65;
          const tangentSlip = opts.tangentSlip ?? 0.2;
          const dragSpring = opts.dragSpring ?? 200;
          const dragDamp = opts.dragDamp ?? 26;
          const dragMax = opts.dragMaxForce ?? 3e4;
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
          for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
              const a = nodes[i];
              const b = nodes[j];
              const dx = b.position.x - a.position.x;
              const dy = b.position.y - a.position.y;
              const dist = Math.hypot(dx, dy) || 1e-4;
              const ra = nodeRadius(a);
              const rb = nodeRadius(b);
              const minDist = ra + rb;
              if (dist >= minDist) continue;
              const nx = dx / dist;
              const ny = dy / dist;
              const penetration = minDist - dist;
              const va = getV(a.id);
              const vb = getV(b.id);
              const rvx = vb.vx - va.vx;
              const rvy = vb.vy - va.vy;
              const relN = rvx * nx + rvy * ny;
              if (relN < 0) {
                const kill = 1 - contactDamp;
                const imp = -relN * kill;
                va.vx -= nx * imp * 0.5;
                va.vy -= ny * imp * 0.5;
                vb.vx += nx * imp * 0.5;
                vb.vy += ny * imp * 0.5;
              }
              const push = penetration * buoyancy * softness * dt;
              va.vx -= nx * push;
              va.vy -= ny * push;
              vb.vx += nx * push;
              vb.vy += ny * push;
              const tx = -ny;
              const ty = nx;
              const slip = penetration * tangentSlip * dt;
              va.vx += tx * slip;
              va.vy += ty * slip;
              vb.vx -= tx * slip;
              vb.vy -= ty * slip;
            }
          }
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
    }
  });

  // ts/utils.ts
  var require_utils = __commonJS({
    "ts/utils.ts"() {
      (() => {
        const Utils = {
          clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
          escapeHtml: (s) => (s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[m]),
          normalizeSpaces: (s) => (s || "").replace(/\s+/g, " ").trim(),
          normTags: (str) => (str || "").split(",").map((s) => Utils.normalizeSpaces(s)).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i),
          download: (filename, text) => {
            const blob = new Blob([text], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = filename;
            a.click();
            URL.revokeObjectURL(a.href);
          },
          fileToBase64: (file) => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(reader.error ?? new Error("FileReader error"));
            reader.readAsDataURL(file);
          }),
          roundRect: (ctx, x, y, w2, h, r) => {
            const rr = Math.min(r, w2 / 2, h / 2);
            ctx.beginPath();
            ctx.moveTo(x + rr, y);
            ctx.arcTo(x + w2, y, x + w2, y + h, rr);
            ctx.arcTo(x + w2, y + h, x, y + h, rr);
            ctx.arcTo(x, y + h, x, y, rr);
            ctx.arcTo(x, y, x + w2, y, rr);
            ctx.closePath();
          },
          uid: () => `n_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`
        };
        window.WB = window.WB || {};
        window.WB.Utils = Utils;
      })();
    }
  });

  // ts/store.ts
  var require_store = __commonJS({
    "ts/store.ts"() {
      (() => {
        const Utils = window.WB?.Utils;
        if (!Utils) throw new Error("WB.Utils manquant (charger utils.ts avant store.ts).");
        const LEGACY_KEY = "wb_canvas_v1";
        const INDEX_KEY = "wb_projects_index_v1";
        const ACTIVE_KEY = "wb_active_project_v1";
        const projectKey = (id) => `wb_project_v1_${id}`;
        const Store = {
          state: {
            nodes: [],
            view: { x: 0, y: 0, z: 1 },
            selectedId: null,
            catalog: { tags: {}, relations: {} }
          },
          activeProjectId: null,
          exportJSON: (filename) => {
            const safe = (Utils.normalizeSpaces(filename || "") || "worldbuilding").replace(/[^\w\-\.]+/g, "_");
            const name = safe.toLowerCase().endsWith(".json") ? safe : `${safe}.json`;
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
            localStorage.removeItem(LEGACY_KEY);
            localStorage.removeItem(INDEX_KEY);
            localStorage.removeItem(ACTIVE_KEY);
            const toDelete = [];
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (k && k.startsWith("wb_project_v1_")) toDelete.push(k);
            }
            for (const k of toDelete) localStorage.removeItem(k);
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
              } catch {
              }
              st = defaultState(pname);
              if (id) saveProjectData(id, st);
            }
            Store.state = st;
            ensureCatalog();
            cleanup();
            rebuildCatalog();
            window.state = Store.state;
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
            const parsedUnknown = JSON.parse(text);
            const parsed = parsedUnknown;
            if (!parsed || !Array.isArray(parsed.nodes)) throw new Error("Format invalide (nodes manquant).");
            const nodes = parsed.nodes.map((nAny) => {
              const n = nAny ?? {};
              const id = String(n.id || Utils.uid());
              const typeCandidate = String(n.type ?? "");
              const type = Object.prototype.hasOwnProperty.call(TYPE_LABEL, typeCandidate) ? typeCandidate : "character";
              const name = Utils.normalizeSpaces(String(n.name || ""));
              const description = String(n.description || "");
              const tags = Array.isArray(n.tags) ? n.tags.map((x) => Utils.normalizeSpaces(String(x))).filter(Boolean) : [];
              const image = typeof n.image === "string" && (n.image.startsWith("data:image") || /^https?:\/\//i.test(n.image)) ? n.image : null;
              const reference = typeof n.reference === "string" ? n.reference.slice(0, 100) : "";
              const typeData = n.typeData && typeof n.typeData === "object" ? n.typeData : void 0;
              const position = {
                x: Number(n.position?.x ?? 0),
                y: Number(n.position?.y ?? 0)
              };
              const links = Array.isArray(n.links) ? n.links.map((l) => ({
                targetId: String(l.targetId || ""),
                relation: Utils.normalizeSpaces(String(l.relation || ""))
              })).filter((l) => l.targetId && l.relation) : [];
              return { id, type, name, description, tags, image, reference, typeData, position, links };
            });
            const view = parsed.view && typeof parsed.view === "object" ? {
              x: Number(parsed.view.x ?? 0),
              y: Number(parsed.view.y ?? 0),
              z: Utils.clamp(Number(parsed.view.z ?? 1), 0.25, 2.8)
            } : { x: 0, y: 0, z: 1 };
            const selectedId = typeof parsed.selectedId === "string" ? parsed.selectedId : nodes[0]?.id ?? null;
            Store.setState({
              nodes,
              view,
              selectedId,
              catalog: { tags: {}, relations: {} }
            });
            Store.save();
          },
          cleanup,
          rebuildCatalog,
          bumpCatalog,
          ensureCatalog,
          getTopKeys: (map, limit = 120) => Object.entries(map || {}).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([k]) => k),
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
              if (!bg || bg.type !== "grid" && bg.type !== "image") return;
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
            }
          }
        };
        function safeParse(raw, fallback) {
          try {
            if (raw == null) return fallback;
            return JSON.parse(raw);
          } catch {
            return fallback;
          }
        }
        function readIndex() {
          const idx = safeParse(localStorage.getItem(INDEX_KEY), []);
          return Array.isArray(idx) ? idx : [];
        }
        function writeIndex(idx) {
          localStorage.setItem(INDEX_KEY, JSON.stringify(idx));
        }
        function getActiveId() {
          return localStorage.getItem(ACTIVE_KEY) || null;
        }
        function setActiveId(id) {
          localStorage.setItem(ACTIVE_KEY, id);
          Store.activeProjectId = id;
        }
        function saveProjectData(id, state) {
          localStorage.setItem(projectKey(id), JSON.stringify(state));
        }
        function loadProjectData(id) {
          const raw = localStorage.getItem(projectKey(id));
          if (!raw) return null;
          const parsed = safeParse(raw, null);
          return parsed && Array.isArray(parsed.nodes) ? parsed : null;
        }
        function newProjectMeta(name) {
          const now = Date.now();
          return {
            id: Utils.uid(),
            name: Utils.normalizeSpaces(name || "Nouveau projet") || "Nouveau projet",
            createdAt: now,
            updatedAt: now,
            nodeCount: 0,
            bg: { type: "grid" }
          };
        }
        function ensureIndexAndActive() {
          const idx = readIndex();
          if (idx.length === 0) {
            const legacyRaw = localStorage.getItem(LEGACY_KEY);
            if (legacyRaw) {
              const legacy = safeParse(legacyRaw, null);
              const meta2 = newProjectMeta("Projet 1");
              const st2 = legacy && Array.isArray(legacy.nodes) ? legacy : defaultState();
              meta2.nodeCount = st2.nodes.length;
              idx.push(meta2);
              writeIndex(idx);
              saveProjectData(meta2.id, st2);
              setActiveId(meta2.id);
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
        function touchMeta(id, st) {
          const idx = readIndex();
          const p = idx.find((x) => x.id === id);
          if (!p) return;
          p.updatedAt = Date.now();
          p.nodeCount = st.nodes.length;
          writeIndex(idx);
        }
        function ensureCatalog() {
          const s = Store.state;
          if (!s.catalog || typeof s.catalog !== "object") s.catalog = { tags: {}, relations: {} };
          if (!s.catalog.tags) s.catalog.tags = {};
          if (!s.catalog.relations) s.catalog.relations = {};
        }
        function bumpCatalog(map, key) {
          const k = Utils.normalizeSpaces(key);
          if (!k) return;
          map[k] = (map[k] || 0) + 1;
        }
        function cleanup() {
          const s = Store.state;
          const ids = new Set(s.nodes.map((n) => n.id));
          for (const n of s.nodes) {
            n.name = Utils.normalizeSpaces(n.name || "");
            n.tags = (n.tags || []).map(Utils.normalizeSpaces).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
            n.reference = typeof n.reference === "string" ? n.reference.slice(0, 100) : n.reference ?? "";
            if (n.typeData && typeof n.typeData !== "object") n.typeData = void 0;
            n.links = (n.links || []).map((l) => ({
              targetId: String(l.targetId || ""),
              relation: Utils.normalizeSpaces(l.relation || "")
            })).filter((l) => ids.has(l.targetId) && !!l.relation);
          }
        }
        function rebuildCatalog() {
          ensureCatalog();
          const s = Store.state;
          s.catalog.tags = {};
          s.catalog.relations = {};
          for (const n of s.nodes) {
            for (const t of n.tags || []) bumpCatalog(s.catalog.tags, t);
            for (const l of n.links || []) bumpCatalog(s.catalog.relations, l.relation || "");
          }
        }
        function defaultState(projectName = "Projet") {
          const initialNode = {
            id: Utils.uid(),
            type: "initial",
            name: Utils.normalizeSpaces(projectName) || "Projet",
            description: "",
            tags: ["initial"],
            image: null,
            reference: "",
            typeData: {},
            position: { x: 0, y: 0 },
            links: []
          };
          return {
            nodes: [initialNode],
            view: { x: 0, y: 0, z: 1 },
            selectedId: initialNode.id,
            catalog: { tags: {}, relations: {} }
          };
        }
        window.WB = window.WB || {};
        window.WB.Store = Store;
      })();
    }
  });

  // ts/filters.ts
  var require_filters = __commonJS({
    "ts/filters.ts"() {
      (() => {
        const Utils = window.WB?.Utils;
        const Store = window.WB?.Store;
        if (!Utils || !Store) throw new Error("D\xE9pendances manquantes (Utils/Store).");
        const Filters = {
          getActive: () => ({ q: "", type: "", tag: "" }),
          nodeMatches: () => false,
          visibleIds: () => /* @__PURE__ */ new Set()
        };
        Filters.getActive = () => {
          const searchInput = document.getElementById("searchInput");
          const typeFilter = document.getElementById("typeFilter");
          const tagFilter = document.getElementById("tagFilter");
          return {
            q: Utils.normalizeSpaces(searchInput?.value || ""),
            type: typeFilter?.value || "",
            tag: Utils.normalizeSpaces(tagFilter?.value || "")
          };
        };
        function nodeMatchesSearch(n, q) {
          if (!q) return true;
          const t = q.toLowerCase();
          return (n.name || "").toLowerCase().includes(t) || (n.description || "").toLowerCase().includes(t) || (n.tags || []).some((x) => (x || "").toLowerCase().includes(t));
        }
        Filters.nodeMatches = (n, f) => {
          if (f.type && n.type !== f.type) return false;
          if (f.tag && !(n.tags || []).includes(f.tag)) return false;
          if (f.q && !nodeMatchesSearch(n, f.q)) return false;
          return true;
        };
        Filters.visibleIds = (f) => {
          const set = /* @__PURE__ */ new Set();
          for (const n of Store.state.nodes) {
            if (Filters.nodeMatches(n, f)) set.add(n.id);
          }
          return set;
        };
        window.WB = window.WB || {};
        window.WB.Filters = Filters;
      })();
    }
  });

  // ts/renderer.ts
  var require_renderer = __commonJS({
    "ts/renderer.ts"() {
      (() => {
        const Utils = window.WB?.Utils;
        const Store = window.WB?.Store;
        const Filters = window.WB?.Filters;
        if (!Utils || !Store || !Filters) throw new Error("D\xE9pendances manquantes (Utils/Store/Filters).");
        const TYPE_LABEL = {
          initial: "Initial",
          event: "\xC9v\xE9nement",
          character: "Personnage",
          item: "Objet",
          creature: "Cr\xE9ature",
          place: "Lieu",
          faction: "Faction",
          ressource: "Ressource"
        };
        const TYPE_COLOR = {
          initial: "#94a3b8",
          event: "#ef4444",
          character: "#60a5fa",
          item: "#a78bfa",
          creature: "#f97316",
          place: "#22c55e",
          faction: "#f59e0b",
          ressource: "#14b8a6"
        };
        const Renderer = {
          canvas: null,
          ctx: null,
          DPR: 1,
          init: () => void 0,
          resize: () => void 0,
          worldToScreen: () => ({ x: 0, y: 0 }),
          screenToWorld: () => ({ x: 0, y: 0 }),
          draw: () => void 0
        };
        const LABEL_MIN_ZOOM = 0.2;
        Renderer.init = () => {
          Renderer.canvas = document.getElementById("c");
          if (!Renderer.canvas) throw new Error('Canvas "#c" introuvable.');
          Renderer.ctx = Renderer.canvas.getContext("2d");
          if (!Renderer.ctx) throw new Error("Contexte 2D introuvable.");
          window.addEventListener("resize", Renderer.resize);
          Renderer.resize();
        };
        Renderer.resize = () => {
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
        Renderer.worldToScreen = (wx, wy) => {
          const z = Store.state.view.z;
          return { x: (wx - Store.state.view.x) * z, y: (wy - Store.state.view.y) * z };
        };
        Renderer.screenToWorld = (sx, sy) => {
          const z = Store.state.view.z;
          return { x: sx / z + Store.state.view.x, y: sy / z + Store.state.view.y };
        };
        function nodeRect(n) {
          const w2 = 220;
          const h = 74;
          return { x: n.position.x - w2 / 2, y: n.position.y - h / 2, w: w2, h };
        }
        window.nodeRect = nodeRect;
        function drawGrid() {
          const c = Renderer.canvas;
          const ctx = Renderer.ctx;
          if (!c || !ctx) return;
          const rect = c.getBoundingClientRect();
          const wpx = rect.width;
          const hpx = rect.height;
          const z = Store.state.view.z;
          const spacingWorld = 120;
          const spacing = spacingWorld * z;
          const ox = -Store.state.view.x * z % spacing;
          const oy = -Store.state.view.y * z % spacing;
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
        function getNode(id) {
          return Store.state.nodes.find((n) => n.id === id) || null;
        }
        function drawLinks(visibleIds) {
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
        function drawNodes(visibleIds) {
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
              const nameShort = name.length > 22 ? `${name.slice(0, 22)}\u2026` : name;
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
        Renderer.draw = () => {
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
          if (hudSel) hudSel.textContent = sel ? sel.name || "Sans nom" : "\u2014";
        };
        window.WB = window.WB || {};
        window.WB.Renderer = Renderer;
      })();
    }
  });

  // ts/interaction.ts
  var require_interaction = __commonJS({
    "ts/interaction.ts"() {
      (() => {
        const Utils = window.WB?.Utils;
        const Store = window.WB?.Store;
        const Filters = window.WB?.Filters;
        const Renderer = window.WB?.Renderer;
        if (!Utils || !Store || !Filters || !Renderer) {
          throw new Error("D\xE9pendances manquantes (Utils/Store/Filters/Renderer).");
        }
        const Interaction = {
          init: () => void 0
        };
        let isPanning = false;
        let isDraggingNode = false;
        let dragNodeId = null;
        let lastMouse = { x: 0, y: 0 };
        function pickNodeAtScreen(sx, sy) {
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
        Interaction.init = () => {
          const canvas = Renderer.canvas;
          if (!canvas) {
            throw new Error("Renderer.canvas manquant (Renderer.init doit \xEAtre appel\xE9 avant Interaction.init).");
          }
          canvas.addEventListener("mousedown", (e) => {
            const rect = canvas.getBoundingClientRect();
            const sx = e.clientX - rect.left;
            const sy = e.clientY - rect.top;
            lastMouse = { x: sx, y: sy };
            const hit = pickNodeAtScreen(sx, sy);
            if (hit) {
              Store.state.selectedId = hit.id;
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
          window.addEventListener("mousemove", (e) => {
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
          canvas.addEventListener("dblclick", (e) => {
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
            (e) => {
              e.preventDefault();
              const rect = canvas.getBoundingClientRect();
              const sx = e.clientX - rect.left;
              const sy = e.clientY - rect.top;
              const before = Renderer.screenToWorld(sx, sy);
              const delta = -e.deltaY;
              const zoomFactor = Math.exp(delta * 12e-4);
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
    }
  });

  // ts/modal.ts
  var require_modal = __commonJS({
    "ts/modal.ts"() {
      (() => {
        const Utils = window.WB?.Utils;
        const Store = window.WB?.Store;
        const Renderer = window.WB?.Renderer;
        if (!Utils || !Store || !Renderer) {
          throw new Error("D\xE9pendances manquantes (Utils/Store/Renderer).");
        }
        const asExt = (n) => n;
        const TYPE_LABEL = {
          initial: "Initial",
          event: "\xC9v\xE9nement",
          character: "Personnage",
          place: "Lieu",
          faction: "Faction",
          item: "Objet",
          creature: "Cr\xE9ature",
          ressource: "Ressource"
        };
        const ITEM_POWER_OPTIONS = [
          { value: "commun", label: "Commun" },
          { value: "peu_commun", label: "Peu commun" },
          { value: "rare", label: "Rare" },
          { value: "tres_rare", label: "Tr\xE8s rare" },
          { value: "legendaire", label: "L\xE9gendaire" },
          { value: "artefact", label: "Artefact" }
        ];
        const CREATURE_SIZE_OPTIONS = [
          { value: "TP", label: "TP" },
          { value: "P", label: "P" },
          { value: "M", label: "M" },
          { value: "G", label: "G" },
          { value: "TG", label: "TG" },
          { value: "Gig", label: "Gig" }
        ];
        const TYPE_FIELDS = {
          initial: [],
          event: [
            { key: "startDate", label: "Date de d\xE9but", kind: "date" },
            { key: "endDate", label: "Date de fin", kind: "date" },
            { key: "eventType", label: "Type d'\xE9v\xE9nement", kind: "text", placeholder: "Guerre, f\xEAte, ..." }
          ],
          character: [
            { key: "age", label: "\xC2ge", kind: "number", min: 0, step: 1 },
            { key: "species", label: "Esp\xE8ce", kind: "text", placeholder: "Humain, elfe, ..." },
            { key: "sex", label: "Sexe", kind: "text", placeholder: "Libre" },
            { key: "role", label: "R\xF4le", kind: "text", placeholder: "Guerrier, lanceur de sort, ..." }
          ],
          place: [
            { key: "climate", label: "Climat", kind: "text", placeholder: "Temp\xE9r\xE9, aride, ..." },
            { key: "placeType", label: "Type de lieu", kind: "text", placeholder: "R\xE9gion, ville, bourg, ..." },
            { key: "population", label: "Population (\u2248)", kind: "number", min: 0, step: 1 }
          ],
          faction: [
            { key: "factionType", label: "Type de faction", kind: "text", placeholder: "Culte, famille, guilde, ..." },
            { key: "memberCount", label: "Nombre de membres (\u2248)", kind: "number", min: 0, step: 1 }
          ],
          item: [
            { key: "isMagical", label: "Magique", kind: "checkbox" },
            { key: "itemType", label: "Type d'objet", kind: "text", placeholder: "Armure, arme, parchemin, ..." },
            { key: "isUnique", label: "Unique", kind: "checkbox" },
            { key: "power", label: "Puissance", kind: "select", options: ITEM_POWER_OPTIONS }
          ],
          creature: [
            {
              key: "creatureType",
              label: "Type de cr\xE9ature",
              kind: "text",
              placeholder: "Monstruosit\xE9, aberration, humano\xEFde, ..."
            },
            { key: "strategy", label: "Strat\xE9gie", kind: "text", placeholder: "Meute, solitaire, ..." },
            { key: "size", label: "Taille", kind: "select", options: CREATURE_SIZE_OPTIONS }
          ],
          ressource: [
            { key: "resourceType", label: "Type de ressource", kind: "text", placeholder: "Min\xE9ral, v\xE9g\xE9tal, organique, ..." },
            { key: "rarity", label: "Raret\xE9 / Pr\xE9cieuset\xE9", kind: "text", placeholder: "Commun, rare, pr\xE9cieux, ..." }
          ]
        };
        const TYPE_DEFAULTS = {
          initial: {},
          event: { startDate: "", endDate: null, eventType: "" },
          character: { age: null, species: "", sex: "", role: "" },
          place: { climate: "", placeType: "", population: null },
          faction: { factionType: "", memberCount: null },
          item: { isMagical: false, itemType: "", isUnique: false, power: "commun" },
          creature: { creatureType: "", strategy: "", size: "M" },
          ressource: { resourceType: "", rarity: "" }
        };
        function asNodeType(t) {
          const v = t || "initial";
          return TYPE_FIELDS[v] ? v : "initial";
        }
        function ensureTypeData(n0, t) {
          const n = asExt(n0);
          if (!n.typeData || typeof n.typeData !== "object") n.typeData = {};
          const base = { ...TYPE_DEFAULTS[t] || {} };
          const existing = n.typeData[t] || {};
          n.typeData[t] = { ...base, ...existing };
          return n.typeData[t];
        }
        const Modal = {
          open: () => void 0,
          close: () => void 0,
          init: () => void 0
        };
        const els = {};
        let modalNodeId = null;
        let stagedImage = null;
        function getNode(id) {
          if (!id) return null;
          return Store.state.nodes.find((n) => n.id === id) || null;
        }
        function toast(msg) {
          window.WB?.Sidebar?.toast?.(msg);
        }
        function renderSuggestions() {
          const tagsDl = document.getElementById("tagsDatalist");
          const relDl = document.getElementById("relationsDatalist");
          if (!tagsDl || !relDl) return;
          const tags = Store.getTopKeys(Store.state.catalog.tags, 120);
          const rels = Store.getTopKeys(Store.state.catalog.relations, 120);
          tagsDl.innerHTML = tags.map((t) => `<option value="${Utils.escapeHtml(t)}"></option>`).join("");
          relDl.innerHTML = rels.map((r) => `<option value="${Utils.escapeHtml(r)}"></option>`).join("");
        }
        function renderImagePreview(src) {
          if (!els.imgPreview) return;
          els.imgPreview.innerHTML = "";
          if (src) {
            const img = document.createElement("img");
            img.src = src;
            els.imgPreview.appendChild(img);
          } else {
            els.imgPreview.innerHTML = `<span class="muted">Aucune image</span>`;
          }
        }
        function getFicheCard() {
          const panel = document.getElementById("inspector");
          if (!panel) return null;
          const fType = panel.querySelector("#fType");
          if (!fType) return null;
          return fType.closest(".card") || null;
        }
        function ensureReferenceUI() {
          const card = getFicheCard();
          if (!card) return;
          const existing = card.querySelector("#fRef");
          if (existing) {
            els.fRef = existing;
            return;
          }
          const block = document.createElement("div");
          block.className = "field";
          const label = document.createElement("label");
          label.htmlFor = "fRef";
          label.textContent = "R\xE9f\xE9rence (PDF)";
          const input = document.createElement("input");
          input.id = "fRef";
          input.type = "text";
          input.maxLength = 100;
          input.placeholder = "Ex: Tome 2 p.134 / Chapitre 3 / etc\u2026";
          input.addEventListener("input", () => {
            if (input.value.length > 100) input.value = input.value.slice(0, 100);
          });
          block.appendChild(label);
          block.appendChild(input);
          const tagsField = card.querySelector("#fTags")?.closest(".field");
          if (tagsField) tagsField.insertAdjacentElement("afterend", block);
          else card.appendChild(block);
          els.fRef = input;
        }
        function ensureImageUrlUI() {
          const imgFile = document.getElementById("fImg");
          if (!imgFile) return;
          const card = imgFile.closest(".card");
          if (!card) return;
          const existing = card.querySelector("#fImgUrl");
          if (existing) {
            els.fImgUrl = existing;
            return;
          }
          const block = document.createElement("div");
          block.className = "field";
          const label = document.createElement("label");
          label.htmlFor = "fImgUrl";
          label.textContent = "Lien d'image";
          const input = document.createElement("input");
          input.id = "fImgUrl";
          input.type = "text";
          input.placeholder = "https://... ou data:image/...";
          input.addEventListener("change", () => {
            const raw = (input.value || "").trim();
            if (!raw) {
              stagedImage = null;
              renderImagePreview(null);
              return;
            }
            const looksLikeUrl = /^https?:\/\//i.test(raw) || /^data:image\//i.test(raw);
            if (!looksLikeUrl) return;
            stagedImage = raw;
            renderImagePreview(stagedImage);
          });
          block.appendChild(label);
          block.appendChild(input);
          const fileField = imgFile.closest(".field");
          if (fileField) fileField.insertAdjacentElement("beforebegin", block);
          else card.appendChild(block);
          els.fImgUrl = input;
        }
        function ensureTypeFieldsUI() {
          const card = getFicheCard();
          if (!card) return;
          const existing = card.querySelector("#typeFields");
          if (existing) {
            els.typeFields = existing;
            return;
          }
          const wrap = document.createElement("div");
          wrap.id = "typeFields";
          wrap.className = "type-fields";
          const refField = card.querySelector("#fRef")?.closest(".field");
          const tagsField = card.querySelector("#fTags")?.closest(".field");
          if (refField) refField.insertAdjacentElement("afterend", wrap);
          else if (tagsField) tagsField.insertAdjacentElement("afterend", wrap);
          else card.appendChild(wrap);
          els.typeFields = wrap;
        }
        function renderTypeFields(nodeId) {
          const n0 = getNode(nodeId);
          if (!n0 || !els.typeFields) return;
          const t = asNodeType(n0.type);
          const defs = TYPE_FIELDS[t] || [];
          const data = ensureTypeData(n0, t);
          els.typeFields.innerHTML = "";
          if (!defs.length) {
            els.typeFields.innerHTML = `<div class="mini muted">Aucun champ sp\xE9cifique pour ce type.</div>`;
            return;
          }
          const title = document.createElement("div");
          title.className = "mini";
          title.style.marginTop = "8px";
          title.style.opacity = "0.85";
          title.textContent = "Champs sp\xE9cifiques";
          els.typeFields.appendChild(title);
          for (const def of defs) {
            const row = document.createElement("div");
            row.className = "field";
            const label = document.createElement("label");
            label.htmlFor = `tf_${def.key}`;
            label.textContent = def.label;
            let input;
            if (def.kind === "select") {
              const sel = document.createElement("select");
              sel.id = `tf_${def.key}`;
              sel.className = "input";
              for (const o of def.options || []) {
                const opt = document.createElement("option");
                opt.value = o.value;
                opt.textContent = o.label;
                sel.appendChild(opt);
              }
              sel.value = String(data[def.key] ?? "");
              sel.addEventListener("change", () => {
                data[def.key] = sel.value;
                Store.save();
              });
              input = sel;
            } else if (def.kind === "checkbox") {
              const cb = document.createElement("input");
              cb.id = `tf_${def.key}`;
              cb.type = "checkbox";
              cb.checked = Boolean(data[def.key]);
              cb.addEventListener("change", () => {
                data[def.key] = cb.checked;
                Store.save();
              });
              input = cb;
            } else {
              const inp = document.createElement("input");
              inp.id = `tf_${def.key}`;
              inp.className = "input";
              inp.type = def.kind === "date" ? "date" : def.kind === "number" ? "number" : "text";
              if (def.placeholder) inp.placeholder = def.placeholder;
              if (def.min != null) inp.min = String(def.min);
              if (def.step != null) inp.step = String(def.step);
              const v = data[def.key];
              inp.value = v === null || v === void 0 ? "" : String(v);
              inp.addEventListener("change", () => {
                if (def.kind === "number") {
                  const raw = inp.value.trim();
                  if (!raw) data[def.key] = null;
                  else {
                    const num = Number(raw);
                    data[def.key] = Number.isFinite(num) ? num : null;
                  }
                } else if (def.kind === "date") {
                  const raw = inp.value.trim();
                  data[def.key] = raw ? raw : null;
                } else {
                  data[def.key] = inp.value;
                }
                Store.save();
              });
              input = inp;
            }
            row.appendChild(label);
            row.appendChild(input);
            els.typeFields.appendChild(row);
          }
        }
        function ensureTargetFilterUI() {
          if (!els.fTarget) return;
          const wrap = els.fTarget.parentElement;
          if (!wrap) return;
          if (document.getElementById("fTargetFilter")) return;
          const inp = document.createElement("input");
          inp.type = "text";
          inp.id = "fTargetFilter";
          inp.placeholder = "Filtrer les n\u0153uds\u2026";
          inp.autocomplete = "off";
          const label = wrap.querySelector("label");
          if (label && label.nextSibling) {
            wrap.insertBefore(inp, label.nextSibling);
          } else {
            wrap.insertBefore(inp, wrap.firstChild);
          }
          inp.addEventListener("input", () => {
            renderTargetOptions(modalNodeId, inp.value || "");
          });
          inp.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
              inp.value = "";
              renderTargetOptions(modalNodeId, "");
              els.fTarget?.focus();
            }
          });
        }
        function renderTargetOptions(currentId, filterText = "") {
          if (!els.fTarget) return;
          const prevSelected = els.fTarget.value;
          els.fTarget.innerHTML = "";
          const q = (filterText || "").trim().toLowerCase();
          let opts = Store.state.nodes.filter((n) => n.id !== (currentId || ""));
          if (q) {
            opts = opts.filter((n) => {
              const name = (n.name || "Sans nom").toLowerCase();
              const type = (TYPE_LABEL[String(n.type)] || String(n.type) || "").toLowerCase();
              return name.includes(q) || type.includes(q);
            });
          }
          if (!opts.length) {
            const o = document.createElement("option");
            o.value = "";
            o.textContent = q ? "Aucun r\xE9sultat" : "Aucun autre n\u0153ud";
            els.fTarget.appendChild(o);
            els.fTarget.disabled = true;
            return;
          }
          els.fTarget.disabled = false;
          opts.sort((a, b) => {
            const na = (a.name || "").toLowerCase();
            const nb = (b.name || "").toLowerCase();
            return na.localeCompare(nb, "fr");
          });
          for (const n of opts) {
            const o = document.createElement("option");
            o.value = n.id;
            o.textContent = `${n.name || "Sans nom"} \u2014 ${TYPE_LABEL[String(n.type)] || String(n.type)}`;
            els.fTarget.appendChild(o);
          }
          if (prevSelected && getNode(prevSelected)) {
            const stillExists = Array.from(els.fTarget.options).some((o) => o.value === prevSelected);
            if (stillExists) els.fTarget.value = prevSelected;
          }
        }
        function resetTargetFilter() {
          const inp = document.getElementById("fTargetFilter");
          if (inp) inp.value = "";
        }
        function renderLinksTable(nodeId) {
          const n = getNode(nodeId);
          if (!els.linksTable) return;
          els.linksTable.innerHTML = "";
          if (!n) return;
          const links = n.links || [];
          if (!links.length) {
            els.linksTable.innerHTML = `<div class="mini muted">Aucun lien pour le moment.</div>`;
            return;
          }
          for (const [idx, l] of links.entries()) {
            const t = getNode(l.targetId);
            const chip = document.createElement("div");
            chip.className = "link-chip";
            chip.innerHTML = `
        <div class="txt">
          <div class="top">${Utils.escapeHtml(l.relation)}</div>
          <div class="bot">\u2192 ${Utils.escapeHtml(t?.name || "Cible inconnue")} (${Utils.escapeHtml(
              TYPE_LABEL[String(t?.type || "")] || String(t?.type || "\u2014")
            )})</div>
        </div>
      `;
            const actions = document.createElement("div");
            actions.className = "row";
            actions.style.gap = "8px";
            actions.style.flex = "0 0 auto";
            const btnGo = document.createElement("button");
            btnGo.className = "btn small";
            btnGo.textContent = "Aller";
            btnGo.addEventListener("click", () => {
              if (t) {
                Store.state.selectedId = t.id;
                window.WB?.Sidebar?.focusNode?.(t.id);
                Store.save();
                Renderer.draw();
                Modal.open(t.id);
              }
            });
            const btnRm = document.createElement("button");
            btnRm.className = "btn small danger";
            btnRm.textContent = "Retirer";
            btnRm.addEventListener("click", () => {
              const nn = getNode(nodeId);
              if (!nn) return;
              nn.links.splice(idx, 1);
              Store.cleanup();
              Store.rebuildCatalog();
              Store.save();
              renderSuggestions();
              renderLinksTable(nodeId);
              window.WB?.Sidebar?.render?.();
              toast("Lien retir\xE9.");
            });
            actions.appendChild(btnGo);
            actions.appendChild(btnRm);
            chip.appendChild(actions);
            els.linksTable.appendChild(chip);
          }
        }
        function clearInspector() {
          modalNodeId = null;
          stagedImage = null;
          if (els.modalTitle) els.modalTitle.textContent = "S\xE9lectionne un n\u0153ud";
          if (els.modalTypeBadge) els.modalTypeBadge.textContent = "\u2014";
          if (els.fName) els.fName.value = "";
          if (els.fDesc) els.fDesc.value = "";
          if (els.fTags) els.fTags.value = "";
          if (els.fRef) els.fRef.value = "";
          if (els.fImgUrl) els.fImgUrl.value = "";
          if (els.fRel) els.fRel.value = "";
          resetTargetFilter();
          if (els.fTarget) {
            els.fTarget.innerHTML = "";
            els.fTarget.disabled = true;
          }
          if (els.linksTable) {
            els.linksTable.innerHTML = `<div class="mini muted">Aucun n\u0153ud s\xE9lectionn\xE9.</div>`;
          }
          if (els.typeFields) els.typeFields.innerHTML = "";
          renderImagePreview(null);
          if (els.fImg) els.fImg.value = "";
        }
        Modal.open = (nodeId) => {
          const n0 = getNode(nodeId);
          if (!n0) return;
          const n = asExt(n0);
          modalNodeId = nodeId;
          stagedImage = null;
          if (els.modalTitle) els.modalTitle.textContent = n.name || "Sans nom";
          if (els.modalTypeBadge) els.modalTypeBadge.textContent = TYPE_LABEL[String(n.type)] || String(n.type);
          if (els.fType) els.fType.value = String(n.type);
          if (els.fName) els.fName.value = n.name || "";
          if (els.fDesc) els.fDesc.value = n.description || "";
          if (els.fTags) els.fTags.value = (n.tags || []).join(", ");
          if (els.fRef) els.fRef.value = (n.reference || "").slice(0, 100);
          if (els.fImgUrl) {
            const img = (n.image || "").trim();
            const isUrl = /^https?:\/\//i.test(img) || /^data:image\//i.test(img);
            els.fImgUrl.value = isUrl ? img : "";
          }
          ensureTypeFieldsUI();
          renderTypeFields(nodeId);
          renderSuggestions();
          renderImagePreview(n.image);
          ensureTargetFilterUI();
          resetTargetFilter();
          renderTargetOptions(nodeId, "");
          renderLinksTable(nodeId);
        };
        Modal.close = () => {
          const panel = document.getElementById("inspector");
          if (panel) panel.classList.toggle("is-collapsed");
        };
        Modal.init = () => {
          els.modalClose = document.getElementById("modalClose");
          els.modalTitle = document.getElementById("modalTitle");
          els.modalTypeBadge = document.getElementById("modalTypeBadge");
          els.fType = document.getElementById("fType");
          els.fName = document.getElementById("fName");
          els.fDesc = document.getElementById("fDesc");
          els.fTags = document.getElementById("fTags");
          els.fImg = document.getElementById("fImg");
          els.imgPreview = document.getElementById("imgPreview");
          els.fRel = document.getElementById("fRel");
          els.fTarget = document.getElementById("fTarget");
          els.btnAddLink = document.getElementById("btnAddLink");
          els.linksTable = document.getElementById("linksTable");
          els.btnSave = document.getElementById("btnSave");
          els.btnDelete = document.getElementById("btnDelete");
          els.btnFocus = document.getElementById("btnFocus");
          els.btnDuplicate = document.getElementById("btnDuplicate");
          if (els.fType) {
            const wanted = [
              { value: "initial", label: "Initial" },
              { value: "event", label: "\xC9v\xE9nement" },
              { value: "character", label: "Personnage" },
              { value: "place", label: "Lieu" },
              { value: "faction", label: "Faction" },
              { value: "item", label: "Objet" },
              { value: "creature", label: "Cr\xE9ature" },
              { value: "ressource", label: "Ressource" }
            ];
            for (const w2 of wanted) {
              if (!els.fType.querySelector(`option[value="${w2.value}"]`)) {
                const opt = document.createElement("option");
                opt.value = w2.value;
                opt.textContent = w2.label;
                els.fType.appendChild(opt);
              }
            }
          }
          ensureTargetFilterUI();
          ensureReferenceUI();
          ensureTypeFieldsUI();
          ensureImageUrlUI();
          els.modalClose?.addEventListener("click", () => Modal.close());
          document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") Modal.close();
          });
          els.fType?.addEventListener("change", () => {
            const n0 = getNode(modalNodeId);
            if (!n0 || !els.fType) return;
            n0.type = els.fType.value;
            if (els.modalTypeBadge) els.modalTypeBadge.textContent = TYPE_LABEL[String(n0.type)] || String(n0.type);
            ensureTypeData(n0, asNodeType(n0.type));
            renderTypeFields(modalNodeId);
            Store.save();
          });
          els.fImg?.addEventListener("change", async () => {
            if (!els.fImg) return;
            const file = els.fImg.files && els.fImg.files[0];
            if (file) {
              stagedImage = await Utils.fileToBase64(file);
              renderImagePreview(stagedImage);
            }
          });
          els.btnAddLink?.addEventListener("click", () => {
            const n = getNode(modalNodeId);
            if (!n) return toast("Aucun n\u0153ud s\xE9lectionn\xE9.");
            const rel = Utils.normalizeSpaces(els.fRel?.value || "");
            const tid = els.fTarget?.value || "";
            if (!rel) return toast("Relation vide.");
            if (!tid || !getNode(tid)) return toast("Cible introuvable.");
            n.links = n.links || [];
            n.links.push({ targetId: tid, relation: rel });
            Store.ensureCatalog();
            Store.bumpCatalog(Store.state.catalog.relations, rel);
            if (els.fRel) els.fRel.value = "";
            const q = document.getElementById("fTargetFilter")?.value || "";
            renderTargetOptions(modalNodeId, q);
            Store.cleanup();
            Store.rebuildCatalog();
            Store.save();
            renderSuggestions();
            renderLinksTable(modalNodeId);
            window.WB?.Sidebar?.render?.();
            toast("Lien ajout\xE9.");
          });
          els.btnSave?.addEventListener("click", () => {
            const n0 = getNode(modalNodeId);
            if (!n0) return toast("Aucun n\u0153ud s\xE9lectionn\xE9.");
            const n = asExt(n0);
            if (els.fType) n.type = els.fType.value;
            n.name = Utils.normalizeSpaces(els.fName?.value || "");
            n.description = (els.fDesc?.value || "").trim();
            n.tags = Utils.normTags(els.fTags?.value || "");
            if (els.fRef) n.reference = (els.fRef.value || "").slice(0, 100) || "";
            const urlRaw = (els.fImgUrl?.value || "").trim();
            const urlLooksOk = /^https?:\/\//i.test(urlRaw) || /^data:image\//i.test(urlRaw);
            if (stagedImage !== null) n.image = stagedImage;
            else if (urlLooksOk) n.image = urlRaw;
            ensureTypeData(n, asNodeType(n.type));
            Store.ensureCatalog();
            for (const t of n.tags) Store.bumpCatalog(Store.state.catalog.tags, t);
            Store.cleanup();
            Store.rebuildCatalog();
            Store.save();
            renderSuggestions();
            const q = document.getElementById("fTargetFilter")?.value || "";
            renderTargetOptions(modalNodeId, q);
            renderLinksTable(modalNodeId);
            window.WB?.Sidebar?.render?.();
            toast("N\u0153ud enregistr\xE9.");
          });
          els.btnDelete?.addEventListener("click", () => {
            const n = getNode(modalNodeId);
            if (!n) return toast("Aucun n\u0153ud s\xE9lectionn\xE9.");
            const id = n.id;
            Store.state.nodes = Store.state.nodes.filter((x) => x.id !== id);
            for (const other of Store.state.nodes) {
              other.links = (other.links || []).filter((l) => l.targetId !== id);
            }
            if (Store.state.selectedId === id) Store.state.selectedId = Store.state.nodes[0]?.id || null;
            Store.cleanup();
            Store.rebuildCatalog();
            Store.save();
            window.WB?.Sidebar?.render?.();
            toast("N\u0153ud supprim\xE9.");
            if (Store.state.selectedId) Modal.open(Store.state.selectedId);
            else clearInspector();
          });
          els.btnDuplicate?.addEventListener("click", () => {
            const n = getNode(modalNodeId);
            if (!n) return toast("Aucun n\u0153ud s\xE9lectionn\xE9.");
            const copy = JSON.parse(JSON.stringify(n));
            copy.id = Utils.uid();
            copy.name = copy.name ? `${copy.name} (copie)` : "Copie";
            copy.position = { x: n.position.x + 40, y: n.position.y + 40 };
            Store.state.nodes.push(copy);
            Store.state.selectedId = copy.id;
            Store.cleanup();
            Store.rebuildCatalog();
            Store.save();
            window.WB?.Sidebar?.render?.();
            window.WB?.Sidebar?.focusNode?.(copy.id);
            Modal.open(copy.id);
            toast("N\u0153ud dupliqu\xE9.");
          });
          els.btnFocus?.addEventListener("click", () => {
            const n = getNode(modalNodeId);
            if (!n) return toast("Aucun n\u0153ud s\xE9lectionn\xE9.");
            window.WB?.Sidebar?.focusNode?.(n.id);
            Store.save();
            Renderer.draw();
            toast("Centr\xE9.");
          });
          clearInspector();
        };
        window.WB = window.WB || {};
        window.WB.Modal = Modal;
      })();
    }
  });

  // ts/sidebar.ts
  var require_sidebar = __commonJS({
    "ts/sidebar.ts"() {
      (() => {
        const Utils = window.WB?.Utils;
        const Store = window.WB?.Store;
        const Filters = window.WB?.Filters;
        const Renderer = window.WB?.Renderer;
        if (!Utils || !Store || !Filters || !Renderer) {
          throw new Error("D\xE9pendances manquantes (Utils/Store/Filters/Renderer).");
        }
        const TYPE_LABEL = {
          initial: "Initial",
          event: "\xC9v\xE9nement",
          character: "Personnage",
          item: "Objet",
          creature: "Cr\xE9ature",
          place: "Lieu",
          faction: "Faction",
          ressource: "Ressource"
        };
        const Sidebar = {
          toast: () => void 0,
          focusNode: () => void 0,
          render: () => void 0,
          init: () => void 0
        };
        let toastEl = null;
        let toastT = null;
        function getNode(id) {
          return Store.state.nodes.find((n) => n.id === id) || null;
        }
        Sidebar.toast = (msg) => {
          if (!toastEl) return;
          toastEl.textContent = msg;
          toastEl.classList.add("show");
          if (toastT) window.clearTimeout(toastT);
          toastT = window.setTimeout(() => toastEl?.classList.remove("show"), 1600);
        };
        Sidebar.focusNode = (id) => {
          const n = getNode(id);
          if (!n || !Renderer.canvas) return;
          const rect = Renderer.canvas.getBoundingClientRect();
          const cx = rect.width / 2;
          const cy = rect.height / 2;
          Store.state.view.x = n.position.x - cx / Store.state.view.z;
          Store.state.view.y = n.position.y - cy / Store.state.view.z;
        };
        function renderSuggestions() {
          const tagsDl = document.getElementById("tagsDatalist");
          const relDl = document.getElementById("relationsDatalist");
          if (!tagsDl || !relDl) return;
          const tags = Store.getTopKeys(Store.state.catalog.tags, 120);
          const rels = Store.getTopKeys(Store.state.catalog.relations, 120);
          tagsDl.innerHTML = tags.map((t) => `<option value="${Utils.escapeHtml(t)}"></option>`).join("");
          relDl.innerHTML = rels.map((r) => `<option value="${Utils.escapeHtml(r)}"></option>`).join("");
        }
        function ensureTypeFilterOptions() {
          const typeFilter = document.getElementById("typeFilter");
          if (!typeFilter) return;
          const wanted = [
            { value: "initial", label: "Initial" },
            { value: "event", label: "\xC9v\xE9nement" },
            { value: "character", label: "Personnage" },
            { value: "place", label: "Lieu" },
            { value: "faction", label: "Faction" },
            { value: "item", label: "Objet" },
            { value: "creature", label: "Cr\xE9ature" },
            { value: "ressource", label: "Ressource" }
          ];
          for (const w2 of wanted) {
            if (!typeFilter.querySelector(`option[value="${w2.value}"]`)) {
              const opt = document.createElement("option");
              opt.value = w2.value;
              opt.textContent = w2.label;
              typeFilter.appendChild(opt);
            }
          }
        }
        function renderProjects() {
          const listEl = document.getElementById("projectsList");
          const activeBadge = document.getElementById("activeProjectBadge");
          if (!listEl) return;
          const activeId = Store.projects?.getActiveId?.() || null;
          const metas = Store.projects?.list?.() || [];
          if (activeBadge) {
            const active = metas.find((m) => m.id === activeId);
            activeBadge.textContent = active ? active.name : "\u2014";
          }
          listEl.innerHTML = "";
          for (const p of metas) {
            const card = document.createElement("div");
            card.className = "projectCard";
            const name = Utils.escapeHtml(p.name || p.id);
            card.innerHTML = `
        <div class="projectTitle">${name}</div>
        <div class="projectMeta">${Utils.escapeHtml(p.id)}</div>
      `;
            card.addEventListener("click", () => {
              if (p.id === activeId) return;
              try {
                Store.projects.switchTo(p.id);
                Sidebar.render();
                Sidebar.toast(`Projet charg\xE9 : ${name}`);
                window.WBPhysics?.kick?.(160);
                if (Store.state.selectedId && window.WB?.Modal?.open) {
                  window.WB.Modal.open(Store.state.selectedId);
                }
              } catch {
                Sidebar.toast("Erreur lors du chargement du projet.");
              }
            });
            listEl.appendChild(card);
          }
        }
        function exportJsonWithName() {
          const name = window.prompt("Nom de fichier (sans extension) ?", "worldbuilding");
          if (!name) return;
          Store.exportJSON(`${name}.json`);
          Sidebar.toast("Export JSON g\xE9n\xE9r\xE9.");
        }
        function resetAllStorage() {
          Store.resetAllStorage?.();
        }
        Sidebar.render = () => {
          Store.cleanup();
          Store.rebuildCatalog();
          renderSuggestions();
          ensureTypeFilterOptions();
          renderProjects();
          const listEl = document.getElementById("nodeList");
          const stats = document.getElementById("statsBadge");
          if (!listEl || !stats) return;
          const f = Filters.getActive();
          const filtered = Store.state.nodes.filter((n) => Filters.nodeMatches(n, f)).sort((a, b) => {
            const na = (a.name || "").toLowerCase();
            const nb = (b.name || "").toLowerCase();
            return na.localeCompare(nb, "fr");
          });
          stats.textContent = `${Store.state.nodes.length} n\u0153ud${Store.state.nodes.length > 1 ? "s" : ""}`;
          listEl.innerHTML = "";
          for (const n of filtered) {
            const el = document.createElement("div");
            el.className = "item";
            const thumb = document.createElement("div");
            thumb.className = "thumb";
            if (n.image) {
              const img = document.createElement("img");
              img.src = n.image;
              img.alt = "";
              thumb.appendChild(img);
            } else {
              thumb.innerHTML = `<span class="muted">\u2022</span>`;
            }
            const meta = document.createElement("div");
            meta.className = "meta";
            meta.innerHTML = `
        <div class="name">${Utils.escapeHtml(n.name || "Sans nom")}</div>
        <div class="sub">${Utils.escapeHtml(TYPE_LABEL[String(n.type)] || String(n.type))} \xB7 ${(n.tags || []).slice(0, 3).join(", ")}</div>
      `;
            const pill = document.createElement("div");
            pill.className = "pill";
            pill.textContent = `${n.links?.length || 0} lien(s)`;
            el.appendChild(thumb);
            el.appendChild(meta);
            el.appendChild(pill);
            el.addEventListener("click", () => {
              Store.state.selectedId = n.id;
              Sidebar.focusNode(n.id);
              Store.save();
              Renderer.draw();
              window.WB?.Modal?.open?.(n.id);
              Sidebar.toast(`S\xE9lection : ${n.name || "Sans nom"}`);
            });
            el.addEventListener("dblclick", () => {
              Store.state.selectedId = n.id;
              Store.save();
              window.WB?.Modal?.open?.(n.id);
            });
            listEl.appendChild(el);
          }
          Renderer.draw();
        };
        Sidebar.init = () => {
          toastEl = document.getElementById("toast");
          document.getElementById("searchInput")?.addEventListener("input", Sidebar.render);
          document.getElementById("typeFilter")?.addEventListener("change", Sidebar.render);
          document.getElementById("tagFilter")?.addEventListener("input", Sidebar.render);
          ensureTypeFilterOptions();
          const btnProjectNew = document.getElementById("btnProjectNew");
          const btnProjectRename = document.getElementById("btnProjectRename");
          const btnProjectDelete = document.getElementById("btnProjectDelete");
          btnProjectNew?.addEventListener("click", () => {
            const name = window.prompt("Nom du projet ?", "Nouveau projet");
            if (!name) return;
            Store.projects.create(name);
            Sidebar.render();
            Sidebar.toast("Projet cr\xE9\xE9.");
            window.WBPhysics?.kick?.(180);
            if (Store.state.selectedId) window.WB?.Modal?.open?.(Store.state.selectedId);
          });
          btnProjectRename?.addEventListener("click", () => {
            const id = Store.projects.getActiveId();
            if (!id) return;
            const meta = Store.projects.getActiveMeta();
            const current = meta?.name || "Projet";
            const name = window.prompt("Nouveau nom du projet :", current);
            if (!name) return;
            Store.projects.rename(id, name);
            Sidebar.render();
            Sidebar.toast("Projet renomm\xE9.");
          });
          btnProjectDelete?.addEventListener("click", () => {
            const id = Store.projects.getActiveId();
            if (!id) return;
            const meta = Store.projects.getActiveMeta();
            const name = meta?.name || "ce projet";
            if (!window.confirm(`Supprimer ${name} ?
Cette action est irr\xE9versible.`)) return;
            Store.projects.remove(id);
            Sidebar.render();
            Sidebar.toast("Projet supprim\xE9.");
            window.WBPhysics?.kick?.(180);
            if (Store.state.selectedId) window.WB?.Modal?.open?.(Store.state.selectedId);
          });
          const btnNew = document.getElementById("btnNew");
          const btnExport = document.getElementById("btnExport");
          const btnImport = document.getElementById("btnImport");
          const btnReset = document.getElementById("btnReset");
          if (btnNew && btnNew.parentElement) {
            const btnMap = document.createElement("button");
            btnMap.id = "btnMap";
            btnMap.textContent = "Carte";
            btnMap.addEventListener("click", () => {
              if (!window.WBMapWindow || typeof window.WBMapWindow.open !== "function") {
                Sidebar.toast("WBMapWindow non charg\xE9 (script manquant).");
                return;
              }
              const pid = Store.projects?.getActiveId?.() || Store.activeProjectId || "default";
              const meta = Store.projects?.getActiveMeta?.();
              const pname = meta?.name || "Projet";
              window.WBMapWindow.open({
                projectId: pid,
                projectName: pname,
                mapUrl: "./map/Map_Interactive.html"
              });
            });
            btnNew.parentElement.insertBefore(btnMap, btnNew);
          }
          btnNew?.addEventListener("click", () => {
            const canvas = Renderer.canvas;
            if (!canvas) return;
            const rect = canvas.getBoundingClientRect();
            const center = Renderer.screenToWorld(rect.width / 2, rect.height / 2);
            const n = {
              id: Utils.uid(),
              type: "character",
              name: "Nouveau n\u0153ud",
              description: "",
              tags: [],
              image: null,
              position: { x: center.x, y: center.y },
              links: []
            };
            Store.state.nodes.push(n);
            Store.state.selectedId = n.id;
            Store.cleanup();
            Store.rebuildCatalog();
            Store.save();
            Sidebar.render();
            window.WB?.Modal?.open?.(n.id);
            Sidebar.toast("N\u0153ud cr\xE9\xE9.");
            window.WBPhysics?.kick?.(140);
          });
          btnExport?.addEventListener("click", () => exportJsonWithName());
          const importFile = document.getElementById("importFile");
          btnImport?.addEventListener("click", () => {
            if (importFile) importFile.value = "";
            importFile?.click();
          });
          btnReset?.addEventListener("click", () => {
            if (!window.confirm("R\xE9initialiser TOUTES les donn\xE9es (tous projets) ?")) return;
            resetAllStorage();
            Store.load();
            Sidebar.render();
            Sidebar.toast("R\xE9initialis\xE9.");
            window.WBPhysics?.kick?.(160);
            if (Store.state.selectedId) window.WB?.Modal?.open?.(Store.state.selectedId);
          });
          importFile?.addEventListener("change", async () => {
            const file = importFile.files && importFile.files[0];
            if (!file) return;
            try {
              const text = await file.text();
              const allowedTypes = {
                initial: 1,
                event: 1,
                character: 1,
                item: 1,
                creature: 1,
                place: 1,
                faction: 1,
                ressource: 1
              };
              Store.importJSON(text, allowedTypes);
              Sidebar.render();
              Sidebar.toast("Import termin\xE9.");
              window.WBPhysics?.kick?.(160);
              if (Store.state.selectedId) window.WB?.Modal?.open?.(Store.state.selectedId);
            } catch (err) {
              const msg = err instanceof Error ? err.message : "erreur";
              Sidebar.toast(`Import impossible : ${msg}`);
            }
          });
        };
        window.WB = window.WB || {};
        window.WB.Sidebar = Sidebar;
      })();
    }
  });

  // ts/main.ts
  var require_main = __commonJS({
    "ts/main.ts"() {
      (() => {
        const Store = window.WB?.Store;
        const Renderer = window.WB?.Renderer;
        const Interaction = window.WB?.Interaction;
        const Modal = window.WB?.Modal;
        const Sidebar = window.WB?.Sidebar;
        if (!Store || !Renderer || !Interaction || !Modal || !Sidebar) {
          throw new Error("D\xE9pendances manquantes (Store/Renderer/Interaction/Modal/Sidebar).");
        }
        Store.load();
        Renderer.init();
        Modal.init();
        Sidebar.init();
        Interaction.init();
        Sidebar.render();
        let lastT = performance.now();
        function loop(t) {
          const dt = Math.min(0.033, (t - lastT) / 1e3);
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
              dragMaxForce: 3e4
            });
            Renderer.draw();
          }
          requestAnimationFrame(loop);
        }
        requestAnimationFrame(loop);
      })();
    }
  });

  // entry.ts
  var require_entry = __commonJS({
    "entry.ts"() {
      init_data();
      var import_physics = __toESM(require_physics());
      var import_utils = __toESM(require_utils());
      var import_store = __toESM(require_store());
      var import_filters = __toESM(require_filters());
      var import_renderer = __toESM(require_renderer());
      var import_interaction = __toESM(require_interaction());
      var import_modal = __toESM(require_modal());
      var import_sidebar = __toESM(require_sidebar());
      var import_main = __toESM(require_main());
    }
  });
  require_entry();
})();
