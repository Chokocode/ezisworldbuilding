/* =========================================================
   WB MAP STATE + DOM
   ========================================================= */
(function(){
  const WB = window.WBMap = window.WBMap || {};

  // --- bridge / multi-projets
  WB.WB_EMBED = false;
  WB.storagePrefix = ''; // ex: "wb:<projectId>:map:"
  WB.allowParentMessaging = true;

  WB.storageKey = (k) => `${WB.storagePrefix}${k}`;

  // --- DOM
  const $ = (id) => document.getElementById(id);

  WB.DOM = {
    canvas:          $('map-canvas'),
    toolsPanel:      $('tools-panel'),
    toggleToolsBtn:  $('toggle-tools'),

    chooseMapBtn:    $('choose-map'),
    mapFileInput:    $('map-file'),

    toggleEditBtn:   $('toggle-edit'),
    toggleHoleBtn:   $('toggle-hole'),
    toggleVisBtn:    $('toggle-visibility'),
    toggleModifyBtn: $('toggle-modify'),
    addVertexBtn:    $('add-vertex'),
    removeVertexBtn: $('remove-vertex'),
    measureBtn:      $('toggle-measure'),

    calcAreaBtn:     $('calc-area'),

    toggleScaleBtn:  $('toggle-scale'),
    unitSelect:      $('unit-select'),

    exportBtn:       $('export-json'),
    importBtn:       $('import-button'),
    importInput:     $('import-json'),

    sidebar:         $('sidebar'),
    zoneSearchInput: $('zone-search'),
    zoneList:        $('zone-list'),
    deleteZoneBtn:   $('delete-zone'),
    renameZoneBtn:   $('rename-zone'),

    zonePopup:       $('zone-popup'),
    zonePopupClose:  $('zone-popup-close'),
    zonePopupEdit:   $('zone-popup-edit'),
    zonePopupTitle:  $('zone-popup-title'),
    zonePopupDesc:   $('zone-popup-description'),
    zoneToolbar:     $('zone-toolbar'),
    fontSizeSelect:  $('font-size-select'),
  };

  WB.ctx = WB.DOM.canvas?.getContext('2d');

  // --- état map
  WB.zones = [];
  WB.currentZone = [];

  WB.image = null; // Image() chargée
  WB.mapOffset = { x: 0, y: 0 };
  WB.zoom = 1;

  WB.draggingCanvas = false;
  WB.dragStart = { x: 0, y: 0 };

  // modes
  WB.editionMode = false;
  WB.holeMode = false;
  WB.modifyMode = false;
  WB.addVertexMode = false;
  WB.removeVertexMode = false;

  // mesure / calibration
  WB.measureMode = false;
  WB.measureLocked = false;
  WB.measurePoints = [];
  WB.measureHover = null;

  WB.calibrateMode = false;
  WB.calibPoints = [];
  WB.metersPerPixel = null;
  WB.distanceUnit = 'm';

  WB.hoveredZoneIndex = null;
  WB.selectedZoneIndex = null;
  WB.draggingPointIndex = null;

  WB.showAllMode = false;
})();
