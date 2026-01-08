// sidebar.ts
((): void => {
  const Utils = window.WB?.Utils;
  const Store = window.WB?.Store;
  const Filters = window.WB?.Filters;
  const Renderer = window.WB?.Renderer;

  if (!Utils || !Store || !Filters || !Renderer) {
    throw new Error("Dépendances manquantes (Utils/Store/Filters/Renderer).");
  }

  type NodeType = "initial" | "event" | "character" | "place" | "faction" | "item" | "creature" | "ressource";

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

  const Sidebar: WBSidebarAPI = {
    toast: () => undefined,
    focusNode: () => undefined,
    render: () => undefined,
    init: () => undefined,
  };

  let toastEl: HTMLElement | null = null;
  let toastT: number | null = null;

  function getNode(id: string): WBNode | null {
    return Store.state.nodes.find((n) => n.id === id) || null;
  }

  Sidebar.toast = (msg: string): void => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    if (toastT) window.clearTimeout(toastT);
    toastT = window.setTimeout(() => toastEl?.classList.remove("show"), 1600);
  };

  Sidebar.focusNode = (id: string): void => {
    const n = getNode(id);
    if (!n || !Renderer.canvas) return;
    const rect = Renderer.canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    Store.state.view.x = n.position.x - cx / Store.state.view.z;
    Store.state.view.y = n.position.y - cy / Store.state.view.z;
  };

  function renderSuggestions(): void {
    const tagsDl = document.getElementById("tagsDatalist") as HTMLDataListElement | null;
    const relDl = document.getElementById("relationsDatalist") as HTMLDataListElement | null;
    if (!tagsDl || !relDl) return;

    const tags = Store.getTopKeys(Store.state.catalog.tags, 120);
    const rels = Store.getTopKeys(Store.state.catalog.relations, 120);

    tagsDl.innerHTML = tags.map((t) => `<option value="${Utils.escapeHtml(t)}"></option>`).join("");
    relDl.innerHTML = rels.map((r) => `<option value="${Utils.escapeHtml(r)}"></option>`).join("");
  }

  function ensureTypeFilterOptions(): void {
    const typeFilter = document.getElementById("typeFilter") as HTMLSelectElement | null;
    if (!typeFilter) return;

    const wanted: Array<{ value: NodeType; label: string }> = [
      { value: "initial", label: "Initial" },
      { value: "event", label: "Événement" },
      { value: "character", label: "Personnage" },
      { value: "place", label: "Lieu" },
      { value: "faction", label: "Faction" },
      { value: "item", label: "Objet" },
      { value: "creature", label: "Créature" },
      { value: "ressource", label: "Ressource" },
    ];

    for (const w of wanted) {
      if (!typeFilter.querySelector(`option[value="${w.value}"]`)) {
        const opt = document.createElement("option");
        opt.value = w.value;
        opt.textContent = w.label;
        typeFilter.appendChild(opt);
      }
    }
  }

  function renderProjects(): void {
    const listEl = document.getElementById("projectsList");
    const activeBadge = document.getElementById("activeProjectBadge");
    if (!listEl) return;

    const activeId = Store.projects?.getActiveId?.() || null;
    const metas = Store.projects?.list?.() || [];

    if (activeBadge) {
      const active = metas.find((m) => m.id === activeId);
      activeBadge.textContent = active ? active.name : "—";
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
          Sidebar.toast(`Projet chargé : ${name}`);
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

  function exportJsonWithName(): void {
    const name = window.prompt("Nom de fichier (sans extension) ?", "worldbuilding");
    if (!name) return;
    Store.exportJSON(`${name}.json`);
    Sidebar.toast("Export JSON généré.");
  }

  function resetAllStorage(): void {
    Store.resetAllStorage?.();
  }

  Sidebar.render = (): void => {
    Store.cleanup();
    Store.rebuildCatalog();
    renderSuggestions();
    ensureTypeFilterOptions();
    renderProjects();

    const listEl = document.getElementById("nodeList");
    const stats = document.getElementById("statsBadge");

    if (!listEl || !stats) return;

    const f = Filters.getActive();
    const filtered = Store.state.nodes
      .filter((n) => Filters.nodeMatches(n, f))
      .sort((a, b) => {
        const na = (a.name || "").toLowerCase();
        const nb = (b.name || "").toLowerCase();
        return na.localeCompare(nb, "fr");
      });

    stats.textContent = `${Store.state.nodes.length} nœud${Store.state.nodes.length > 1 ? "s" : ""}`;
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
        thumb.innerHTML = `<span class="muted">•</span>`;
      }

      const meta = document.createElement("div");
      meta.className = "meta";
      meta.innerHTML = `
        <div class="name">${Utils.escapeHtml(n.name || "Sans nom")}</div>
        <div class="sub">${Utils.escapeHtml(TYPE_LABEL[String(n.type)] || String(n.type))} · ${(n.tags || [])
          .slice(0, 3)
          .join(", ")}</div>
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
        Sidebar.toast(`Sélection : ${n.name || "Sans nom"}`);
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

  Sidebar.init = (): void => {
    toastEl = document.getElementById("toast");

    (document.getElementById("searchInput") as HTMLInputElement | null)?.addEventListener("input", Sidebar.render);
    (document.getElementById("typeFilter") as HTMLSelectElement | null)?.addEventListener("change", Sidebar.render);
    (document.getElementById("tagFilter") as HTMLInputElement | null)?.addEventListener("input", Sidebar.render);

    ensureTypeFilterOptions();

    const btnProjectNew = document.getElementById("btnProjectNew");
    const btnProjectRename = document.getElementById("btnProjectRename");
    const btnProjectDelete = document.getElementById("btnProjectDelete");

    btnProjectNew?.addEventListener("click", () => {
      const name = window.prompt("Nom du projet ?", "Nouveau projet");
      if (!name) return;
      Store.projects.create(name);
      Sidebar.render();
      Sidebar.toast("Projet créé.");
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
      Sidebar.toast("Projet renommé.");
    });

    btnProjectDelete?.addEventListener("click", () => {
      const id = Store.projects.getActiveId();
      if (!id) return;
      const meta = Store.projects.getActiveMeta();
      const name = meta?.name || "ce projet";

      if (!window.confirm(`Supprimer ${name} ?\nCette action est irréversible.`)) return;

      Store.projects.remove(id);
      Sidebar.render();
      Sidebar.toast("Projet supprimé.");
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
          Sidebar.toast("WBMapWindow non chargé (script manquant).");
          return;
        }

        const pid = Store.projects?.getActiveId?.() || Store.activeProjectId || "default";
        const meta = Store.projects?.getActiveMeta?.();
        const pname = meta?.name || "Projet";

        window.WBMapWindow.open({
          projectId: pid,
          projectName: pname,
          mapUrl: "./map/Map_Interactive.html",
        });
      });

      btnNew.parentElement.insertBefore(btnMap, btnNew);
    }

    btnNew?.addEventListener("click", () => {
      const canvas = Renderer.canvas;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const center = Renderer.screenToWorld(rect.width / 2, rect.height / 2);

      const n: WBNode = {
        id: Utils.uid(),
        type: "character",
        name: "Nouveau nœud",
        description: "",
        tags: [],
        image: null,
        position: { x: center.x, y: center.y },
        links: [],
      };

      Store.state.nodes.push(n);
      Store.state.selectedId = n.id;

      Store.cleanup();
      Store.rebuildCatalog();
      Store.save();

      Sidebar.render();
      window.WB?.Modal?.open?.(n.id);
      Sidebar.toast("Nœud créé.");
      window.WBPhysics?.kick?.(140);
    });

    btnExport?.addEventListener("click", () => exportJsonWithName());

    const importFile = document.getElementById("importFile") as HTMLInputElement | null;
    btnImport?.addEventListener("click", () => {
      if (importFile) importFile.value = "";
      importFile?.click();
    });

    btnReset?.addEventListener("click", () => {
      if (!window.confirm("Réinitialiser TOUTES les données (tous projets) ?")) return;

      resetAllStorage();
      Store.load();
      Sidebar.render();
      Sidebar.toast("Réinitialisé.");
      window.WBPhysics?.kick?.(160);

      if (Store.state.selectedId) window.WB?.Modal?.open?.(Store.state.selectedId);
    });

    importFile?.addEventListener("change", async () => {
      const file = importFile.files && importFile.files[0];
      if (!file) return;

      try {
        const text = await file.text();

        const allowedTypes: Record<string, 1> = {
          initial: 1,
          event: 1,
          character: 1,
          item: 1,
          creature: 1,
          place: 1,
          faction: 1,
          ressource: 1,
        };

        Store.importJSON(text, allowedTypes);
        Sidebar.render();
        Sidebar.toast("Import terminé.");
        window.WBPhysics?.kick?.(160);

        if (Store.state.selectedId) window.WB?.Modal?.open?.(Store.state.selectedId);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "erreur";
        Sidebar.toast(`Import impossible : ${msg}`);
      }
    });
  };

  window.WB = window.WB || {};
  window.WB.Sidebar = Sidebar;
})();
