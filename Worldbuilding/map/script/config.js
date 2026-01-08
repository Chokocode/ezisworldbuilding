/* =========================================================
   WB MAP CONFIG
   ========================================================= */
(function(){
  window.WBMap = window.WBMap || {};

  window.WBMap.CONFIG = {
    MSG_SRC_PARENT: 'WB',
    MSG_SRC_MAP: 'WB_MAP',
    MAX_ZOOM: 10,
  };

  window.WBMap.isObj = function(v){
    return v && typeof v === 'object' && !Array.isArray(v);
  };
})();
