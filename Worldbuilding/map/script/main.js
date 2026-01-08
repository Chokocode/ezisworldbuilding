/* =========================================================
   WB MAP BOOT
   ========================================================= */
(function(){
  const WB = window.WBMap;

  function boot(){
    WB.Render.resizeCanvas();

    WB.Storage.loadScale();
    WB.Storage.loadZones();
    WB.Render.loadSavedMapImage(); // ✅ image par projet (localStorage)

    WB.Sidebar.update();
    WB.Popup.bind();
    WB.Tools.bind();

    if (WB.DOM.canvas) WB.DOM.canvas.style.cursor = 'default';

    // annonce "ready" même en standalone
    WB.sendReady();
    WB.Render.draw();
  }

  boot();
})();
