/* =========================================================
   WB MAP GEOMETRY
   ========================================================= */
(function(){
  const WB = window.WBMap;

  WB.Geo = {
    clamp(v, min, max){ return Math.max(min, Math.min(max, v)); },
    dist(a,b){ const dx=a.x-b.x, dy=a.y-b.y; return Math.hypot(dx,dy); },

    worldToScreen(p){ return { x: p.x * WB.zoom + WB.mapOffset.x, y: p.y * WB.zoom + WB.mapOffset.y }; },
    screenToWorld(p){ return { x: (p.x - WB.mapOffset.x) / WB.zoom, y: (p.y - WB.mapOffset.y) / WB.zoom }; },

    pointInPolygon(pt, polygon){
      let inside = false;
      for (let i=0, j=polygon.length-1; i<polygon.length; j=i++){
        const xi = polygon[i].x, yi = polygon[i].y;
        const xj = polygon[j].x, yj = polygon[j].y;
        const intersect = ((yi > pt.y) !== (yj > pt.y)) &&
          (pt.x < (xj - xi) * (pt.y - yi) / (yj - yi + 1e-9) + xi);
        if (intersect) inside = !inside;
      }
      return inside;
    },

    zoneContainsPoint(pt, zone){
      if (!zone || !Array.isArray(zone.points) || zone.points.length < 3) return false;
      if (!WB.Geo.pointInPolygon(pt, zone.points)) return false;
      if (Array.isArray(zone.holes)){
        for (const h of zone.holes){ if (WB.Geo.pointInPolygon(pt, h)) return false; }
      }
      return true;
    },

    polygonCentroid(pts){
      let x=0,y=0,a=0;
      for(let i=0,j=pts.length-1;i<pts.length;j=i++){
        const p0=pts[j], p1=pts[i];
        const f=p0.x*p1.y - p1.x*p0.y;
        a += f; x += (p0.x+p1.x)*f; y += (p0.y+p1.y)*f;
      }
      a = a || 1e-6;
      const s = 1/(3*a);
      return { x: x*s, y: y*s };
    },

    isPolygonInside(poly, container){
      if (poly.length < 3 || container.length < 3) return false;
      const c = WB.Geo.polygonCentroid(poly);
      if (!WB.Geo.pointInPolygon(c, container)) return false;
      for (const p of poly) if (!WB.Geo.pointInPolygon(p, container)) return false;
      return true;
    },

    getRandomColor(i){
      const hue = (i * 137.508) % 360;
      return `hsl(${hue} 70% 55%)`;
    },

    polygonSignedAreaPx2(pts){
      let s = 0;
      for (let i=0, j=pts.length-1; i<pts.length; j=i++){
        s += (pts[j].x * pts[i].y) - (pts[i].x * pts[j].y);
      }
      return s / 2;
    },

    zoneAreaMeters2(z){
      if (!z || !Array.isArray(z.points) || z.points.length < 3) return 0;
      if (WB.metersPerPixel == null) return null;

      const k = WB.metersPerPixel * WB.metersPerPixel;
      let areaPx2 = Math.abs(WB.Geo.polygonSignedAreaPx2(z.points));
      if (Array.isArray(z.holes)){
        for (const h of z.holes){
          if (Array.isArray(h) && h.length >= 3){
            areaPx2 -= Math.abs(WB.Geo.polygonSignedAreaPx2(h));
          }
        }
      }
      return areaPx2 * k;
    },

    formatArea(m2){
      if (m2 == null) return 'Échelle non calibrée';
      if (WB.distanceUnit === 'km'){
        const km2 = m2 / 1_000_000;
        return (km2 >= 100 ? km2.toFixed(1) : km2.toFixed(3)) + ' km²';
      }
      if (m2 >= 10000) return m2.toFixed(0) + ' m²';
      return m2.toFixed(2) + ' m²';
    }
  };
})();
