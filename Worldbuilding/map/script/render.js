/* =========================================================
   WB MAP RENDER
   ========================================================= */
(function(){
  const WB = window.WBMap;

  WB.Render = {
    getCanvasCSSSize(){
      const rect = WB.DOM.canvas.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    },

    getMouse(e){
      const rect = WB.DOM.canvas.getBoundingClientRect();
      const scaleX = rect.width  / (WB.DOM.canvas.offsetWidth  || rect.width  || 1);
      const scaleY = rect.height / (WB.DOM.canvas.offsetHeight || rect.height || 1);
      const xTransformed = e.clientX - rect.left;
      const yTransformed = e.clientY - rect.top;
      const x = xTransformed / (scaleX || 1);
      const y = yTransformed / (scaleY || 1);
      return { x, y };
    },

    getMinZoom(){
      if (!WB.image) return 0.05;
      const { width: cw, height: ch } = WB.Render.getCanvasCSSSize();
      const zx = cw / WB.image.width;
      const zy = ch / WB.image.height;
      return Math.min(zx, zy) || 0.05;
    },

    initializeZoomAndOffset(){
      if (!WB.image) return;
      const { width: cw, height: ch } = WB.Render.getCanvasCSSSize();
      WB.zoom = WB.Render.getMinZoom();
      const imgW = WB.image.width * WB.zoom;
      const imgH = WB.image.height * WB.zoom;
      WB.mapOffset.x = (cw - imgW) / 2;
      WB.mapOffset.y = (ch - imgH) / 2;
      WB.Render.clampMapOffset();
    },

    clampMapOffset(){
      if (!WB.image) return;
      const { width: cw, height: ch } = WB.Render.getCanvasCSSSize();
      const imgW = WB.image.width * WB.zoom;
      const imgH = WB.image.height * WB.zoom;

      if (imgW <= cw) WB.mapOffset.x = (cw - imgW)/2;
      else WB.mapOffset.x = WB.Geo.clamp(WB.mapOffset.x, cw - imgW, 0);

      if (imgH <= ch) WB.mapOffset.y = (ch - imgH)/2;
      else WB.mapOffset.y = WB.Geo.clamp(WB.mapOffset.y, ch - imgH, 0);
    },

    resizeCanvas(){
      const canvas = WB.DOM.canvas;
      const ctx = WB.ctx;
      if (!canvas || !ctx) return;

      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      const w = Math.max(1, Math.round(rect.width  * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width  = w;
        canvas.height = h;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const minZ = WB.Render.getMinZoom();
      if (WB.zoom < minZ) {
        const { width: cw, height: ch } = WB.Render.getCanvasCSSSize();
        const center = { x: cw/2, y: ch/2 };
        const worldCenter = WB.Geo.screenToWorld(center);
        WB.zoom = minZ;
        WB.mapOffset.x = center.x - worldCenter.x * WB.zoom;
        WB.mapOffset.y = center.y - worldCenter.y * WB.zoom;
      }

      WB.Render.clampMapOffset();
      WB.Render.draw();
    },

    drawBackground(){
      const ctx = WB.ctx;
      const { width: cw, height: ch } = WB.Render.getCanvasCSSSize();
      ctx.clearRect(0,0,cw,ch);
      ctx.fillStyle = '#1c1c1c';
      ctx.fillRect(0,0,cw,ch);
      if (WB.image){
        ctx.drawImage(WB.image, WB.mapOffset.x, WB.mapOffset.y, WB.image.width*WB.zoom, WB.image.height*WB.zoom);
      }
    },

    drawPolygonPath(points){
      const ctx = WB.ctx;
      if (points.length < 2) return;
      const p0 = WB.Geo.worldToScreen(points[0]);
      ctx.moveTo(p0.x, p0.y);
      for(let i=1;i<points.length;i++){
        const p = WB.Geo.worldToScreen(points[i]);
        ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
    },

    drawVertices(points, isCurrent){
      const ctx = WB.ctx;
      for(const pt of points){
        const sp = WB.Geo.worldToScreen(pt);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 5, 0, Math.PI*2);
        ctx.fillStyle = isCurrent ? '#fff' : '#ffe08a';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#00000099';
        ctx.stroke();
      }
    },

    drawOneZone(z, highlight=false){
      const ctx = WB.ctx;

      ctx.beginPath();
      WB.Render.drawPolygonPath(z.points);
      if (Array.isArray(z.holes)) for (const h of z.holes) WB.Render.drawPolygonPath(h);

      ctx.save();
      ctx.fillStyle = z.color.replace('70% 55%','90% 60%');
      ctx.globalAlpha = highlight ? 0.3 : 0.2;
      try { ctx.fill('evenodd'); } catch { ctx.fill(); }
      ctx.restore();

      ctx.lineWidth = highlight ? 3 : 2;
      ctx.strokeStyle = highlight ? '#fff' : '#ddd';
      ctx.stroke();
    },

    drawCalibrationPreview(){
      if (!WB.calibrateMode) return;
      if (WB.calibPoints.length === 0) return;

      const ctx = WB.ctx;
      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#7ad';
      ctx.fillStyle = '#7ad';

      const p0 = WB.Geo.worldToScreen(WB.calibPoints[0]);
      ctx.beginPath(); ctx.arc(p0.x, p0.y, 5, 0, Math.PI*2); ctx.fill();

      if (WB.calibPoints.length === 2){
        const p1 = WB.Geo.worldToScreen(WB.calibPoints[1]);
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      }
      ctx.restore();
    },

    drawZones(){
      if (WB.showAllMode){
        WB.zones.forEach((z, i) => {
          if (!z || !Array.isArray(z.points) || z.points.length<3) return;
          WB.Render.drawOneZone(z, i === WB.selectedZoneIndex);
        });
        if (WB.modifyMode && WB.selectedZoneIndex !== null){
          const z = WB.zones[WB.selectedZoneIndex];
          if (z) WB.Render.drawVertices(z.points, false);
        }
        if (WB.editionMode && WB.currentZone.length) WB.Render.drawVertices(WB.currentZone, true);
        WB.Render.drawCalibrationPreview();
        return;
      }

      const zi = WB.selectedZoneIndex;
      if (zi === null) {
        if (WB.editionMode && WB.currentZone.length) WB.Render.drawVertices(WB.currentZone, true);
        WB.Render.drawCalibrationPreview();
        return;
      }

      const z = WB.zones[zi];
      if (!z || z.visible === false || !Array.isArray(z.points) || z.points.length<3) {
        if (WB.editionMode && WB.currentZone.length) WB.Render.drawVertices(WB.currentZone, true);
        WB.Render.drawCalibrationPreview();
        return;
      }

      WB.Render.drawOneZone(z, true);
      if (WB.editionMode && WB.currentZone.length) WB.Render.drawVertices(WB.currentZone, true);
      if (WB.modifyMode) WB.Render.drawVertices(z.points, false);
      WB.Render.drawCalibrationPreview();
    },

    drawRoundedRect(x, y, w, h, r){
      const ctx = WB.ctx;
      const rr = Math.min(r, w/2, h/2);
      ctx.beginPath();
      ctx.moveTo(x+rr, y);
      ctx.arcTo(x+w, y,   x+w, y+h, rr);
      ctx.arcTo(x+w, y+h, x,   y+h, rr);
      ctx.arcTo(x,   y+h, x,   y,   rr);
      ctx.arcTo(x,   y,   x+w, y,   rr);
      ctx.closePath();
    },

    drawMeasureLabelAboveFirstSegment(label){
      let A=null, B=null;
      if (WB.measurePoints.length >= 2){
        A = WB.measurePoints[0];
        B = WB.measurePoints[1];
      } else if (!WB.measureLocked && WB.measureHover && WB.measurePoints.length >= 1){
        A = WB.measurePoints[0];
        B = WB.measureHover;
      }
      if (!A || !B) return;

      const As = WB.Geo.worldToScreen(A);
      const Bs = WB.Geo.worldToScreen(B);
      const mid = { x: (As.x + Bs.x)/2, y: (As.y + Bs.y)/2 };

      let nx = -(Bs.y - As.y);
      let ny =  (Bs.x - As.x);
      const nlen = Math.hypot(nx, ny) || 1;
      nx /= nlen; ny /= nlen;
      if (ny > 0){ nx = -nx; ny = -ny; }

      const offset = 14;
      const px = mid.x + nx * offset;
      const py = mid.y + ny * offset;

      const ctx = WB.ctx;
      ctx.save();
      ctx.font = '14px sans-serif';
      const metrics = ctx.measureText(label);
      const textW = metrics.width;
      const padX = 8, padY = 6;
      const boxW = Math.ceil(textW + padX*2);
      const boxH = 24;

      const boxX = Math.round(px - boxW/2);
      const boxY = Math.round(py - boxH - 4);

      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 2;

      ctx.fillStyle = 'rgba(20,20,20,0.9)';
      WB.Render.drawRoundedRect(boxX, boxY, boxW, boxH, 6);
      ctx.fill();

      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, boxX + boxW/2, boxY + boxH/2);
      ctx.restore();
    },

    drawMeasure(){
      if (!WB.measureMode || WB.measurePoints.length===0) return;

      const ctx = WB.ctx;
      ctx.save();
      ctx.strokeStyle = '#aaf';
      ctx.fillStyle = '#aaf';
      ctx.lineWidth = 2;

      for (const pt of WB.measurePoints){
        const sp = WB.Geo.worldToScreen(pt);
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 4, 0, Math.PI*2); ctx.fill();
      }

      let totalPixels = 0;
      for (let i=1; i<WB.measurePoints.length; i++){
        const a = WB.Geo.worldToScreen(WB.measurePoints[i-1]);
        const b = WB.Geo.worldToScreen(WB.measurePoints[i]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        totalPixels += WB.Geo.dist(WB.measurePoints[i-1], WB.measurePoints[i]);
      }

      if (!WB.measureLocked && WB.measureHover && WB.measurePoints.length >= 1){
        const lastS = WB.Geo.worldToScreen(WB.measurePoints[WB.measurePoints.length - 1]);
        const hovS  = WB.Geo.worldToScreen(WB.measureHover);
        ctx.setLineDash([6,4]);
        ctx.beginPath(); ctx.moveTo(lastS.x, lastS.y); ctx.lineTo(hovS.x, hovS.y); ctx.stroke();
        ctx.setLineDash([]);
        totalPixels += WB.Geo.dist(WB.measurePoints[WB.measurePoints.length - 1], WB.measureHover);
      }

      let label = '';
      if (WB.metersPerPixel != null){
        const meters = totalPixels * WB.metersPerPixel;
        if (WB.distanceUnit === 'km'){
          const km = meters / 1000;
          label = `${km >= 100 ? km.toFixed(1) : km.toFixed(3)} km`;
        } else {
          label = `${meters >= 100 ? meters.toFixed(1) : meters.toFixed(3)} m`;
        }
      } else {
        label = 'Échelle non calibrée';
      }

      WB.Render.drawMeasureLabelAboveFirstSegment(label);
      ctx.restore();
    },

    draw(){
      WB.Render.drawBackground();
      WB.Render.drawZones();
      WB.Render.drawMeasure();
    },

    loadImageFromDataUrl(dataUrl){
      if (!dataUrl) return;

      const img = new Image();
      img.onload = () => {
        WB.image = img;
        WB.Render.initializeZoomAndOffset();
        WB.Render.draw();
      };
      img.src = dataUrl;
    },

    loadSavedMapImage(){
      const dataUrl = WB.Storage.loadMapImageDataUrl();
      if (!dataUrl) return;
      WB.Render.loadImageFromDataUrl(dataUrl);
    },
  };

  window.addEventListener('resize', () => WB.Render.resizeCanvas());
  if (typeof ResizeObserver !== 'undefined' && WB.DOM.canvas) {
    const ro = new ResizeObserver(() => WB.Render.resizeCanvas());
    ro.observe(WB.DOM.canvas);
  }
})();
