// ── MOBİL AI MODU SEÇİCİ ──
function setMobileAIMode(mode) {
  // Desktop select ile senkronize et
  const sel = document.getElementById('ai-mode-select');
  if (sel) {
    sel.value = mode;
    if (typeof syncAISettingsUI === 'function') syncAISettingsUI();
    if (typeof saveAISettings === 'function') saveAISettings();
  }
  syncMobileAIMode(mode);
}

function syncMobileAIMode(mode) {
  const activeMode = mode || (document.getElementById('ai-mode-select') || {}).value || 'demo';
  // Buton active durumları
  ['demo', 'local', 'proxy'].forEach(m => {
    const btn = document.getElementById('mob-ai-opt-' + m);
    if (btn) btn.classList.toggle('active', m === activeMode);
  });
  // Badge güncelle
  const badge = document.getElementById('mobile-ai-mode-badge');
  if (badge) {
    const labels = { demo: 'demo', local: 'local key', proxy: 'proxy' };
    badge.textContent = labels[activeMode] || activeMode;
  }
}

// Desktop select değişince mobili de güncelle
document.addEventListener('DOMContentLoaded', function () {
  const sel = document.getElementById('ai-mode-select');
  if (sel) {
    sel.addEventListener('change', function () { syncMobileAIMode(this.value); });
    // İlk yüklemede senkronize et
    syncMobileAIMode(sel.value);
  }
  // localStorage'dan okunan ayarla da senkronize et (saveAISettings sonrası)
  const stored = localStorage.getItem('qms_ai_mode') || 'demo';
  syncMobileAIMode(stored);
});

// ── UI helpers — küçük yardımcı fonksiyonlar ──


function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg) {
  const toast = document.createElement('div');
  toast.className = 'alert alert-ok';
  toast.style.position = 'fixed';
  toast.style.right = '18px';
  toast.style.bottom = '18px';
  toast.style.zIndex = '300';
  toast.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px"><polyline points="20 6 9 17 4 12"/></svg>${msg}`;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

// ── NAV ──
function scrollAppToTop() {
  requestAnimationFrame(() => {
    try { window.scrollTo({ top: 0, left: 0, behavior: 'auto' }); }
    catch(e) { window.scrollTo(0, 0); }
    const main = document.querySelector('.main');
    if(main) main.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  });
}

function showPanel(id, navEl) {
  const target = document.getElementById('panel-' + id);
  if(!target) {
    console.warn('Panel bulunamadı:', id);
    if(typeof showToast === 'function') showToast('Panel bulunamadı: ' + id);
    return;
  }
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  target.classList.add('active');
  if(navEl) navEl.classList.add('active');
  else {
    document.querySelectorAll('.nav-item').forEach(n => {
      if(n.getAttribute('onclick') && n.getAttribute('onclick').includes("'"+id+"'")) n.classList.add('active');
    });
  }
  if(id === 'dashboard' && typeof updateDashboard === 'function') updateDashboard();
  if(id === 'kayitlar' && typeof renderKayitlar === 'function') renderKayitlar();
  if(id === 'sikayet' && typeof renderSikayetPanel === 'function') renderSikayetPanel();
  if(id === 'stok') { if(typeof refreshStokSelect === 'function') refreshStokSelect(); if(typeof renderStokTable === 'function') renderStokTable(); }
  if(id === 'fire' && typeof renderFireAnaliz === 'function') renderFireAnaliz();
  if(id === 'kavanoz' && typeof renderKavAnaliz === 'function') renderKavAnaliz();
  if(id === 'audit' && typeof renderAuditPanel === 'function') renderAuditPanel();
  if(id === 'qc' && typeof renderQCPanel === 'function') renderQCPanel();
  if(id === 'docs' && typeof renderDocumentPanel === 'function') renderDocumentPanel();
  if(id === 'responsibility' && typeof renderResponsibilityPanel === 'function') renderResponsibilityPanel();
  if(id === 'supplier' && typeof renderSupplierPanel === 'function') renderSupplierPanel();
  if(id === 'competency' && typeof renderCompetencyPanel === 'function') renderCompetencyPanel();
  if(id === 'advanced' && typeof renderAdvancedAnalysisPanel === 'function') renderAdvancedAnalysisPanel();
  if(id === 'kpi' && typeof renderKpiPanel === 'function') renderKpiPanel();
  if(id === 'improvement' && typeof renderImprovementPanel === 'function') renderImprovementPanel();
  if(id === 'platform' && typeof renderPlatformAdminHome === 'function') renderPlatformAdminHome();
  if(id === 'ai' && typeof checkAiKey === 'function') checkAiKey();
  if(typeof toggleMobileMenu === 'function') toggleMobileMenu(false);
  if(typeof scrollAppToTop === 'function') scrollAppToTop();
}

// ── ALERTS ──
function showAlert(id, msg, type) {
  const el = document.getElementById(id);
  const icons = {ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px"><polyline points="20 6 9 17 4 12"/></svg>', warn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'};
  el.className = 'alert ' + (type === 'ok' ? 'alert-ok' : 'alert-warn');
  el.innerHTML = (icons[type] || icons.warn) + msg;
  el.style.display = 'flex';
  setTimeout(() => el.style.display = 'none', 4000);
}


// ── MOBILE MENU ──
function toggleMobileMenu(force) {
  const shouldOpen = typeof force === 'boolean' ? force : !document.body.classList.contains('mobile-menu-open');
  document.body.classList.toggle('mobile-menu-open', shouldOpen);
  const btn = document.querySelector('.mobile-menu-btn');
  if(btn) btn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
}

document.addEventListener('keydown', (e) => {
  if(e.key === 'Escape') toggleMobileMenu(false);
});
