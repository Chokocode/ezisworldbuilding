/* =========================================================
   WB MAP STORAGE (multi-projets via storagePrefix)
   - robuste: legacy fallback + migration + double-write
   - + imageMeta (w/h) pour rescaler les zones si image redimensionnée
   ========================================================= */
(function(){
  const WB = window.WBMap;

  // --- helpers localStorage (avec logs si quota/erreur)
  function getLS(k){
    try{ return localStorage.getItem(k); }catch(e){
      console.warn("[WBMap][storage] get failed:", k, e);
      return null;
    }
  }
  function setLS(k, v){
    try{ localStorage.setItem(k, v); return true; }catch(e){
      console.warn("[WBMap][storage] set failed:", k, e);
      return false;
    }
  }
  function delLS(k){
    try{ localStorage.removeItem(k); }catch(e){
      console.warn("[WBMap][storage] remove failed:", k, e);
    }
  }

  // --- clés
  function legacyKey(k){ return k; }                 // anciennes clés (sans prefix)
  function prefKey(k){ return WB.storageKey(k); }    // clés du projet courant

  // migre legacy -> pref si pref vide
  function migrateIfMissing(k){
    const pk = prefKey(k);
    const lk = legacyKey(k);
    if (pk === lk) return;

    const cur = getLS(pk);
    if (cur && cur.length) return;

    const legacy = getLS(lk);
    if (legacy && legacy.length){
      setLS(pk, legacy);
      // delLS(lk); // optionnel
    }
  }

  // permet d’appeler la migration en une fois
  function migrateAll(){
    migrateIfMissing('zones');
    migrateIfMissing('scale:metersPerPixel');
    migrateIfMissing('scale:unit');
    migrateIfMissing('map:imageDataUrl');
    migrateIfMissing('map:imageMeta');        // ✅ ajout
    migrateIfMissing('tools-panel:visible');
  }

  WB.Storage = {
    migrateAll,

    /* ------------------ ZONES ------------------ */
    saveZones(){
      try{
        const data = JSON.stringify(WB.zones || []);
        setLS(prefKey('zones'), data);
        if (!WB.storagePrefix) setLS(legacyKey('zones'), data);
      }catch(e){
        console.warn("[WBMap][storage] saveZones failed:", e);
      }
    },

    loadZones(){
      if (WB.storagePrefix) migrateIfMissing('zones');

      try{
        const rawPref = getLS(prefKey('zones'));
        if (rawPref){
          const arr = JSON.parse(rawPref);
          if (Array.isArray(arr)) { WB.zones = arr; return; }
        }

        const rawLegacy = getLS(legacyKey('zones'));
        if (rawLegacy){
          const arr = JSON.parse(rawLegacy);
          if (Array.isArray(arr)) { WB.zones = arr; return; }
        }
      }catch(e){
        console.warn("[WBMap][storage] loadZones failed:", e);
      }
    },

    /* ------------------ SCALE ------------------ */
    saveScale(){
      try{
        setLS(prefKey('scale:metersPerPixel'), WB.metersPerPixel != null ? String(WB.metersPerPixel) : '');
        setLS(prefKey('scale:unit'), WB.distanceUnit || 'm');

        if (!WB.storagePrefix){
          setLS(legacyKey('scale:metersPerPixel'), WB.metersPerPixel != null ? String(WB.metersPerPixel) : '');
          setLS(legacyKey('scale:unit'), WB.distanceUnit || 'm');
        }
      }catch(e){
        console.warn("[WBMap][storage] saveScale failed:", e);
      }
    },

    loadScale(){
      if (WB.storagePrefix){
        migrateIfMissing('scale:metersPerPixel');
        migrateIfMissing('scale:unit');
      }

      try{
        const mpp = getLS(prefKey('scale:metersPerPixel')) ?? getLS(legacyKey('scale:metersPerPixel'));
        const unit = getLS(prefKey('scale:unit')) ?? getLS(legacyKey('scale:unit'));

        WB.metersPerPixel = (mpp && !isNaN(+mpp)) ? +mpp : null;
        WB.distanceUnit = (unit === 'km') ? 'km' : 'm';
        if (WB.DOM.unitSelect) WB.DOM.unitSelect.value = WB.distanceUnit;
      }catch(e){
        console.warn("[WBMap][storage] loadScale failed:", e);
      }
    },

    /* ------------------ IMAGE ------------------ */
    saveMapImageDataUrl(dataUrl){
      try{
        const v = dataUrl || '';
        setLS(prefKey('map:imageDataUrl'), v);
        if (!WB.storagePrefix) setLS(legacyKey('map:imageDataUrl'), v);
      }catch(e){
        console.warn("[WBMap][storage] saveMapImageDataUrl failed:", e);
      }
    },

    loadMapImageDataUrl(){
      if (WB.storagePrefix) migrateIfMissing('map:imageDataUrl');

      try{
        const rawPref = getLS(prefKey('map:imageDataUrl'));
        if (rawPref && rawPref.startsWith('data:image')) return rawPref;

        const rawLegacy = getLS(legacyKey('map:imageDataUrl'));
        if (rawLegacy && rawLegacy.startsWith('data:image')) return rawLegacy;

        return null;
      }catch(e){
        console.warn("[WBMap][storage] loadMapImageDataUrl failed:", e);
        return null;
      }
    },

    /* ------------------ IMAGE META (w/h) ------------------ */
    saveMapImageMeta(meta){
      try{
        const v = JSON.stringify(meta || null);
        setLS(prefKey('map:imageMeta'), v);
        if (!WB.storagePrefix) setLS(legacyKey('map:imageMeta'), v);
      }catch(e){
        console.warn("[WBMap][storage] saveMapImageMeta failed:", e);
      }
    },

    loadMapImageMeta(){
      if (WB.storagePrefix) migrateIfMissing('map:imageMeta');

      try{
        const rawPref = getLS(prefKey('map:imageMeta'));
        if (rawPref){
          const obj = JSON.parse(rawPref);
          if (obj && typeof obj.w === 'number' && typeof obj.h === 'number') return obj;
        }

        const rawLegacy = getLS(legacyKey('map:imageMeta'));
        if (rawLegacy){
          const obj = JSON.parse(rawLegacy);
          if (obj && typeof obj.w === 'number' && typeof obj.h === 'number') return obj;
        }
      }catch(e){
        console.warn("[WBMap][storage] loadMapImageMeta failed:", e);
      }

      return null;
    },

    /* ------------------ TOOLS PANEL ------------------ */
    saveToolsVisible(visible){
      try{
        const v = String(!!visible);
        setLS(prefKey('tools-panel:visible'), v);
        if (!WB.storagePrefix) setLS(legacyKey('tools-panel:visible'), v);
      }catch(e){
        console.warn("[WBMap][storage] saveToolsVisible failed:", e);
      }
    },

    loadToolsVisible(){
      if (WB.storagePrefix) migrateIfMissing('tools-panel:visible');

      try{
        const v = getLS(prefKey('tools-panel:visible')) ?? getLS(legacyKey('tools-panel:visible'));
        return v === null ? true : (v === 'true');
      }catch(e){
        console.warn("[WBMap][storage] loadToolsVisible failed:", e);
        return true;
      }
    },

    /* ------------------ EXPORT / IMPORT ------------------ */
    exportAll(){
      return {
        zones: WB.zones,
        metersPerPixel: WB.metersPerPixel,
        distanceUnit: WB.distanceUnit,
        imageDataUrl: WB.Storage.loadMapImageDataUrl(),
        imageMeta: WB.Storage.loadMapImageMeta(), // ✅ ajout
        meta: { exportedAt: new Date().toISOString() }
      };
    },

    importAll(obj){
      if (Array.isArray(obj)){
        WB.zones = obj;
      } else if (obj && Array.isArray(obj.zones)){
        WB.zones = obj.zones;
      } else {
        WB.zones = [];
      }

      if (obj && typeof obj.metersPerPixel === 'number') WB.metersPerPixel = obj.metersPerPixel;
      if (obj && typeof obj.distanceUnit === 'string') WB.distanceUnit = (obj.distanceUnit === 'km') ? 'km' : 'm';
      if (WB.DOM.unitSelect) WB.DOM.unitSelect.value = WB.distanceUnit;

      if (obj && obj.imageMeta && typeof obj.imageMeta.w === 'number' && typeof obj.imageMeta.h === 'number'){
        WB.Storage.saveMapImageMeta({ w: obj.imageMeta.w, h: obj.imageMeta.h });
      }

      if (obj && typeof obj.imageDataUrl === 'string' && obj.imageDataUrl.startsWith('data:image')){
        WB.Storage.saveMapImageDataUrl(obj.imageDataUrl);
        WB.Render.loadImageFromDataUrl(obj.imageDataUrl);
      }

      WB.Storage.saveZones();
      WB.Storage.saveScale();
    }
  };
})();
