// QMS Pro bootstrap - waits for DOM readiness and runs init once.
(function(){
  let booted = false;
  function boot() {
    if(booted) return;
    if(typeof init !== 'function') {
      console.warn('QMS Pro init() bulunamadı. Uygulama başlatılamadı.');
      return;
    }
    booted = true;
    init();
  }

  if(document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once:true });
  } else {
    boot();
  }
})();
