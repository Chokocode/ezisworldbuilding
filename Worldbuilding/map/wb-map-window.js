(function(){
  "use strict";

  // ✅ évite les doubles injections du fichier (source la plus fréquente des “multiples imports/sync”)
  if (window.WBMapWindow && window.WBMapWindow.__WB_MAP_WINDOW_SINGLETON__) {
    console.warn("WBMapWindow already loaded → abort duplicate load");
    return;
  }

  console.log("WBMapWindow v5 loaded (no-duplicates + debounce + image-safe)");

  const MSG_SRC_PARENT = "WB";
  const MSG_SRC_MAP = "WB_MAP";

  function uidFallback(){
    try { return crypto.randomUUID(); }
    catch { return String(Date.now()) + "-" + Math.random().toString(16).slice(2); }
  }
  function isObj(v){ return v && typeof v === "object" && !Array.isArray(v); }
  function hasFn(o,k){ return !!(o && typeof o[k] === "function"); }

  function getWB(){ return window.WB || null; }
  function getStore(){ return getWB()?.Store || null; }

  function normalizeText(Utils, s){
    if (!Utils) return String(s || "");
    return Utils.normalizeSpaces(String(s || ""));
  }

  function toast(txt){
    try{ window.WB?.Sidebar?.toast?.(txt); }catch{}
  }

  function ensureUIRefresh(){
    const WB = getWB();
    try{ WB?.Sidebar?.render?.(); }catch{}
    try{ WB?.Renderer?.draw?.(); }catch{}
    try{ window.WBPhysics?.kick?.(120); }catch{}
  }

  function createOverlayDom(){
    const overlay = document.createElement("div");
    overlay.className = "wbMapOverlay";

    const win = document.createElement("div");
    win.className = "wbMapWindow";

    const header = document.createElement("div");
    header.className = "wbMapHeader";

    const title = document.createElement("div");
    title.className = "wbMapTitle";
    title.textContent = "Éditeur de carte";

    const right = document.createElement("div");
    right.className = "wbMapHeaderRight";

    const btnSync = document.createElement("button");
    btnSync.className = "wbMapBtn";
    btnSync.type = "button";
    btnSync.textContent = "Synchroniser";

    const btnClose = document.createElement("button");
    btnClose.className = "wbMapBtn";
    btnClose.type = "button";
    btnClose.textContent = "Fermer";

    right.appendChild(btnSync);
    right.appendChild(btnClose);

    header.appendChild(title);
    header.appendChild(right);

    const iframe = document.createElement("iframe");
    iframe.className = "wbMapIframe";

    win.appendChild(header);
    win.appendChild(iframe);
    overlay.appendChild(win);

    return { overlay, title, btnClose, btnSync, iframe };
  }

  // Node Lieu minimal (name only) + marqueur stable meta.mapZoneId
  function makeMinimalPlaceNode(WB, zone){
    const Utils = WB?.Utils;
    const zoneId = zone?.id || null;
    return {
      id: (Utils?.uid ? Utils.uid() : uidFallback()),
      type: "place",
      name: normalizeText(Utils, zone?.name || "Lieu"),
      description: "",
      tags: [],
      image: null,
      position: { x: 0, y: 0 },
      links: [],
      meta: { mapZoneId: zoneId },
      // compat si ton code lisait ça à plat
      mapZoneId: zoneId
    };
  }

  // Si des zones n'ont pas d'id (legacy), on leur en attribue un et on le persiste côté map via loadData
  function ensureZonesHaveIds(iframe, payload){
    const zones = payload?.zones;
    if (!Array.isArray(zones) || zones.length === 0) return { zones, changed:false };

    let changed = false;
    for (let i=0;i<zones.length;i++){
      const z = zones[i];
      if (!z || typeof z !== "object") continue;
      if (!z.id){
        z.id = "legacy-" + i + "-" + uidFallback();
        changed = true;
      }
      if (!("nodeId" in z)) { z.nodeId = null; changed = true; }
    }

    if (changed && iframe?.contentWindow){
      iframe.contentWindow.postMessage({
        source: MSG_SRC_PARENT,
        type: "loadData",
        payload: {
          zones,
          metersPerPixel: payload?.metersPerPixel ?? null,
          distanceUnit: payload?.distanceUnit ?? "m",
          // ✅ si la map exporte aussi l’image, on la renvoie pour ne pas la “perdre”
          imageDataUrl: payload?.imageDataUrl ?? null
        }
      }, "*");
    }

    return { zones, changed };
  }

  function findNodeById(st, id){
    return st?.nodes?.find?.(n => n && n.id === id) || null;
  }

  function findNodeByZoneId(st, zoneId){
    if (!zoneId) return null;
    return st?.nodes?.find?.(n => n && ((n.meta && n.meta.mapZoneId === zoneId) || n.mapZoneId === zoneId)) || null;
  }

  // ✅ Idempotent: ne crée PAS si un node existe déjà pour la zone
  function syncAllZonesToWB_NO_DUPES(iframe, exportPayload){
    const Store = getStore();
    const WB = getWB();
    if (!Store || !WB) return null;

    const st = Store.state;
    if (!st || !Array.isArray(st.nodes)) return null;

    const fixed = ensureZonesHaveIds(iframe, exportPayload);
    const zones = fixed.zones;
    if (!Array.isArray(zones) || zones.length === 0) {
      return { createdCount:0, linkedCount:0, skippedCount:0, zonesCount:0, fixedIds: fixed.changed };
    }

    const before = st.nodes.length;

    let createdCount = 0;
    let linkedCount  = 0;
    let skippedCount = 0;

    for (const z of zones){
      if (!z || !z.id) continue;

      // 1) si zone.nodeId existe ET node existe -> skip
      if (z.nodeId){
        const existingById = findNodeById(st, z.nodeId);
        if (existingById){
          skippedCount++;
          continue;
        }
        // node supprimé -> on nettoie
        z.nodeId = null;
      }

      // 2) si un node existe déjà pour cette zone -> relink
      const existingByZone = findNodeByZoneId(st, z.id);
      if (existingByZone){
        z.nodeId = existingByZone.id;
        linkedCount++;

        iframe?.contentWindow?.postMessage({
          source: MSG_SRC_PARENT,
          type: "linkZoneToNode",
          payload: { zoneId: z.id, nodeId: existingByZone.id }
        }, "*");

        continue;
      }

      // 3) sinon -> créer
      const node = makeMinimalPlaceNode(WB, z);
      st.nodes.push(node);
      createdCount++;

      z.nodeId = node.id;

      iframe?.contentWindow?.postMessage({
        source: MSG_SRC_PARENT,
        type: "linkZoneToNode",
        payload: { zoneId: z.id, nodeId: node.id }
      }, "*");
    }

    if (hasFn(Store, "cleanup")) Store.cleanup();
    if (hasFn(Store, "rebuildCatalog")) Store.rebuildCatalog();
    if (hasFn(Store, "save")) Store.save();

    const after = st.nodes.length;
    console.log(
      "[WBMapWindow v5] nodes before/after:", before, after,
      "created:", createdCount, "linked:", linkedCount, "skipped:", skippedCount,
      "fixedIds:", fixed.changed
    );

    ensureUIRefresh();

    return {
      createdCount,
      linkedCount,
      skippedCount,
      zonesCount: zones.length,
      fixedIds: fixed.changed
    };
  }

  const WBMapWindow = {
    __WB_MAP_WINDOW_SINGLETON__: true,

    _isOpen: false,
    _dom: null,

    open(opts = {}){
      if (this._isOpen) return;

      const Store = getStore();

      const projectId =
        opts.projectId ||
        Store?.projects?.getActiveId?.() ||
        Store?.activeProjectId ||
        "default";

      const projectName =
        opts.projectName ||
        Store?.projects?.getActiveMeta?.()?.name ||
        "Projet";

      const mapUrl = String(opts.mapUrl || "./map/Map_Interactive.html");
      const storagePrefix = `wb:${projectId}:map:`;

      const { overlay, title, btnClose, btnSync, iframe } = createOverlayDom();
      title.textContent = `Éditeur de carte — ${projectName}`;
      iframe.src = mapUrl;

      const close = () => this.close();
      const onKey = (e) => { if (e.key === "Escape") close(); };
      const onOverlayClick = (e) => { if (e.target === overlay) close(); };

      // ✅ anti-boucle: init une seule fois
      let didInit = false;

      // ✅ anti “import/sync multiple” :
      // - on ne traite exportData QUE si on l’a demandé (pendingExport)
      // - on ignore les exportData redondants pendant une sync (syncInProgress)
      let pendingExport = false;
      let syncInProgress = false;
      let lastExportRequestAt = 0;

      const setSyncUi = (busy) => {
        syncInProgress = !!busy;
        try { btnSync.disabled = !!busy; } catch {}
        try { btnSync.style.opacity = busy ? "0.6" : "1"; } catch {}
      };

      const requestExport = () => {
        if (!iframe?.contentWindow){
          toast("Map non prête.");
          return;
        }
        if (syncInProgress){
          toast("Synchronisation déjà en cours…");
          return;
        }

        pendingExport = true;
        lastExportRequestAt = Date.now();
        setSyncUi(true);
        toast("Synchronisation…");

        iframe.contentWindow.postMessage({
          source: MSG_SRC_PARENT,
          type: "requestExport",
          payload: {}
        }, "*");

        setTimeout(() => {
          if (pendingExport && lastExportRequestAt && (Date.now() - lastExportRequestAt >= 1500)){
            // timeout soft
            setSyncUi(false);
            pendingExport = false;
            toast("Pas de réponse exportData (voir console).");
            console.warn("[WBMapWindow v5] No exportData received after requestExport().");
          }
        }, 1500);
      };

      const onMessage = (e) => {
        const msg = e.data;
        if (!isObj(msg) || msg.source !== MSG_SRC_MAP) return;

        if (msg.type === "ready"){
          if (!didInit){
            didInit = true;
            iframe.contentWindow?.postMessage({
              source: MSG_SRC_PARENT,
              type: "init",
              payload: {
                storagePrefix,
                hideSidebar: false,
                hideTools: false,
                allowParentMessaging: true
              }
            }, "*");
          }
          // ✅ IMPORTANT : pas d’auto-sync à l’ouverture
          return;
        }

        if (msg.type === "exportData"){
          // ✅ si on n’a rien demandé → on ignore (évite les doublons)
          if (!pendingExport){
            console.warn("[WBMapWindow v5] exportData ignoré (pas demandé).");
            return;
          }

          // on consomme la demande
          pendingExport = false;
          lastExportRequestAt = 0;

          const zones = msg.payload?.zones;
          const count = Array.isArray(zones) ? zones.length : 0;

          if (count === 0){
            setSyncUi(false);
            toast("Aucune zone à synchroniser.");
            console.warn("[WBMapWindow v5] exportData reçu mais zones vide.", msg.payload);
            return;
          }

          // ✅ évite ré-entrée si l’iframe spamme exportData
          if (syncInProgress !== true) setSyncUi(true);

          try{
            const res = syncAllZonesToWB_NO_DUPES(iframe, msg.payload);

            if (res){
              toast(
                `Synchronisé : ${res.zonesCount} zone(s)` +
                ` • +${res.createdCount} nœud(s)` +
                (res.linkedCount ? ` • ${res.linkedCount} relié(s)` : "") +
                (res.skippedCount ? ` • ${res.skippedCount} déjà OK` : "") +
                (res.fixedIds ? " (ids réparés)" : "")
              );
            } else {
              toast(`Synchronisé : ${count} zone(s).`);
            }
          } finally {
            setSyncUi(false);
          }

          return;
        }
      };

      btnClose.addEventListener("click", close);
      btnSync.addEventListener("click", requestExport);

      document.addEventListener("keydown", onKey);
      overlay.addEventListener("mousedown", onOverlayClick);
      window.addEventListener("message", onMessage);

      document.body.appendChild(overlay);

      this._dom = { overlay, onKey, onOverlayClick, onMessage };
      this._isOpen = true;
    },

    close(){
      if (!this._isOpen) return;

      const d = this._dom;
      if (d){
        document.removeEventListener("keydown", d.onKey);
        d.overlay.removeEventListener("mousedown", d.onOverlayClick);
        window.removeEventListener("message", d.onMessage);
        d.overlay.remove();
      }
      this._dom = null;
      this._isOpen = false;
    }
  };

  window.WBMapWindow = WBMapWindow;
})();
