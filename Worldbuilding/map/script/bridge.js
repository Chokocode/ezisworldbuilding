/* =========================================================
   WB MAP BRIDGE (iframe <-> parent)
   ========================================================= */
(function(){
  const WB = window.WBMap;
  const CFG = WB.CONFIG;

  WB.postToParent = function(type, payload){
    if (!WB.allowParentMessaging) return;
    try{
      if (window.parent && window.parent !== window){
        window.parent.postMessage({ source: CFG.MSG_SRC_MAP, type, payload }, '*');
      }
    }catch{}
  };

  WB.sendReady = function(){
    WB.postToParent('ready', {
      zonesCount: Array.isArray(WB.zones) ? WB.zones.length : 0,
      metersPerPixel: WB.metersPerPixel,
      distanceUnit: WB.distanceUnit
    });
  };

  WB.sendExportToParent = function(){
    WB.postToParent('exportData', WB.Storage.exportAll());
  };

  window.addEventListener('message', (e) => {
    const msg = e.data;
    if (!WB.isObj(msg) || msg.source !== CFG.MSG_SRC_PARENT) return;

    if (msg.type === 'init'){
      const p = msg.payload || {};
      WB.WB_EMBED = true;

      if (typeof p.storagePrefix === 'string') WB.storagePrefix = p.storagePrefix;
        // ✅ migration legacy -> projet courant dès qu'on connait le prefix
        WB.Storage?.migrateAll?.();
      if (typeof p.hideSidebar === 'boolean') document.body.classList.toggle('hide-sidebar', p.hideSidebar);
      if (typeof p.hideTools === 'boolean') document.body.classList.toggle('hide-tools', p.hideTools);
      if (typeof p.allowParentMessaging === 'boolean') WB.allowParentMessaging = p.allowParentMessaging;

      document.body.classList.add('wb-embed');

      // recharge multi-projets
      WB.Storage.loadScale();
      WB.Storage.loadZones();
      WB.Render.loadSavedMapImage();
      WB.Sidebar.update();
      WB.Render.draw();

      WB.sendReady();
      return;
    }

    if (msg.type === 'loadData'){
      const p = msg.payload || {};
      if (Array.isArray(p.zones)) WB.zones = p.zones;
      if (typeof p.metersPerPixel === 'number') WB.metersPerPixel = p.metersPerPixel;
      if (typeof p.distanceUnit === 'string') WB.distanceUnit = (p.distanceUnit === 'km') ? 'km' : 'm';

      // optionnel : si le parent t’envoie aussi l’image
      if (typeof p.imageDataUrl === 'string' && p.imageDataUrl.startsWith('data:image')){
        WB.Storage.saveMapImageDataUrl(p.imageDataUrl);
        WB.Render.loadImageFromDataUrl(p.imageDataUrl);
      }

      WB.Storage.saveZones();
      WB.Storage.saveScale();
      WB.Sidebar.update();
      WB.Render.draw();
      return;
    }

    if (msg.type === 'linkZoneToNode'){
      const p = msg.payload || {};
      const { zoneId, nodeId } = p;
      if (!zoneId || !nodeId) return;
      const z = WB.zones.find(zz => zz && zz.id === zoneId);
      if (!z) return;
      z.nodeId = nodeId;
      WB.Storage.saveZones();
      WB.Sidebar.update();
      WB.Render.draw();
      return;
    }

    if (msg.type === 'focusZoneById'){
      const p = msg.payload || {};
      if (!p.zoneId) return;
      WB.Sidebar.focusZoneById(p.zoneId, { center:true, openPopup:false });
      return;
    }

    if (msg.type === 'requestExport'){
      WB.sendExportToParent();
      return;
    }
  });
})();
