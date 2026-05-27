
// QMS Pro — Platform setup request module
// Keeps public company setup requests separate from the main app logic.
// Supabase migration later: this maps to a public setup_requests table.

(function(){
  const fallbackKey = 'qms_pro_pending_setup_requests_v1';
  function pendingKey(){
    try { return typeof PENDING_SETUP_KEY !== 'undefined' ? PENDING_SETUP_KEY : fallbackKey; }
    catch(e){ return fallbackKey; }
  }
  function safeNow(){
    try { return typeof nowISO === 'function' ? nowISO() : new Date().toISOString(); }
    catch(e){ return new Date().toISOString(); }
  }
  function clean(v){ return String(v || '').trim(); }
  function emailClean(v){
    try { return typeof normalizeEmail === 'function' ? normalizeEmail(v) : clean(v).toLowerCase(); }
    catch(e){ return clean(v).toLowerCase(); }
  }

  window.openSetupRequestModal = function(){
    const modal = document.getElementById('setup-request-modal');
    if(modal) modal.classList.add('open');
  };

  window.closeSetupRequestModal = function(){
    const modal = document.getElementById('setup-request-modal');
    if(modal) modal.classList.remove('open');
  };

  window.getSetupRequestsSafe = function(){
    try {
      const raw = localStorage.getItem(pendingKey());
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch(e) {
      return [];
    }
  };

  window.saveSetupRequestsSafe = function(requests){
    localStorage.setItem(pendingKey(), JSON.stringify(requests || []));
  };

  window.submitSetupRequest = function(){
    const companyName = clean(document.getElementById('setup-company-name')?.value);
    const contactName = clean(document.getElementById('setup-contact-name')?.value);
    const email = emailClean(document.getElementById('setup-email')?.value);
    const sector = clean(document.getElementById('setup-sector')?.value);
    const plan = clean(document.getElementById('setup-plan')?.value) || 'Trial';
    const need = clean(document.getElementById('setup-need')?.value);
    const note = clean(document.getElementById('setup-note')?.value);

    if(companyName.length < 2 || contactName.length < 2 || !email) {
      alert('Firma adı, yetkili ad soyad ve e-posta zorunludur.');
      return;
    }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('Geçerli bir e-posta yaz.');
      return;
    }

    const requests = window.getSetupRequestsSafe();
    const duplicate = requests.some(r =>
      (r.status || 'pending') === 'pending' &&
      (emailClean(r.email) === email || clean(r.companyName).toLocaleLowerCase('tr-TR') === companyName.toLocaleLowerCase('tr-TR'))
    );
    if(duplicate) {
      alert('Bu firma veya e-posta için zaten açık bir kurulum talebi var.');
      return;
    }

    const request = {
      id: 'req-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      companyName, contactName, email, sector,
      plan, need,
      note: [note, need ? `Öncelikli ihtiyaç: ${need}` : ''].filter(Boolean).join(' · '),
      requestedAt: safeNow(),
      status: 'pending',
      source: 'public_setup_form'
    };

    requests.unshift(request);
    window.saveSetupRequestsSafe(requests);

    ['setup-company-name','setup-contact-name','setup-email','setup-sector','setup-note'].forEach(id => {
      const el = document.getElementById(id);
      if(el) el.value = '';
    });
    window.closeSetupRequestModal();

    try {
      if(typeof addPlatformLog === 'function') addPlatformLog('Yeni kurulum başvurusu', `${companyName} başvurusu alındı.`);
      if(typeof renderPlatformAdminHome === 'function') renderPlatformAdminHome();
    } catch(e) {}

    alert('Başvurun alındı. Platform Admin onayladığında kurum hesabı oluşturulabilir.');
  };
})();
