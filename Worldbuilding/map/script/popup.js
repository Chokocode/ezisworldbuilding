/* =========================================================
   WB MAP POPUP
   ========================================================= */
(function(){
  const WB = window.WBMap;

  WB.Popup = {
    open(idx){
      const z = WB.zones[idx]; if (!z) return;
      WB.DOM.zonePopupTitle.textContent = z.name || `Zone ${idx+1}`;
      WB.DOM.zonePopupDesc.innerHTML = z.desc || '';
      WB.DOM.zonePopup.style.display = 'block';
      WB.DOM.zoneToolbar.style.display = 'none';
      WB.DOM.zonePopupDesc.setAttribute('contenteditable','false');
    },

    close(){
      if (WB.DOM.zonePopup) WB.DOM.zonePopup.style.display = 'none';
    },

    saveEdit(){
      const idx = WB.selectedZoneIndex;
      if (idx===null) return;
      WB.zones[idx].desc = WB.DOM.zonePopupDesc.innerHTML;
      WB.zones[idx].name = WB.DOM.zonePopupTitle.textContent || WB.zones[idx].name;
      WB.Storage.saveZones();
      WB.postToParent('zoneUpdated', { zone: WB.zones[idx] });
    },

    bind(){
      if (WB.DOM.zonePopupClose){
        WB.DOM.zonePopupClose.addEventListener('click', () => {
          WB.Popup.saveEdit();
          WB.Popup.close();
        });
      }

      if (WB.DOM.zonePopupEdit){
        WB.DOM.zonePopupEdit.addEventListener('click', () => {
          if (WB.DOM.zoneToolbar.style.display === 'none'){
            WB.DOM.zoneToolbar.style.display = 'block';
            WB.DOM.zonePopupDesc.setAttribute('contenteditable','true');
            WB.DOM.zonePopupDesc.focus();
          } else {
            WB.Popup.saveEdit();
            WB.DOM.zoneToolbar.style.display = 'none';
            WB.DOM.zonePopupDesc.setAttribute('contenteditable','false');
          }
        });
      }

      if (WB.DOM.fontSizeSelect){
        WB.DOM.fontSizeSelect.addEventListener('change', () => {
          document.execCommand('fontSize', false, WB.DOM.fontSizeSelect.value);
          WB.Popup.saveEdit();
        });
      }

      document.querySelectorAll('#zone-toolbar [data-cmd]').forEach(btn=>{
        btn.addEventListener('click', () => {
          document.execCommand(btn.getAttribute('data-cmd'), false, null);
          WB.Popup.saveEdit();
        });
      });
    }
  };
})();
