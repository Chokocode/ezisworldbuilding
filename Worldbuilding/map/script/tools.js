/* =========================================================
   WB MAP TOOLS (modes + boutons) — compatible main.js: WB.Tools.bind()
   ========================================================= */
(function(){
  const WB = window.WBMap;

  function highlightToolButtons(){
    function mark(el,on){ if(!el) return; el.style.outline = on ? '2px solid #ffd166' : 'none'; }
    mark(WB.DOM.toggleEditBtn, WB.editionMode && !WB.holeMode);
    mark(WB.DOM.toggleHoleBtn, WB.holeMode);
    mark(WB.DOM.toggleModifyBtn, WB.modifyMode);
    mark(WB.DOM.addVertexBtn, WB.addVertexMode);
    mark(WB.DOM.removeVertexBtn, WB.removeVertexMode);
    mark(WB.DOM.measureBtn, WB.measureMode);
    mark(WB.DOM.toggleVisBtn, WB.showAllMode);
    mark(WB.DOM.toggleScaleBtn, WB.calibrateMode);
  }

  WB.Tools = {
    /* ------------------ modes ------------------ */
    setEditionMode(on){
      WB.editionMode = !!on;
      if (on){
        WB.holeMode=false; WB.modifyMode=false; WB.addVertexMode=false; WB.removeVertexMode=false;
        WB.Tools.setMeasureMode(false);
        WB.Tools.setCalibrateMode(false);
        WB.currentZone = [];
      }
      highlightToolButtons();
    },

    setHoleMode(on){
      WB.holeMode = !!on;
      if (on){
        WB.editionMode=true; WB.modifyMode=false; WB.addVertexMode=false; WB.removeVertexMode=false;
        WB.Tools.setMeasureMode(false);
        WB.Tools.setCalibrateMode(false);
        WB.currentZone = [];
      }
      highlightToolButtons();
    },

    setModifyMode(on){
      WB.modifyMode = !!on;
      if (on){
        WB.editionMode=false; WB.holeMode=false; WB.addVertexMode=false; WB.removeVertexMode=false;
        WB.Tools.setMeasureMode(false);
        WB.Tools.setCalibrateMode(false);
        if (WB.selectedZoneIndex===null && WB.zones.length>0) WB.selectedZoneIndex = 0;
      } else {
        WB.draggingPointIndex = null;
      }
      highlightToolButtons();
    },

    setAddVertexMode(on){
      WB.addVertexMode = !!on;
      if (on){
        WB.modifyMode=true; WB.editionMode=false; WB.holeMode=false; WB.removeVertexMode=false;
        WB.Tools.setMeasureMode(false);
        WB.Tools.setCalibrateMode(false);
        if (WB.selectedZoneIndex===null && WB.zones.length>0) WB.selectedZoneIndex = 0;
      }
      highlightToolButtons();
    },

    setRemoveVertexMode(on){
      WB.removeVertexMode = !!on;
      if (on){
        WB.modifyMode=true; WB.editionMode=false; WB.holeMode=false; WB.addVertexMode=false;
        WB.Tools.setMeasureMode(false);
        WB.Tools.setCalibrateMode(false);
        if (WB.selectedZoneIndex===null && WB.zones.length>0) WB.selectedZoneIndex = 0;
      }
      highlightToolButtons();
    },

    setMeasureMode(on){
      WB.measureMode = !!on;
      if (on){
        WB.editionMode=false; WB.holeMode=false; WB.modifyMode=false; WB.addVertexMode=false; WB.removeVertexMode=false;
        WB.calibrateMode=false;
        WB.calibPoints=[]; WB.measurePoints=[]; WB.measureLocked=false; WB.measureHover=null;
      }
      highlightToolButtons();
      WB.Render.draw();
    },

    setCalibrateMode(on){
      WB.calibrateMode = !!on;
      if (on){
        WB.editionMode=false; WB.holeMode=false; WB.modifyMode=false; WB.addVertexMode=false; WB.removeVertexMode=false;
        WB.measureMode=false;
        WB.measurePoints=[]; WB.measureLocked=false; WB.measureHover=null; WB.calibPoints = [];
      }
      highlightToolButtons();
      WB.Render.draw();
    },

    /* ------------------ export/import ------------------ */
    exportZonesFile(){
      const data = WB.Storage.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'zones.json'; a.click();
      URL.revokeObjectURL(url);
    },

    importZonesFile(file){
      const fr = new FileReader();
      fr.onload = () => {
        try{
          const obj = JSON.parse(fr.result);
          WB.Storage.importAll(obj);

          if (WB.DOM.zoneSearchInput) WB.DOM.zoneSearchInput.value = '';
          WB.Sidebar.update();
          WB.Render.draw();

          WB.postToParent?.('zonesImported', { zonesCount: Array.isArray(WB.zones) ? WB.zones.length : 0 });

          alert('Zones importées avec succès.');
        }catch(e){
          alert('Fichier JSON invalide.');
        }
      };
      fr.readAsText(file);
    },

    loadMapFromFile(file){
        if (!file) return;

        const fr = new FileReader();
        fr.onload = () => {
            const dataUrl = String(fr.result || "");
            if (!dataUrl.startsWith("data:image")) return;

            // ✅ sauvegarde brute, sans resize
            WB.Storage.saveMapImageDataUrl(dataUrl);

            // ✅ charge brute
            WB.Render.loadImageFromDataUrl(dataUrl);

            WB.postToParent?.("mapImageUpdated", { imageDataUrl: dataUrl });
        };
        fr.readAsDataURL(file);
    },

    /* ------------------ tools panel toggle ------------------ */
    setupToolsToggle(){
      const btn = WB.DOM.toggleToolsBtn;
      const panel = WB.DOM.toolsPanel;
      if (!btn || !panel) return;

      const shouldShow = WB.Storage.loadToolsVisible();
      document.body.classList.toggle('tools-hidden', !shouldShow);
      btn.setAttribute('aria-pressed', String(shouldShow));
      btn.title = shouldShow ? 'Masquer les outils' : 'Afficher les outils';
      btn.textContent = '🛠 Outils';

      btn.addEventListener('click', () => {
        const hidden = document.body.classList.toggle('tools-hidden');
        const visible = !hidden;
        btn.setAttribute('aria-pressed', String(visible));
        btn.title = visible ? 'Masquer les outils' : 'Afficher les outils';
        WB.Storage.saveToolsVisible(visible);
        if (typeof ResizeObserver === 'undefined') setTimeout(WB.Render.resizeCanvas, 0);
      });
    },

    /* ------------------ binding (appelé par main.js) ------------------ */
    bind(){
      const D = WB.DOM;

      // --- Edition polygon
      if (D.toggleEditBtn){
        D.toggleEditBtn.addEventListener('click', () => {
          if (!WB.editionMode){
            WB.Tools.setEditionMode(true);
            D.toggleEditBtn.setAttribute('aria-pressed','true');
          } else {
            const isHole = WB.holeMode;
            WB.Tools.setEditionMode(false);
            WB.Tools.setHoleMode(false);

            // ✅ ton projet utilise Interaction pour finaliser
            if (WB.Interaction?.finalizeCreatedPolygonAsZone){
              WB.Interaction.finalizeCreatedPolygonAsZone(isHole);
            } else {
              console.warn("[WBMap][tools] WB.Interaction.finalizeCreatedPolygonAsZone missing");
            }

            D.toggleEditBtn.setAttribute('aria-pressed','false');
          }
        });
      }

      if (D.toggleHoleBtn)   D.toggleHoleBtn.addEventListener('click', () => WB.Tools.setHoleMode(!WB.holeMode));
      if (D.toggleModifyBtn) D.toggleModifyBtn.addEventListener('click', () => WB.Tools.setModifyMode(!WB.modifyMode));
      if (D.addVertexBtn)    D.addVertexBtn.addEventListener('click', () => WB.Tools.setAddVertexMode(!WB.addVertexMode));
      if (D.removeVertexBtn) D.removeVertexBtn.addEventListener('click', () => WB.Tools.setRemoveVertexMode(!WB.removeVertexMode));
      if (D.measureBtn)      D.measureBtn.addEventListener('click', () => WB.Tools.setMeasureMode(!WB.measureMode));

      // --- Visibilité
      if (D.toggleVisBtn){
        D.toggleVisBtn.addEventListener('click', () => {
          WB.showAllMode = !WB.showAllMode;
          D.toggleVisBtn.setAttribute('aria-pressed', String(WB.showAllMode));
          (WB.zones || []).forEach(z => { if (z) z.visible = true; });
          highlightToolButtons();
          WB.Render.draw();
        });
      }

      // --- Calibration
      if (D.toggleScaleBtn){
        D.toggleScaleBtn.addEventListener('click', () => {
          WB.Tools.setCalibrateMode(!WB.calibrateMode);
          D.toggleScaleBtn.setAttribute('aria-pressed', String(WB.calibrateMode));
        });
      }

      if (D.unitSelect){
        D.unitSelect.addEventListener('change', () => {
          WB.distanceUnit = (D.unitSelect.value === 'km') ? 'km' : 'm';
          WB.Storage.saveScale();
          WB.postToParent?.('scaleUpdated', { metersPerPixel: WB.metersPerPixel, distanceUnit: WB.distanceUnit });
          WB.Render.draw();
        });
      }

      // --- Export/import
      if (D.exportBtn){
        D.exportBtn.addEventListener('click', () => {
          WB.Tools.exportZonesFile();
          WB.postToParent?.('exportTriggered', {});
        });
      }

      if (D.importBtn && D.importInput){
        D.importBtn.addEventListener('click', () => D.importInput.click());
        D.importInput.addEventListener('change', (e) => {
          const f = e.target.files?.[0];
          if (f) WB.Tools.importZonesFile(f);
        });
      }

      // --- Image
      if (D.chooseMapBtn && D.mapFileInput){
        D.chooseMapBtn.addEventListener('click', () => D.mapFileInput.click());
        D.mapFileInput.addEventListener('change', (e) => {
          const f = e.target.files?.[0];
          WB.Tools.loadMapFromFile(f);
        });
      }

      // --- Search
      if (D.zoneSearchInput){
        D.zoneSearchInput.addEventListener('input', () => WB.Sidebar.update());
      }

      // --- Delete / rename (si présents côté sidebar)
      if (D.renameZoneBtn && WB.Sidebar?.renameSelectedZone){
        D.renameZoneBtn.addEventListener('click', () => WB.Sidebar.renameSelectedZone());
      }
      if (D.deleteZoneBtn && WB.Sidebar?.deleteSelectedZone){
        D.deleteZoneBtn.addEventListener('click', () => WB.Sidebar.deleteSelectedZone());
      }

      WB.Tools.setupToolsToggle();
      highlightToolButtons();
    }
  };
})();
