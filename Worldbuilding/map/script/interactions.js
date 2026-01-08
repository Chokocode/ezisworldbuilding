/* =========================================================
   WB MAP INTERACTIONS
   ========================================================= */
(function(){
  const WB = window.WBMap;
  const canvas = WB.DOM.canvas;

  function isNearFirstPointScreen(mouseScreen, thresholdPx = 8){
    if (WB.currentZone.length === 0) return false;
    const firstScreen = WB.Geo.worldToScreen(WB.currentZone[0]);
    return WB.Geo.dist(mouseScreen, firstScreen) <= thresholdPx;
  }

  function hitVertex(worldPt, zoneIdx, radiusPx=10){
    const z = WB.zones[zoneIdx]; if (!z) return -1;
    for(let i=0;i<z.points.length;i++){
      const sp = WB.Geo.worldToScreen(z.points[i]);
      const wp = WB.Geo.worldToScreen(worldPt);
      if (WB.Geo.dist(sp, wp) <= radiusPx) return i;
    }
    return -1;
  }

  function insertVertexAtClosestEdge(worldPt, zoneIdx, maxDistPx=10){
    const z = WB.zones[zoneIdx]; if (!z) return false;
    let bestI=-1, bestD=Infinity;
    for(let i=0;i<z.points.length;i++){
      const a=z.points[i], b=z.points[(i+1)%z.points.length];
      const as=WB.Geo.worldToScreen(a), bs=WB.Geo.worldToScreen(b), ps=WB.Geo.worldToScreen(worldPt);
      const abx=bs.x-as.x, aby=bs.y-as.y;
      const apx=ps.x-as.x, apy=ps.y-as.y;
      const ab2=abx*abx+aby*aby || 1e-6;
      let t=(apx*abx+apy*aby)/ab2; t=WB.Geo.clamp(t,0,1);
      const proj={ x: as.x + abx * t, y: as.y + aby * t };
      const d=WB.Geo.dist(ps,proj);
      if (d<bestD){ bestD=d; bestI=i; }
    }
    if (bestD<=maxDistPx && bestI>=0){
      z.points.splice(bestI+1, 0, worldPt);
      return true;
    }
    return false;
  }

  function finalizeCreatedPolygonAsZone(isHole){
    if (WB.currentZone.length < 3) { WB.currentZone=[]; WB.Render.draw(); return; }

    if (isHole){
      const parentIndex = WB.zones.findIndex(z => z && Array.isArray(z.points) && WB.Geo.isPolygonInside(WB.currentZone, z.points));
      if (parentIndex === -1) {
        alert("Le trou ne se trouve dans aucune zone existante !");
        WB.currentZone=[]; WB.Render.draw(); return;
      }
      const parent = WB.zones[parentIndex];
      if (!Array.isArray(parent.holes)) parent.holes = [];
      parent.holes.push(WB.currentZone);

      const proposed = `Zone ${WB.zones.length + 1}`;
      const given = prompt('Nom de la nouvelle zone (issue du trou) ?', proposed);
      const name = (given === null ? proposed : (given.trim() || proposed));

      const newZone = {
        id: (crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
        name,
        desc: '',
        image: '',
        color: WB.Geo.getRandomColor(WB.zones.length),
        points: [...WB.currentZone],
        holes: [],
        visible: true,
        nodeId: null
      };

      WB.zones.push(newZone);
      WB.selectedZoneIndex = WB.zones.length - 1;

      WB.Storage.saveZones();
      WB.currentZone = [];
      WB.Sidebar.update();
      WB.Render.draw();

      WB.postToParent('zoneCreated', { zone: newZone });
      return;
    }

    const proposed = `Zone ${WB.zones.length+1}`;
    const given = prompt('Nom de la zone ?', proposed);
    const name = (given === null ? proposed : (given.trim() || proposed));

    const newZone = {
      id: (crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
      name,
      desc:'',
      image:'',
      color: WB.Geo.getRandomColor(WB.zones.length),
      points:[...WB.currentZone],
      holes:[],
      visible:true,
      nodeId: null
    };

    WB.zones.push(newZone);

    WB.Storage.saveZones();
    WB.currentZone = [];
    WB.Sidebar.update();
    WB.Render.draw();

    WB.postToParent('zoneCreated', { zone: newZone });
  }

  function renameSelectedZone(){
    if (WB.selectedZoneIndex === null) { alert('Aucune zone sélectionnée.'); return; }
    const currentName = WB.zones[WB.selectedZoneIndex].name || `Zone ${WB.selectedZoneIndex+1}`;
    const newName = prompt('Nouveau nom de la zone :', currentName);
    if (newName === null) return;
    const finalName = newName.trim() || currentName;
    WB.zones[WB.selectedZoneIndex].name = finalName;

    WB.Storage.saveZones();
    WB.Sidebar.update();
    if (WB.DOM.zonePopup && WB.DOM.zonePopup.style.display === 'block') WB.DOM.zonePopupTitle.textContent = finalName;
    WB.Render.draw();

    WB.postToParent('zoneUpdated', { zone: WB.zones[WB.selectedZoneIndex] });
  }

  function deleteSelectedZone(){
    if (WB.selectedZoneIndex===null) { alert('Aucune zone sélectionnée.'); return; }
    if (!confirm('Supprimer la zone sélectionnée ?')) return;

    const removed = WB.zones[WB.selectedZoneIndex];
    WB.zones.splice(WB.selectedZoneIndex, 1);
    WB.selectedZoneIndex = null;

    WB.Storage.saveZones();
    if (WB.DOM.zoneSearchInput) WB.DOM.zoneSearchInput.value = '';
    WB.Sidebar.update();
    WB.Render.draw();
    WB.Popup.close();

    WB.postToParent('zoneDeleted', { zone: removed });
  }

  // expose pour Tools
  WB.Interaction = {
    finalizeCreatedPolygonAsZone,
    renameSelectedZone,
    deleteSelectedZone,
  };

  if (!canvas) return;

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const mouse = WB.Render.getMouse(e);
    const before = WB.Geo.screenToWorld(mouse);

    const factor = 1 + (-Math.sign(e.deltaY) * 0.1);
    const minZ = WB.Render.getMinZoom();
    const newZoom = WB.Geo.clamp(WB.zoom * factor, minZ, WB.CONFIG.MAX_ZOOM);

    WB.zoom = newZoom;
    WB.mapOffset.x = mouse.x - before.x * WB.zoom;
    WB.mapOffset.y = mouse.y - before.y * WB.zoom;

    WB.Render.clampMapOffset();
    WB.Render.draw();
  }, { passive:false });

  canvas.addEventListener('mousedown', (e) => {
    const mouse = WB.Render.getMouse(e);
    const world = WB.Geo.screenToWorld(mouse);

    // bouton droit
    if (e.button === 2) {
      if (WB.measureMode){
        WB.measureLocked = true;
        WB.measureHover = null;
        WB.Render.draw();
        return;
      } else {
        WB.draggingCanvas = true;
        WB.dragStart.x = mouse.x - WB.mapOffset.x;
        WB.dragStart.y = mouse.y - WB.mapOffset.y;
        return;
      }
    }

    if (WB.measureMode){
      if (!WB.measureLocked){
        WB.measurePoints.push(world);
        WB.Render.draw();
      }
      return;
    }

    if (WB.calibrateMode){
      if (WB.calibPoints.length < 2) WB.calibPoints.push(world);
      if (WB.calibPoints.length === 2){
        const px = WB.Geo.dist(WB.calibPoints[0], WB.calibPoints[1]);
        let valueStr = prompt(`Distance réelle entre ces 2 points :\n(entrez un nombre, ex: 1200 ou 1.2)`, '');
        if (valueStr === null) { WB.calibPoints = []; WB.Tools.setCalibrateMode(false); WB.Render.draw(); return; }
        let value = parseFloat(String(valueStr).replace(',', '.'));
        if (!(value > 0)) { alert('Valeur invalide.'); WB.calibPoints = []; WB.Tools.setCalibrateMode(false); WB.Render.draw(); return; }

        let unit = (WB.DOM.unitSelect ? WB.DOM.unitSelect.value : WB.distanceUnit) || 'm';
        let unitPrompt = prompt(`Unité ? Tapez "m" pour mètres ou "km" pour kilomètres`, unit);
        if (unitPrompt !== null) {
          unitPrompt = unitPrompt.trim().toLowerCase();
          if (unitPrompt === 'm' || unitPrompt === 'km') unit = unitPrompt;
        }
        WB.distanceUnit = (unit === 'km') ? 'km' : 'm';
        if (WB.DOM.unitSelect) WB.DOM.unitSelect.value = WB.distanceUnit;

        const meters = (unit === 'km') ? (value * 1000) : value;
        WB.metersPerPixel = meters / px;
        WB.Storage.saveScale();

        WB.calibPoints = [];
        WB.Tools.setCalibrateMode(false);
        alert(`Échelle définie : ${WB.metersPerPixel.toFixed(6)} m/px (affichage ${WB.distanceUnit})`);

        WB.postToParent('scaleUpdated', { metersPerPixel: WB.metersPerPixel, distanceUnit: WB.distanceUnit });
        WB.Render.draw();
      } else {
        WB.Render.draw();
      }
      return;
    }

    if (WB.editionMode){
      if (WB.currentZone.length >= 3 && isNearFirstPointScreen(mouse, 8)){
        finalizeCreatedPolygonAsZone(WB.holeMode);
        WB.Tools.setEditionMode(false);
        WB.Tools.setHoleMode(false);
        return;
      }
      WB.currentZone.push(world);
      WB.Render.draw();
      return;
    }

    if (WB.modifyMode && WB.selectedZoneIndex !== null){
      const hitI = hitVertex(world, WB.selectedZoneIndex, 10);

      if (WB.addVertexMode){
        if (!insertVertexAtClosestEdge(world, WB.selectedZoneIndex)){
          if (hitI>=0) WB.zones[WB.selectedZoneIndex].points.splice(hitI+1, 0, world);
        }
        WB.Storage.saveZones();
        WB.postToParent('zoneUpdated', { zone: WB.zones[WB.selectedZoneIndex] });
        WB.Render.draw();
        return;
      }

      if (WB.removeVertexMode){
        if (hitI>=0){
          const pts = WB.zones[WB.selectedZoneIndex].points;
          if (pts.length > 3) {
            pts.splice(hitI,1);
            WB.Storage.saveZones();
            WB.postToParent('zoneUpdated', { zone: WB.zones[WB.selectedZoneIndex] });
            WB.Render.draw();
          } else alert('Un polygone doit avoir au moins 3 sommets.');
        }
        return;
      }

      if (hitI>=0){ WB.draggingPointIndex = hitI; return; }
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    const mouse = WB.Render.getMouse(e);
    const world = WB.Geo.screenToWorld(mouse);

    // hover zone
    WB.hoveredZoneIndex = null;
    for (let i=WB.zones.length-1;i>=0;i--){
      const z = WB.zones[i];
      if (WB.Geo.zoneContainsPoint(world, z)) { WB.hoveredZoneIndex = i; break; }
    }

    if (WB.draggingCanvas){
      WB.mapOffset.x = mouse.x - WB.dragStart.x;
      WB.mapOffset.y = mouse.y - WB.dragStart.y;
      WB.Render.clampMapOffset(); WB.Render.draw(); return;
    }

    if (WB.modifyMode && WB.selectedZoneIndex !== null && WB.draggingPointIndex !== null){
      WB.zones[WB.selectedZoneIndex].points[WB.draggingPointIndex] = world;
      WB.Render.draw(); return;
    }

    if (WB.measureMode && !WB.measureLocked){
      WB.measureHover = world;
      WB.Render.draw();
      return;
    } else if (WB.measureMode && WB.measureLocked){
      WB.measureHover = null;
    }

    if (WB.calibrateMode && WB.calibPoints.length === 1){
      WB.Render.draw();
      WB.ctx.save();
      const p0 = WB.Geo.worldToScreen(WB.calibPoints[0]);
      WB.ctx.beginPath(); WB.ctx.moveTo(p0.x, p0.y); WB.ctx.lineTo(mouse.x, mouse.y);
      WB.ctx.lineWidth=2; WB.ctx.strokeStyle='#7ad'; WB.ctx.stroke();
      WB.ctx.restore();
      return;
    }

    WB.Render.draw();
  });

  canvas.addEventListener('mouseup', () => {
    if (WB.draggingCanvas) WB.draggingCanvas=false;
    if (WB.modifyMode && WB.draggingPointIndex!==null){
      WB.Storage.saveZones();
      if (WB.selectedZoneIndex != null) WB.postToParent('zoneUpdated', { zone: WB.zones[WB.selectedZoneIndex] });
    }
    WB.draggingPointIndex = null;
  });

  canvas.addEventListener('click', () => {
    if (WB.editionMode || WB.modifyMode || WB.calibrateMode || WB.measureMode) return;
    if (WB.hoveredZoneIndex !== null){
      WB.Sidebar.selectAndRevealZone(WB.hoveredZoneIndex, { center:true, openPopup:false });
    } else {
      WB.Sidebar.deselectZone();
    }
  });

  canvas.addEventListener('dblclick', () => {
    if (WB.editionMode || WB.modifyMode || WB.calibrateMode || WB.measureMode) return;
    if (WB.hoveredZoneIndex !== null){
      WB.Sidebar.selectAndRevealZone(WB.hoveredZoneIndex, { center:true, openPopup:true });
    }
  });

  // clavier
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape'){
      WB.Tools.setEditionMode(false); WB.Tools.setHoleMode(false); WB.Tools.setModifyMode(false);
      WB.Tools.setAddVertexMode(false); WB.Tools.setRemoveVertexMode(false);
      WB.Tools.setMeasureMode(false); WB.Tools.setCalibrateMode(false);
      WB.calibPoints=[]; WB.measurePoints=[]; WB.measureLocked=false; WB.measureHover=null;
      WB.currentZone = [];
      WB.Sidebar.deselectZone();
    }
    if (e.key === 'Enter' && WB.editionMode && WB.currentZone.length >= 3){
      finalizeCreatedPolygonAsZone(WB.holeMode);
      WB.Tools.setEditionMode(false);
      WB.Tools.setHoleMode(false);
    }
    if (e.key === 'F2'){
      e.preventDefault();
      renameSelectedZone();
    }
    if (e.key.toLowerCase() === 'r' && WB.measureMode){
      WB.measurePoints = [];
      WB.measureLocked = false;
      WB.measureHover = null;
      WB.Render.draw();
    }
  });
})();
