/* =========================================================
   WB MAP SIDEBAR
   ========================================================= */
(function(){
  const WB = window.WBMap;

  WB.Sidebar = {
    isZoneFullyOnScreen(idx, padding = 12){
      const z = WB.zones[idx];
      if (!z || !Array.isArray(z.points) || z.points.length < 1) return true;
      const { width: cw, height: ch } = WB.Render.getCanvasCSSSize();
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of z.points){
        const sp = WB.Geo.worldToScreen(p);
        if (sp.x < minX) minX = sp.x;
        if (sp.y < minY) minY = sp.y;
        if (sp.x > maxX) maxX = sp.x;
        if (sp.y > maxY) maxY = sp.y;
      }
      return (minX >= padding && minY >= padding && maxX <= cw - padding && maxY <= ch - padding);
    },

    centerViewOnZone(idx){
      const z = WB.zones[idx]; if (!z || z.points.length<1) return;
      const c = WB.Geo.polygonCentroid(z.points);
      const { width: cw, height: ch } = WB.Render.getCanvasCSSSize();
      WB.mapOffset.x = cw/2 - c.x * WB.zoom;
      WB.mapOffset.y = ch/2 - c.y * WB.zoom;
      WB.Render.clampMapOffset();
    },

    selectZone(idx){ WB.selectedZoneIndex = idx; WB.hoveredZoneIndex = null; },
    deselectZone(){
      WB.selectedZoneIndex = null; WB.hoveredZoneIndex = null;
      WB.Popup.close();
      WB.Sidebar.update();
      WB.Render.draw();
    },

    selectAndRevealZone(idx, opts={center:true, openPopup:false}){
      const z = WB.zones[idx]; if (!z) return;
      if (WB.DOM.zonePopup && WB.DOM.zonePopup.style.display==='block' && !opts.openPopup) WB.Popup.close();

      WB.Sidebar.selectZone(idx);
      z.visible = true;

      if (opts.center){
        if (!WB.Sidebar.isZoneFullyOnScreen(idx, 12)) WB.Sidebar.centerViewOnZone(idx);
      }

      WB.Sidebar.update();
      WB.Render.draw();

      WB.postToParent('zoneSelected', { zone: z });

      if (opts.openPopup) WB.Popup.open(idx);
    },

    focusZoneById(zoneId, opts={center:true, openPopup:false}){
      const idx = WB.zones.findIndex(z => z && z.id === zoneId);
      if (idx >= 0) WB.Sidebar.selectAndRevealZone(idx, opts);
    },

    update(){
      const zoneList = WB.DOM.zoneList;
      if (!zoneList) return;

      const q = (WB.DOM.zoneSearchInput?.value || '').trim().toLowerCase();
      zoneList.innerHTML = '';

      const zonesToDisplay = [...WB.zones].sort((a, b) =>
        (a?.name || '').localeCompare(b?.name || '', undefined, { sensitivity: 'base' })
      );

      zonesToDisplay.forEach((z) => {
        if (!z) return;
        const realIndex = WB.zones.indexOf(z);
        if (q && !(`${z.name || ''} ${z.desc || ''}`.toLowerCase().includes(q))) return;

        const li = document.createElement('li');
        li.textContent = z.name || `Zone ${realIndex + 1}`;
        li.style.cursor = 'pointer';
        li.title = 'Clic: sélectionner/centrer • Double-clic: ouvrir la fiche';

        const isSelected = (realIndex === WB.selectedZoneIndex);
        li.setAttribute('aria-selected', String(isSelected));

        li.addEventListener('click', () => WB.Sidebar.selectAndRevealZone(realIndex, { center: true, openPopup: false }));
        li.addEventListener('dblclick', () => WB.Sidebar.selectAndRevealZone(realIndex, { center: true, openPopup: true }));

        zoneList.appendChild(li);
      });

      if (WB.selectedZoneIndex !== null) {
        const items = zoneList.querySelectorAll('li');
        const selectedZone = WB.zones[WB.selectedZoneIndex];
        const sortedIndex = [...WB.zones]
          .sort((a,b)=>(a?.name||'').localeCompare(b?.name||'', undefined, {sensitivity:'base'}))
          .indexOf(selectedZone);
        if (sortedIndex >= 0 && items[sortedIndex]) {
          items[sortedIndex].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }
    }
  };
})();
