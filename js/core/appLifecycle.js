// QMS Pro — Application lifecycle, session screen switching and UI refresh.

let appKeyboardShortcutsBound = false;

function bindAppKeyboardShortcuts() {
  if(appKeyboardShortcutsBound) return;
  document.addEventListener('keydown', (e) => {
    if(e.key !== 'Enter' || !document.body.classList.contains('app-locked')) return;
    const active = document.activeElement;
    if(active && ['login-email','login-password'].includes(active.id)) loginApp(false);
    if(active && ['register-name','register-email','register-password','register-password2'].includes(active.id)) registerAccount();
  });
  appKeyboardShortcutsBound = true;
}

function init() {
  bindAppKeyboardShortcuts();
  const d = new Date().toISOString().split('T')[0];
  ['fr-tarih','kv-tarih','f-tarih','f-etkinlik-tarih','au-date','qc-date','doc-review','imp-due','resp-review','supplier-eval-date','competency-date','competency-due','advanced-date'].forEach(id => {
    const el = document.getElementById(id);
    if(el && !el.value) el.value = d;
  });

  const session = getSession();
  if(session) loadState(session.email);
  else resetState(false);

  if(typeof loadAISettings === 'function') loadAISettings();
  refreshAppUI();
  if(session) showApp(session, false);
  else showLogin();
}

function refreshAppUI() {
  updateApiUI();
  updateSessionUI();
  refreshStokSelect();
  renderStokTable();
  renderFireAnaliz();
  renderKavAnaliz();
  renderKayitlar();
  renderSikayetPanel();
  renderAuditPanel();
  renderQCPanel();
  renderDocumentPanel();
  if(typeof renderResponsibilityPanel === 'function') renderResponsibilityPanel();
  if(typeof renderSupplierPanel === 'function') renderSupplierPanel();
  if(typeof renderCompetencyPanel === 'function') renderCompetencyPanel();
  if(typeof renderAdvancedAnalysisPanel === 'function') renderAdvancedAnalysisPanel();
  renderKpiPanel();
  renderImprovementPanel();
  if(typeof updateQualityScopeDashboard === 'function') updateQualityScopeDashboard();
  updateBadges();
  if(typeof updateQualityScopeBadges === 'function') updateQualityScopeBadges();
}

// ── SESSION, ACCOUNT & USER DATA ──
function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function safeUserKey(email) {
  return normalizeEmail(email).replace(/[^a-z0-9._@-]/g, '_') || 'guest';
}


function currentUserEmail() {
  return normalizeEmail(getSession()?.email || '');
}

function hardScrollTop() {
  try { window.scrollTo({ top: 0, left: 0, behavior: 'auto' }); }
  catch(e) { window.scrollTo(0, 0); }
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  const main = document.querySelector('.main');
  if(main) main.scrollTop = 0;
}

function checkSession() {
  const session = getSession();
  if(session) showApp(session);
  else showLogin();
}

function showLogin() {
  hardScrollTop();
  document.body.classList.add('app-locked');
  document.body.classList.remove('platform-admin-session');
  const platformHome = document.getElementById('platform-privacy-home');
  if(platformHome) platformHome.style.display = 'none';
  const screen = document.getElementById('login-screen');
  if(screen) screen.style.display = 'flex';
  const password = document.getElementById('login-password');
  if(password) password.value = '';
  setAuthMode('login');
  updateSessionUI(null);
}

function showApp(session, shouldLoad = true) {
  if(shouldLoad) {
    if(normalizeRole(session?.role) === 'platform_admin') {
      resetState(false);
      demoMode = false;
      if(typeof loadAISettings === 'function') loadAISettings();
      refreshAppUI();
    } else {
      loadState(session.email);
      if(typeof loadAISettings === 'function') loadAISettings();
      refreshAppUI();
    }
  }
  document.body.classList.remove('app-locked');
  hardScrollTop();
  document.body.classList.toggle('platform-admin-session', normalizeRole(session?.role) === 'platform_admin');
  const screen = document.getElementById('login-screen');
  if(screen) screen.style.display = 'none';
  clearLoginError();
  updateSessionUI(session);
  if(typeof userRequiresPasswordChange === 'function' && userRequiresPasswordChange(session?.email)) {
    setTimeout(() => openForcedPasswordChangeModal(), 80);
  } else {
    openRoleLandingPanel(session);
  }
}

function openRoleLandingPanel(session = getSession()) {
  if(!session) return;
  const role = normalizeRole(session.role || 'operator');
  setTimeout(() => {
    hardScrollTop();
    if(role === 'platform_admin') {
      if(typeof openRoleAdminModal === 'function') openRoleAdminModal();
      return;
    }
    if(role === 'company_admin') {
      // Firma yöneticisi doğrudan dashboard'a iner.
      // Yetki yönetimi üst bardaki "Firma & Yetki" butonundan açılır.
      // Böylece demo veri yüklendiğinde modal arkada paneli kapatmaz.
      showPanel('dashboard', null);
      return;
    }
    if(role === 'quality_manager' || role === 'quality_specialist') {
      showPanel('kayitlar', null);
      return;
    }
    showPanel('dof', null);
  }, 80);
}
