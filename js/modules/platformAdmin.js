// ── MULTI-COMPANY / SAAS DEMO LAYER ─────────────────────────────
// Bu katman GitHub Pages demo sürümünde çok firmalı çalışma alanını simüle eder.
// Canlı sistemde aynı mantık Supabase Auth + companies + company_members + RLS ile kurulmalıdır.
const COMPANIES_KEY = 'qms_pro_companies_v1';
const DELETED_COMPANIES_KEY = 'qms_pro_deleted_companies_v1';
const PLATFORM_LOG_KEY = 'qms_pro_platform_logs_v1';
const PENDING_SETUP_KEY = 'qms_pro_pending_setup_requests_v1';
const CREDENTIAL_DRAFTS_KEY = 'qms_pro_credential_mail_drafts_v1';
const SITE_LOGIN_DOMAIN = 'qmspro.site';
const ACTIVE_COMPANY_KEY = 'qms_pro_active_company_v1';
const COMPANY_STATE_PREFIX = 'qms_pro_company_state_v1';
const DEFAULT_COMPANY_ID = 'demo-gida';
const PLATFORM_COMPANY_ID = 'platform-owner';

const DEFAULT_COMPANIES = [
  { id: DEFAULT_COMPANY_ID, name: 'Demo Gıda A.Ş.', status: 'active', plan: 'Demo', ownerEmail: 'company.admin@qmspro.demo', createdAt: '2026-05-01T09:00:00.000Z' },
  { id: 'ege-foods', name: 'Ege Foods', status: 'active', plan: 'Trial', ownerEmail: '', createdAt: '2026-05-03T10:00:00.000Z' },
  { id: 'izmir-konserve', name: 'İzmir Konserve', status: 'active', plan: 'Trial', ownerEmail: '', createdAt: '2026-05-04T10:00:00.000Z' },
  { id: 'freshpack-gida', name: 'FreshPack Gıda', status: 'active', plan: 'Trial', ownerEmail: '', createdAt: '2026-05-05T10:00:00.000Z' }
];

const SYSTEM_USER_COMPANIES = {
  'operator@qmspro.demo': DEFAULT_COMPANY_ID,
  'quality@qmspro.demo': DEFAULT_COMPANY_ID,
  'manager@qmspro.demo': DEFAULT_COMPANY_ID,
  'company.admin@qmspro.demo': DEFAULT_COMPANY_ID,
  'admin@qmspro.demo': PLATFORM_COMPANY_ID
};

function slugifyCompanyName(name) {
  const base = String(name || 'firma')
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'firma';
  return base.slice(0, 36);
}

function ensureCompanies() {
  let companies = [];
  try {
    companies = JSON.parse(localStorage.getItem(COMPANIES_KEY) || '[]');
    if(!Array.isArray(companies)) companies = [];
  } catch(e) { companies = []; }

  let deletedIds = [];
  try {
    deletedIds = JSON.parse(localStorage.getItem(DELETED_COMPANIES_KEY) || '[]');
    if(!Array.isArray(deletedIds)) deletedIds = [];
  } catch(e) { deletedIds = []; }

  const byId = new Map(companies.filter(c => !deletedIds.includes(c.id)).map(c => [c.id, c]));
  DEFAULT_COMPANIES.forEach(c => {
    if(!deletedIds.includes(c.id) && !byId.has(c.id)) byId.set(c.id, {...c});
  });
  companies = Array.from(byId.values()).map(c => ({
    id: c.id || slugifyCompanyName(c.name),
    name: c.name || 'İsimsiz Firma',
    status: c.status || 'active',
    plan: c.plan || 'Trial',
    ownerEmail: normalizeEmail(c.ownerEmail || ''),
    ownerPersonalEmail: normalizeEmail(c.ownerPersonalEmail || c.personalEmail || ''),
    credentialDraftId: c.credentialDraftId || '',
    createdAt: c.createdAt || nowISO(),
    updatedAt: c.updatedAt || c.createdAt || nowISO()
  }));
  localStorage.setItem(COMPANIES_KEY, JSON.stringify(companies));
  return companies;
}

function getCompanies() { return ensureCompanies(); }
function saveCompanies(companies) { localStorage.setItem(COMPANIES_KEY, JSON.stringify(companies || [])); }
function getCompany(companyId) { const companies = getCompanies(); return companies.find(c => c.id === companyId) || companies[0] || null; }
function companyName(companyId = currentCompanyId()) { return getCompany(companyId)?.name || 'Firma seçilmedi'; }

function getPlatformLogs() {
  try {
    const logs = JSON.parse(localStorage.getItem(PLATFORM_LOG_KEY) || '[]');
    return Array.isArray(logs) ? logs : [];
  } catch(e) { return []; }
}

function addPlatformLog(action, detail = '') {
  const logs = getPlatformLogs();
  logs.unshift({
    at: nowISO(),
    actor: currentActor().email || 'platform',
    action,
    detail
  });
  localStorage.setItem(PLATFORM_LOG_KEY, JSON.stringify(logs.slice(0, 30)));
}


function getPendingSetupRequests() {
  const defaults = [
    {
      id: 'req-ege-organik',
      companyName: 'Ege Organik Gıda',
      contactName: 'Ayşe Demir',
      email: 'ayse.demir@egeorganik.com',
      sector: 'Konserve / sebze işleme',
      plan: 'Trial',
      note: 'DÖF ve şikayet süreçlerini denemek istiyor.',
      requestedAt: '2026-05-21T10:30:00.000Z',
      status: 'pending'
    },
    {
      id: 'req-mavi-paket',
      companyName: 'Mavi Paketleme',
      contactName: 'Mert Kaya',
      email: 'mert.kaya@mavipaket.com',
      sector: 'Paketleme / cam ambalaj',
      plan: 'Trial',
      note: 'Cam ambalaj kırılma takibi için kurulum talebi.',
      requestedAt: '2026-05-22T14:15:00.000Z',
      status: 'pending'
    },
    {
      id: 'req-fresh-dairy',
      companyName: 'Fresh Dairy Lab',
      contactName: 'Selin Arı',
      email: 'selin.ari@freshdairy.com',
      sector: 'Süt ürünleri',
      plan: 'Demo',
      note: 'Kalite ekibi için demo hesap açılması istendi.',
      requestedAt: '2026-05-24T09:45:00.000Z',
      status: 'pending'
    }
  ];
  try {
    const raw = localStorage.getItem(PENDING_SETUP_KEY);
    if(!raw) {
      localStorage.setItem(PENDING_SETUP_KEY, JSON.stringify(defaults));
      return defaults;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaults;
  } catch(e) {
    return defaults;
  }
}

function savePendingSetupRequests(requests) {
  localStorage.setItem(PENDING_SETUP_KEY, JSON.stringify(requests || []));
}

function pendingSetupRequests() {
  return getPendingSetupRequests().filter(r => (r.status || 'pending') === 'pending');
}

function platformAdminStats() {
  const companies = getCompanies();
  const users = getAllUsers();
  const managerCount = users.filter(u => u.role === 'company_admin').length;
  const pendingCount = pendingSetupRequests().length;
  return {
    totalCompanies: companies.length,
    activeCompanies: companies.filter(c => (c.status || 'active') === 'active').length,
    managerCount,
    pendingCount
  };
}

function scrollToPendingSetup() {
  const el = document.getElementById('pending-setup-panel');
  if(el) el.scrollIntoView({behavior:'smooth', block:'start'});
}

function generateTempPassword() {
  return 'QMS-' + Math.random().toString(36).slice(2, 8).toUpperCase();
}

function generateCompanyAdminLoginEmail(companyName, preferredLocal = '') {
  const preferred = normalizeEmail(preferredLocal || '');
  const baseLocal = preferred && preferred.includes('@')
    ? preferred.split('@')[0]
    : `${slugifyCompanyName(companyName || 'firma')}.admin`;
  const cleanLocal = String(baseLocal || 'firma.admin')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '.')
    .replace(/^\.+|\.+$/g, '') || 'firma.admin';
  let local = cleanLocal.slice(0, 42) || 'firma.admin';
  let email = `${local}@${SITE_LOGIN_DOMAIN}`;
  let suffix = 2;
  while(findUserByEmail(email)) {
    email = `${local}.${suffix++}@${SITE_LOGIN_DOMAIN}`;
  }
  return email;
}

function syncPlatformCompanyEmailSuggestion() {
  if(!isPlatformAdmin()) return;
  const companyName = String(document.getElementById('new-company-name')?.value || '').trim();
  const loginEl = document.getElementById('new-company-manager-login-email');
  if(!loginEl) return;
  const current = normalizeEmail(loginEl.value || '');
  if(current && !current.endsWith('@' + SITE_LOGIN_DOMAIN)) return;
  if(companyName.length >= 2) loginEl.value = generateCompanyAdminLoginEmail(companyName);
}

function getCredentialDrafts() {
  try {
    const drafts = JSON.parse(localStorage.getItem(CREDENTIAL_DRAFTS_KEY) || '[]');
    return Array.isArray(drafts) ? drafts : [];
  } catch(e) { return []; }
}

function saveCredentialDrafts(drafts) {
  localStorage.setItem(CREDENTIAL_DRAFTS_KEY, JSON.stringify(drafts || []));
}

function credentialSubject(companyName) {
  return `QMS Pro giriş bilgileriniz - ${companyName}`;
}

function buildCredentialEmailBody({companyName, managerName, loginEmail, tempPassword}) {
  return `Merhaba ${managerName || 'Firma Yöneticisi'},

${companyName} için QMS Pro firma yönetici hesabınız oluşturulmuştur.

Giriş e-postası: ${loginEmail}
Geçici şifre: ${tempPassword}

İlk girişten sonra sistem güvenlik amacıyla yeni şifre belirlemenizi isteyecektir.
Lütfen geçici şifreyi yalnızca ilk giriş için kullanın ve yeni şifrenizi kimseyle paylaşmayın.

QMS Pro üzerinden DÖF/CAPA, şikayet, doküman, iç tetkik, kalite kontrol ve aksiyon süreçlerinizi firma çalışma alanınız içinde yönetebilirsiniz.

İyi çalışmalar,
QMS Pro Platform Ekibi`;
}

function createCredentialDraft({companyId, companyName, managerName, loginEmail, personalEmail, tempPassword, source = 'manual'}) {
  const draft = {
    id: 'cred-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    type: 'company_admin_credentials',
    companyId,
    companyName,
    managerName,
    loginEmail: normalizeEmail(loginEmail),
    personalEmail: normalizeEmail(personalEmail),
    subject: credentialSubject(companyName),
    body: buildCredentialEmailBody({companyName, managerName, loginEmail, tempPassword}),
    status: 'draft',
    source,
    createdAt: nowISO(),
    createdBy: currentActor().email || 'platform'
  };
  const drafts = getCredentialDrafts();
  drafts.unshift(draft);
  saveCredentialDrafts(drafts.slice(0, 80));
  return draft;
}

function renderCredentialDrafts(drafts = getCredentialDrafts()) {
  if(!drafts.length) {
    return `<div class="empty-row">Henüz hazırlanmış giriş maili taslağı yok.</div>`;
  }
  return drafts.slice(0, 8).map(d => `<div class="credential-draft-row">
    <div class="credential-draft-main">
      <strong>${escapeHTML(d.companyName || 'Firma')}</strong>
      <span>Alıcı: ${escapeHTML(d.personalEmail || '—')} · Giriş: ${escapeHTML(d.loginEmail || '—')}</span>
      <em>${escapeHTML(d.status === 'sent' ? 'Manuel gönderildi işaretlendi' : 'Taslak hazır')} · ${formatDateTime(d.createdAt || nowISO())}</em>
    </div>
    <div class="credential-draft-actions">
      <button class="btn btn-ghost btn-sm" onclick="openCredentialDraftModal('${escapeHTML(d.id)}')" type="button">Taslağı Aç</button>
      <button class="btn btn-accent btn-sm" onclick="copyCredentialDraftById('${escapeHTML(d.id)}')" type="button">Kopyala</button>
      <button class="btn btn-ghost btn-sm" onclick="markCredentialDraftSent('${escapeHTML(d.id)}')" type="button">Gönderildi</button>
    </div>
  </div>`).join('');
}

function openCredentialDraftModal(draftId) {
  const draft = getCredentialDrafts().find(d => d.id === draftId);
  if(!draft) { alert('Mail taslağı bulunamadı.'); return; }
  const recipient = document.getElementById('credential-draft-recipient');
  const subject = document.getElementById('credential-draft-subject');
  const body = document.getElementById('credential-draft-body');
  const meta = document.getElementById('credential-draft-meta');
  const activeId = document.getElementById('credential-draft-active-id');
  if(recipient) recipient.value = draft.personalEmail || '';
  if(subject) subject.value = draft.subject || '';
  if(body) body.value = draft.body || '';
  if(meta) meta.textContent = `${draft.companyName || 'Firma'} · ${draft.loginEmail || ''}`;
  if(activeId) activeId.value = draft.id;
  const modal = document.getElementById('credential-draft-modal');
  if(modal) modal.classList.add('open');
}

function closeCredentialDraftModal() {
  const modal = document.getElementById('credential-draft-modal');
  if(modal) modal.classList.remove('open');
}

async function copyCredentialDraftById(draftId) {
  const draft = getCredentialDrafts().find(d => d.id === draftId);
  if(!draft) { alert('Mail taslağı bulunamadı.'); return; }
  const text = `Kime: ${draft.personalEmail}
Konu: ${draft.subject}

${draft.body}`;
  try {
    await navigator.clipboard.writeText(text);
    showToast('Mail taslağı panoya kopyalandı.');
  } catch(e) {
    prompt('Mail taslağını kopyalayın:', text);
  }
}

function copyOpenCredentialDraft() {
  const id = document.getElementById('credential-draft-active-id')?.value || '';
  copyCredentialDraftById(id);
}

function markCredentialDraftSent(draftId) {
  const drafts = getCredentialDrafts();
  const idx = drafts.findIndex(d => d.id === draftId);
  if(idx < 0) { alert('Mail taslağı bulunamadı.'); return; }
  drafts[idx] = {...drafts[idx], status:'sent', sentMarkedAt: nowISO(), sentMarkedBy: currentActor().email || 'platform'};
  saveCredentialDrafts(drafts);
  renderPlatformAdminHome();
  renderRoleAdminRows();
  showToast('Mail taslağı manuel gönderildi olarak işaretlendi.');
}

function createCompanyAdminUser({company, managerName, loginEmail, personalEmail, tempPassword, sourceRequestId = '', source = 'manual'}) {
  const cleanLogin = normalizeEmail(loginEmail);
  const cleanPersonal = normalizeEmail(personalEmail);
  return sha256(String(tempPassword)).then(passwordHash => {
    const users = getRegisteredUsers();
    users.push({
      email: cleanLogin,
      personalEmail: cleanPersonal,
      name: managerName,
      role: 'company_admin',
      companyId: company.id,
      passwordHash,
      mustChangePassword: true,
      tempPasswordCreatedAt: nowISO(),
      createdAt: nowISO(),
      createdBy: currentActor().email,
      sourceRequestId
    });
    saveRegisteredUsers(users);
    const draft = createCredentialDraft({
      companyId: company.id,
      companyName: company.name,
      managerName,
      loginEmail: cleanLogin,
      personalEmail: cleanPersonal,
      tempPassword,
      source
    });
    const companies = getCompanies().map(c => c.id === company.id
      ? {...c, ownerEmail: cleanLogin, ownerPersonalEmail: cleanPersonal, credentialDraftId: draft.id, updatedAt: nowISO()}
      : c
    );
    saveCompanies(companies);
    return draft;
  });
}

function renderPendingSetupRequests(requests = pendingSetupRequests()) {
  if(!requests.length) {
    return `<div class="empty-row">Kurulum bekleyen talep yok. Yeni gelen firma talepleri burada listelenir.</div>`;
  }
  return requests.map(r => `<div class="pending-request-row">
    <div class="pending-main">
      <strong>${escapeHTML(r.companyName || 'Firma adı yok')}</strong>
      <span>${escapeHTML(r.contactName || 'Yetkili yok')} · ${escapeHTML(r.email || '')}</span>
      <em>${escapeHTML(r.sector || 'Sektör belirtilmedi')} · ${escapeHTML(r.plan || 'Trial')} · ${formatDateTime(r.requestedAt || nowISO())}</em>
      ${r.note ? `<p>${escapeHTML(r.note)}</p>` : ''}
    </div>
    <div class="pending-actions">
      <button class="btn btn-accent btn-sm" onclick="approveSetupRequest('${escapeHTML(r.id)}')" type="button">Kurum Hesabı Aç</button>
      <button class="btn btn-ghost btn-sm" onclick="fillSetupRequestToForm('${escapeHTML(r.id)}')" type="button">Forma Aktar</button>
      <button class="company-delete-btn pending-reject-btn" onclick="rejectSetupRequest('${escapeHTML(r.id)}')" type="button">Talebi Kapat</button>
    </div>
  </div>`).join('');
}

async function approveSetupRequest(requestId) {
  if(!isPlatformAdmin()) { alert('Bu işlem için Platform Admin rolü gerekir.'); return; }
  const requests = getPendingSetupRequests();
  const req = requests.find(r => r.id === requestId);
  if(!req) { alert('Kurulum talebi bulunamadı.'); return; }
  const personalEmail = normalizeEmail(req.email || '');
  const loginEmail = generateCompanyAdminLoginEmail(req.companyName, personalEmail);
  if(findUserByEmail(loginEmail)) { alert('Bu QMS Pro giriş e-postası ile zaten kullanıcı var.'); return; }
  if(getCompanies().some(c => c.name.toLocaleLowerCase('tr-TR') === String(req.companyName || '').toLocaleLowerCase('tr-TR'))) {
    alert('Bu firma adıyla zaten bir çalışma alanı var.');
    return;
  }
  const suggested = generateTempPassword();
  const password = prompt(`${req.companyName} için Firma Yöneticisi geçici şifresi:

QMS Pro giriş e-postası: ${loginEmail}
Kişisel mail: ${personalEmail}`, suggested);
  if(password === null) return;
  if(String(password).length < 6) { alert('Geçici şifre en az 6 karakter olmalı.'); return; }

  try {
    const company = createLocalCompany(req.companyName, loginEmail);
    const draft = await createCompanyAdminUser({
      company,
      managerName: req.contactName || req.email,
      loginEmail,
      personalEmail,
      tempPassword: String(password),
      sourceRequestId: req.id,
      source: 'setup_request'
    });

    const updated = requests.map(r => r.id === requestId
      ? {...r, status:'approved', approvedAt: nowISO(), companyId: company.id, loginEmail, personalEmail, credentialDraftId: draft.id}
      : r
    );
    savePendingSetupRequests(updated);
    addPlatformLog('Kurulum talebi onaylandı', `${company.name} firması açıldı. Giriş hesabı: ${loginEmail}. Taslak alıcısı: ${personalEmail}.`);
    switchActiveCompany(company.id);
    renderPlatformAdminHome();
    renderRoleAdminRows();
    showToast(`${company.name} için kurum hesabı açıldı ve mail taslağı hazırlandı.`);
    openCredentialDraftModal(draft.id);
  } catch(err) {
    alert(err.message || 'Kurum hesabı açılamadı.');
  }
}

function fillSetupRequestToForm(requestId) {
  if(!isPlatformAdmin()) return;
  const req = getPendingSetupRequests().find(r => r.id === requestId);
  if(!req) { alert('Kurulum talebi bulunamadı.'); return; }
  openRoleAdminModal();
  setTimeout(() => {
    const fields = {
      'new-company-name': req.companyName || '',
      'new-company-manager-name': req.contactName || '',
      'new-company-manager-login-email': generateCompanyAdminLoginEmail(req.companyName || '', req.email || ''),
      'new-company-manager-personal-email': req.email || '',
      'new-company-manager-password': generateTempPassword()
    };
    Object.entries(fields).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if(el) el.value = value;
    });
  }, 120);
}

function rejectSetupRequest(requestId) {
  if(!isPlatformAdmin()) return;
  const requests = getPendingSetupRequests();
  const req = requests.find(r => r.id === requestId);
  if(!req) return;
  const ok = confirm(`${req.companyName} kurulum talebi kapatılsın mı?`);
  if(!ok) return;
  savePendingSetupRequests(requests.map(r => r.id === requestId ? {...r, status:'closed', closedAt: nowISO()} : r));
  addPlatformLog('Kurulum talebi kapatıldı', `${req.companyName} kurulum talebi kapatıldı.`);
  renderPlatformAdminHome();
  showToast('Kurulum talebi kapatıldı.');
}

function renderPlatformAdminHome() {
  const wrap = document.getElementById('platform-admin-dynamic');
  if(!wrap) return;
  if(!isPlatformAdmin()) {
    wrap.innerHTML = '';
    return;
  }

  const companies = getCompanies();
  const users = getAllUsers();
  const stats = platformAdminStats();
  const logs = getPlatformLogs().length ? getPlatformLogs() : companies.slice(0, 4).map(c => ({
    at: c.createdAt || nowISO(),
    action: 'Firma kaydı hazır',
    detail: `${c.name} çalışma alanı platformda görünüyor.`
  }));
  const pending = pendingSetupRequests();
  const credentialDrafts = getCredentialDrafts();

  wrap.innerHTML = `
    <div class="platform-stat-grid">
      <div class="platform-stat-card"><span>Toplam Firma</span><strong>${stats.totalCompanies}</strong></div>
      <div class="platform-stat-card"><span>Aktif Firma</span><strong>${stats.activeCompanies}</strong></div>
      <div class="platform-stat-card"><span>Firma Yöneticisi</span><strong>${stats.managerCount}</strong></div>
      <button class="platform-stat-card platform-stat-button" onclick="scrollToPendingSetup()" type="button"><span>Kurulum Bekleyen</span><strong>${stats.pendingCount}</strong></button>
    </div>

    <div class="platform-admin-panel pending-setup-panel" id="pending-setup-panel">
      <div class="platform-panel-head">
        <div>
          <div class="privacy-eyebrow">Kurulum bekleyen</div>
          <h3>Gelen firma kurulum talepleri</h3>
        </div>
        <button class="btn btn-ghost btn-sm" onclick="openRoleAdminModal()">Manuel Kurulum</button>
      </div>
      <div class="pending-request-list">
        ${renderPendingSetupRequests(pending)}
      </div>
    </div>

    <div class="platform-admin-panel credential-drafts-panel" id="credential-drafts-panel">
      <div class="platform-panel-head">
        <div>
          <div class="privacy-eyebrow">Mail taslakları</div>
          <h3>Firma yöneticisi giriş bilgileri</h3>
        </div>
      </div>
      <div class="mini-help" style="margin-bottom:10px">Gerçek mail gönderimi şu an kapalıdır. Taslaklar kişisel e-postaya manuel gönderilmek üzere hazırlanır.</div>
      <div class="credential-draft-list">
        ${renderCredentialDrafts(credentialDrafts)}
      </div>
    </div>

    <div class="platform-admin-grid">
      <div class="platform-admin-panel">
        <div class="platform-panel-head">
          <div>
            <div class="privacy-eyebrow">Firma listesi</div>
            <h3>Platformdaki firmalar</h3>
          </div>
          <button class="btn btn-accent btn-sm" onclick="openRoleAdminModal()">Yeni Firma Oluştur</button>
        </div>
        <div class="platform-company-list">
          ${companies.length ? companies.map(c => {
            const managers = users.filter(u => u.companyId === c.id && u.role === 'company_admin');
            return `<div class="platform-company-row">
              <div class="platform-company-info">
                <strong>${escapeHTML(c.name)}</strong>
                <span>Firma yöneticisi: ${managers.length ? managers.map(m => escapeHTML(m.name || m.email)).join(', ') : 'Atanmadı'}</span>
              </div>
              <div class="platform-company-meta">
                <span class="status-pill">${escapeHTML(c.plan || 'Trial')}</span>
                <span class="status-pill">${escapeHTML((c.status || 'active') === 'active' ? 'Aktif' : c.status)}</span>
                <button class="company-delete-btn" onclick="deleteCompanyFromPlatform('${escapeHTML(c.id)}')" type="button">Sil</button>
              </div>
            </div>`;
          }).join('') : `<div class="empty-row">Henüz firma yok. Yeni firma oluşturarak başlayın.</div>`}
        </div>
      </div>

      <div class="platform-admin-panel">
        <div class="platform-panel-head">
          <div>
            <div class="privacy-eyebrow">Platform işlem geçmişi</div>
            <h3>Son yönetim işlemleri</h3>
          </div>
        </div>
        <div class="platform-log-list">
          ${logs.length ? logs.slice(0, 8).map(l => `<div class="platform-log-row">
            <strong>${escapeHTML(l.action || 'İşlem')}</strong>
            <span>${escapeHTML(l.detail || '')}</span>
            <em>${formatDateTime(l.at || nowISO())}</em>
          </div>`).join('') : `<div class="empty-row">Henüz platform işlemi yok.</div>`}
        </div>
      </div>
    </div>`;
}


function createLocalCompany(name, ownerEmail = '') {
  const cleanName = String(name || '').trim();
  if(cleanName.length < 2) throw new Error('Firma adı en az 2 karakter olmalıdır.');
  const companies = getCompanies();
  let id = slugifyCompanyName(cleanName);
  let suffix = 2;
  while(companies.some(c => c.id === id)) id = `${slugifyCompanyName(cleanName)}-${suffix++}`;
  try {
    const deletedIds = JSON.parse(localStorage.getItem(DELETED_COMPANIES_KEY) || '[]');
    if(Array.isArray(deletedIds) && deletedIds.includes(id)) {
      localStorage.setItem(DELETED_COMPANIES_KEY, JSON.stringify(deletedIds.filter(x => x !== id)));
    }
  } catch(e) {}
  const company = {
    id,
    name: cleanName,
    status: 'active',
    plan: 'Trial',
    ownerEmail: normalizeEmail(ownerEmail),
    ownerPersonalEmail: '',
    credentialDraftId: '',
    createdAt: nowISO(),
    updatedAt: nowISO(),
    createdBy: currentActor().email || normalizeEmail(ownerEmail)
  };
  companies.push(company);
  saveCompanies(companies);
  return company;
}

// Kayıtlı kullanıcıları artık companyId ile taşır; eski hesaplar Demo Gıda alanına alınır.
function getRegisteredUsers() {
  try {
    const users = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
    if(!Array.isArray(users)) return [];
    let changed = false;
    const normalized = users.map(u => {
      const next = {...u, email: normalizeEmail(u.email), role: normalizeRole(u.role || 'operator')};
      if(!next.companyId) { next.companyId = DEFAULT_COMPANY_ID; changed = true; }
      return next;
    });
    if(changed) saveRegisteredUsers(normalized);
    return normalized;
  } catch(e) { return []; }
}

function saveRegisteredUsers(users) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(users || []));
}

function companyExists(companyId) {
  return getCompanies().some(c => c.id === companyId);
}

function getAllUsers() {
  const system = SYSTEM_USERS.map(u => ({
    ...u,
    email: normalizeEmail(u.email),
    role: normalizeRole(u.role),
    companyId: SYSTEM_USER_COMPANIES[normalizeEmail(u.email)] || DEFAULT_COMPANY_ID,
    systemUser: true
  })).filter(u => u.role === 'platform_admin' || companyExists(u.companyId));
  const registered = getRegisteredUsers()
    .filter(u => companyExists(u.companyId))
    .map(u => ({...u, systemUser:false}));
  return [...system, ...registered];
}

function findUserByEmail(email) {
  const clean = normalizeEmail(email);
  return getAllUsers().find(u => normalizeEmail(u.email) === clean) || null;
}

function createSessionForUser(user) {
  const now = new Date();
  const role = normalizeRole(user.role || 'operator');
  const companyId = user.companyId || SYSTEM_USER_COMPANIES[normalizeEmail(user.email)] || DEFAULT_COMPANY_ID;
  const activeCompanyId = role === 'platform_admin'
    ? (localStorage.getItem(ACTIVE_COMPANY_KEY) || DEFAULT_COMPANY_ID)
    : companyId;
  return {
    email: normalizeEmail(user.email),
    name: user.name,
    role,
    companyId,
    activeCompanyId,
    loginAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS).toISOString(),
    token: makeSessionToken()
  };
}

function getSession() {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if(!raw) return null;
    if(!raw.expiresAt || Date.now() > Date.parse(raw.expiresAt)) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    const knownUser = findUserByEmail(raw.email);
    if(!knownUser) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    const role = normalizeRole(knownUser.role || raw.role || 'operator');
    const companyId = knownUser.companyId || raw.companyId || DEFAULT_COMPANY_ID;
    const activeCompanyId = role === 'platform_admin'
      ? (raw.activeCompanyId || localStorage.getItem(ACTIVE_COMPANY_KEY) || DEFAULT_COMPANY_ID)
      : companyId;
    return {
      ...raw,
      email: normalizeEmail(raw.email),
      name: raw.name || knownUser.name,
      role,
      companyId,
      activeCompanyId,
      passwordChangeRequired: Boolean(knownUser.mustChangePassword)
    };
  } catch(e) {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function currentCompanyId() {
  const session = getSession();
  const companies = getCompanies();
  const firstCompanyId = companies[0]?.id || '';
  if(!session) return firstCompanyId;
  if(session.role === 'platform_admin') {
    const active = session.activeCompanyId || localStorage.getItem(ACTIVE_COMPANY_KEY) || firstCompanyId;
    return companyExists(active) ? active : firstCompanyId;
  }
  return companyExists(session.companyId) ? session.companyId : firstCompanyId;
}

function companyStateKey(companyId = currentCompanyId()) {
  const clean = String(companyId || DEFAULT_COMPANY_ID).replace(/[^a-z0-9_-]/gi, '_');
  return `${COMPANY_STATE_PREFIX}::${clean}`;
}

// Eski fonksiyon adıyla uyumluluk: veriler artık kullanıcıya değil firma çalışma alanına kaydedilir.
function userStateKey(email = currentUserEmail()) { return companyStateKey(currentCompanyId()); }

function migrateLegacyUserStateToCompany(email, companyId) {
  const legacyKey = `${STORAGE_KEY}::${safeUserKey(email)}`;
  const targetKey = companyStateKey(companyId);
  if(localStorage.getItem(targetKey)) return;
  const legacy = localStorage.getItem(legacyKey);
  if(legacy) localStorage.setItem(targetKey, legacy);
}

function loadState(email = currentUserEmail()) {
  resetState(false);
  const session = getSession();
  if(normalizeRole(session?.role) === 'platform_admin') {
    demoMode = false;
    return;
  }
  const user = findUserByEmail(email || session?.email || '');
  const companyId = user?.companyId || currentCompanyId();
  if(!companyId) return;
  if(user?.email) migrateLegacyUserStateToCompany(user.email, companyId);
  try {
    const raw = localStorage.getItem(companyStateKey(companyId));
    if(!raw) return;
    const s = JSON.parse(raw);
    dofList = Array.isArray(s.dofList) ? s.dofList : [];
    sikList = Array.isArray(s.sikList) ? s.sikList : [];
    stoklar = Array.isArray(s.stoklar) && s.stoklar.length ? s.stoklar : defaultStoklar();
    fireler = Array.isArray(s.fireler) ? s.fireler : [];
    kavlar = Array.isArray(s.kavlar) ? s.kavlar : [];
    auditRecords = Array.isArray(s.auditRecords) ? s.auditRecords : [];
    qcRecords = Array.isArray(s.qcRecords) ? s.qcRecords : [];
    documentRecords = Array.isArray(s.documentRecords) ? s.documentRecords : [];
    improvementRecords = Array.isArray(s.improvementRecords) ? s.improvementRecords : [];
    responsibilityRecords = Array.isArray(s.responsibilityRecords) ? s.responsibilityRecords : [];
    supplierRecords = Array.isArray(s.supplierRecords) ? s.supplierRecords : [];
    competencyRecords = Array.isArray(s.competencyRecords) ? s.competencyRecords : [];
    advancedAnalysisRecords = Array.isArray(s.advancedAnalysisRecords) ? s.advancedAnalysisRecords : [];
    dofCounter = Number(s.dofCounter) || (dofList.length + 1) || 1;
    demoMode = Boolean(s.demoMode);
    if(typeof normalizeDofList === 'function') normalizeDofList();
  } catch(e) {
    console.warn('Firma çalışma alanı verisi okunamadı:', e);
  }
}

function saveState() {
  const session = getSession();
  if(normalizeRole(session?.role) === 'platform_admin') return;
  const companyId = currentCompanyId();
  if(!companyId) return;
  localStorage.setItem(companyStateKey(companyId), JSON.stringify({
    companyId,
    dofList, sikList, stoklar, fireler, kavlar, auditRecords, qcRecords, documentRecords, improvementRecords, responsibilityRecords, supplierRecords, competencyRecords, advancedAnalysisRecords, dofCounter, demoMode,
    updatedAt: nowISO(),
    updatedBy: currentActor().email
  }));
}

function syncRegisterCompanyUI() {
  const checked = Boolean(document.getElementById('register-create-company')?.checked);
  const nameBlock = document.getElementById('register-company-name-block');
  const select = document.getElementById('register-company-select');
  if(nameBlock) nameBlock.style.display = checked ? 'block' : 'none';
  if(select) select.disabled = checked;
}

function populateCompanySelects() {
  const companies = getCompanies().filter(c => c.status !== 'disabled');
  const registerSelect = document.getElementById('register-company-select');
  if(registerSelect) {
    registerSelect.innerHTML = companies.map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join('');
    if(!registerSelect.value) registerSelect.value = DEFAULT_COMPANY_ID;
  }
  const activeSelect = document.getElementById('active-company-select');
  if(activeSelect) {
    const current = currentCompanyId();
    activeSelect.innerHTML = companies.map(c => `<option value="${escapeHTML(c.id)}" ${c.id===current?'selected':''}>${escapeHTML(c.name)}</option>`).join('');
  }
}

async function registerAccount() {
  clearLoginError();
  const name = String(document.getElementById('register-name')?.value || '').trim();
  const email = normalizeEmail(document.getElementById('register-email')?.value || '');
  const password = String(document.getElementById('register-password')?.value || '');
  const password2 = String(document.getElementById('register-password2')?.value || '');
  const createCompany = Boolean(document.getElementById('register-create-company')?.checked);
  const selectedCompanyId = String(document.getElementById('register-company-select')?.value || DEFAULT_COMPANY_ID);
  const newCompanyName = String(document.getElementById('register-company-name')?.value || '').trim();

  if(!name || !email || !password || !password2) { setLoginError('Ad, e-posta ve şifre alanları zorunludur.'); return; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setLoginError('Geçerli bir e-posta adresi yazın.'); return; }
  if(password.length < 6) { setLoginError('Şifre en az 6 karakter olmalıdır.'); return; }
  if(password !== password2) { setLoginError('Şifre tekrarı aynı değil.'); return; }
  if(findUserByEmail(email)) { setLoginError('Bu e-posta ile zaten hesap var. Giriş yapmayı deneyin.'); return; }
  if(createCompany && newCompanyName.length < 2) { setLoginError('Yeni firma oluşturmak için firma adını yazın.'); return; }

  setLoginLoading(true);
  try {
    let companyId = selectedCompanyId;
    let role = 'operator';
    let createdCompany = null;
    if(createCompany) {
      createdCompany = createLocalCompany(newCompanyName, email);
      companyId = createdCompany.id;
      role = 'company_admin';
    }
    const passwordHash = await sha256(password);
    const user = { email, name, role, companyId, passwordHash, createdAt: nowISO() };
    const users = getRegisteredUsers();
    users.push(user);
    saveRegisteredUsers(users);

    const session = createSessionForUser(user);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    resetState(false);
    if(createCompany) saveState();
    showApp(session, true);
    showToast(createCompany
      ? `${createdCompany.name} çalışma alanı oluşturuldu. Firma Yöneticisi olarak giriş yaptınız.`
      : `${companyName(companyId)} çalışma alanına Operatör olarak katıldınız.`);
  } catch(err) {
    setLoginError(err.message || 'Hesap oluşturulamadı.');
  } finally { setLoginLoading(false); }
}

function setAuthMode(mode) {
  clearLoginError();
  const isRegister = mode === 'register';
  const loginForm = document.getElementById('login-form-area');
  const registerForm = document.getElementById('register-form-area');
  const title = document.getElementById('login-panel-title');
  const sub = document.getElementById('login-panel-sub');
  if(loginForm) loginForm.style.display = isRegister ? 'none' : 'block';
  if(registerForm) registerForm.style.display = isRegister ? 'block' : 'none';
  if(title) title.textContent = isRegister ? 'Yeni hesap oluştur' : 'Güvenli kalite paneli girişi';
  if(sub) sub.textContent = isRegister
    ? 'Mevcut bir firmaya katılın veya yeni firma oluşturup firma yöneticisi olarak başlayın.'
    : 'Hesabınızla giriş yapın. Kayıtlar firma çalışma alanına göre ayrılır; firmalar birbirinin verisini göremez.';
  if(isRegister) { populateCompanySelects(); syncRegisterCompanyUI(); }
}

function switchActiveCompany(companyId) {
  if(!isPlatformAdmin()) return;
  const company = getCompany(companyId);
  if(!company) { alert('Firma bulunamadı.'); return; }
  const session = getSession();
  if(!session) return;
  session.activeCompanyId = company.id;
  localStorage.setItem(ACTIVE_COMPANY_KEY, company.id);
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  resetState(false);
  demoMode = false;
  refreshAppUI();
  updateSessionUI(session);
  showToast(`Aktif firma değişti: ${company.name}`);
}

function updateSessionUI(session = getSession()) {
  ensureCompanies();
  populateCompanySelects();
  const el = document.getElementById('session-user');
  const demoExitBtn = document.getElementById('demo-exit-btn');
  const mobileDemoExitBtn = document.getElementById('mobile-demo-exit-btn');
  const mobileDemoDataBtn = document.getElementById('mobile-demo-data-btn');
  if(demoExitBtn) demoExitBtn.style.display = demoMode ? 'inline-flex' : 'none';
  if(mobileDemoExitBtn) mobileDemoExitBtn.style.display = demoMode ? 'inline-flex' : 'none';
  if(mobileDemoDataBtn) mobileDemoDataBtn.textContent = demoMode ? 'Demo Veriyi Yenile' : 'Demo Veri';
  const roleBtn = document.getElementById('role-admin-btn');
  const demoDataBtn = document.getElementById('demo-data-btn');
  const companySwitcher = document.getElementById('company-switcher');
  const activeSelect = document.getElementById('active-company-select');
  const companyLabel = document.getElementById('company-switcher-label');
  const platformHome = document.getElementById('platform-privacy-home');
  document.body.classList.toggle('platform-admin-session', Boolean(session && normalizeRole(session.role) === 'platform_admin'));
  if(platformHome) platformHome.style.display = Boolean(session && normalizeRole(session.role) === 'platform_admin') ? 'block' : 'none';
  if(!el) return;
  if(!session) {
    el.textContent = 'GUEST';
    if(roleBtn) roleBtn.style.display = 'none';
    if(demoDataBtn) demoDataBtn.style.display = 'none';
    if(mobileDemoDataBtn) mobileDemoDataBtn.style.display = 'none';
    if(mobileDemoExitBtn) mobileDemoExitBtn.style.display = 'none';
    if(companySwitcher) companySwitcher.style.display = 'none';
    return;
  }
  const fullName = session.name || 'Quality User';
  const fullRole = roleInfo(session.role).label || roleInfo(session.role).shortLabel || 'Kullanıcı';
  const compactRole = fullRole.replace(' / Sistem Sahibi', '').replace('Platform Admin', 'Platform Admin');
  const compactSessionText = demoMode ? `${compactRole} · Demo` : compactRole;
  el.textContent = compactSessionText;
  el.title = demoMode ? `${fullName} · ${fullRole} · Demo` : `${fullName} · ${fullRole}`;
  if(companySwitcher) companySwitcher.style.display = isPlatformAdmin() ? 'none' : 'inline-flex';
  if(demoDataBtn) {
    demoDataBtn.style.display = isPlatformAdmin() ? 'none' : 'inline-flex';
    demoDataBtn.textContent = demoMode ? 'Demo Veriyi Yenile' : 'Demo Veri';
    demoDataBtn.title = isCompanyAdmin && isCompanyAdmin() ? 'Firma yöneticisi kendi firma çalışma alanına demo verisi yükleyebilir.' : 'Bu kullanıcı hesabının firma çalışma alanına demo verisi yükler.';
  }
  if(mobileDemoDataBtn) {
    mobileDemoDataBtn.style.display = isPlatformAdmin() ? 'none' : 'inline-flex';
    mobileDemoDataBtn.textContent = demoMode ? 'Demo Veriyi Yenile' : 'Demo Veri';
  }
  if(mobileDemoExitBtn) mobileDemoExitBtn.style.display = (!isPlatformAdmin() && demoMode) ? 'inline-flex' : 'none';
  // Platform Admin'de AI modu seçicisini gizle (firma verisi erişimi yok, AI'a gerek yok)
  const mobileAiBlock = document.getElementById('mobile-ai-mode-block');
  if(mobileAiBlock) mobileAiBlock.style.display = isPlatformAdmin() ? 'none' : '';
  if(activeSelect) {
    activeSelect.disabled = !isPlatformAdmin();
    activeSelect.value = currentCompanyId();
  }
  if(companyLabel) companyLabel.textContent = 'Firma';
  if(roleBtn) roleBtn.style.display = canManageRoles() ? 'inline-flex' : 'none';
  const logoSub = document.querySelector('.logo-sub');
  if(logoSub) logoSub.textContent = isPlatformAdmin() ? 'Platform yönetimi · Gizli firmalar' : `${companyName(currentCompanyId())} · Çalışma alanı`;
  if(typeof renderPlatformAdminHome === 'function') renderPlatformAdminHome();
}

function disableDemoMode() {
  if(isPlatformAdmin()) {
    alert('Platform Admin firma demo verilerini görüntüleyemez veya temizleyemez. Bu işlem firma içi kullanıcı rollerinde yapılır.');
    return;
  }
  const ok = confirm(`Demo modunu kapatınca ${companyName(currentCompanyId())} çalışma alanındaki örnek DÖF, şikayet, stok, fire ve kavanoz verileri temizlenir. Diğer firmalar etkilenmez. Devam edilsin mi?`);
  if(!ok) return;
  resetState(false);
  saveState();
  refreshAppUI();
  showPanel('dashboard', null);
  showToast('Demo modu bu firma çalışma alanı için kapatıldı.');
}

function canManageRoles() { return isPlatformAdmin() || (hasPermission('company:manage_users') && currentActor().role === 'company_admin'); }
function canManageCompany(companyId = currentCompanyId()) { return isPlatformAdmin() || (isCompanyAdmin() && currentActorCompanyId() === companyId); }
function currentActorCompanyId() { return getSession()?.companyId || DEFAULT_COMPANY_ID; }

function usersVisibleToCurrentActor() {
  const all = getAllUsers();
  if(isPlatformAdmin()) {
    return all.filter(u => u.role === 'company_admin');
  }
  const companyId = currentActorCompanyId();
  return all.filter(u => u.companyId === companyId && u.role !== 'platform_admin');
}

function renderCompanyAdminTools() {
  const wrap = document.getElementById('company-management-tools');
  if(!wrap) return;
  const companies = getCompanies();
  const activeCompany = getCompany(currentCompanyId());
  const visibleUsers = usersVisibleToCurrentActor();

  const platformCreateBox = isPlatformAdmin() ? `
    <div class="platform-company-create-box">
      <div class="box-title">Yeni firma oluştur</div>
      <div class="platform-company-create-grid admin-account-grid">
        <input id="new-company-name" placeholder="Firma adı" oninput="syncPlatformCompanyEmailSuggestion()">
        <input id="new-company-manager-name" placeholder="Firma yöneticisi adı">
        <input id="new-company-manager-login-email" type="email" placeholder="QMS Pro giriş e-postası" title="Sistem tarafından verilecek giriş e-postası">
        <input id="new-company-manager-personal-email" type="email" placeholder="Kişisel mail / taslak alıcısı">
        <input id="new-company-manager-password" type="text" placeholder="Geçici şifre">
        <button class="btn btn-accent btn-sm" onclick="platformCreateCompany()" type="button">Firma + Yönetici Oluştur</button>
      </div>
      <div class="mini-help">Platform Admin firmaya bir QMS Pro giriş e-postası verir, yöneticinin kişisel mailini kayıt altında tutar ve gönderilecek giriş mailini taslak olarak hazırlar. İlk girişte şifre değiştirme zorunludur.</div>
    </div>` : '';

  const companyCards = isPlatformAdmin() ? `
    <div class="company-cards">
      ${companies.map(c => {
        const managers = getAllUsers().filter(u => u.companyId === c.id && u.role === 'company_admin').length;
        return `<div class="company-card-shell ${c.id===currentCompanyId()?'active':''}">
          <button class="company-card ${c.id===currentCompanyId()?'active':''}" onclick="switchActiveCompany('${escapeHTML(c.id)}'); renderRoleAdminRows();" type="button">
            <strong>${escapeHTML(c.name)}</strong>
            <span>${managers} firma yöneticisi · kalite kayıtları gizli</span>
          </button>
          <button class="company-delete-btn" onclick="deleteCompanyFromPlatform('${escapeHTML(c.id)}')" type="button">Firmayı Sil</button>
        </div>`;
      }).join('')}
    </div>` : '';

  const companyOptions = companies.map(c => `<option value="${escapeHTML(c.id)}" ${c.id===currentCompanyId()?'selected':''}>${escapeHTML(c.name)}</option>`).join('');
  const creatableRoles = Object.entries(ROLE_DEFINITIONS)
    .filter(([key, info]) => key !== 'platform_admin' && !isPlatformAdmin() && info.level < roleInfo(currentActor().role).level)
    .map(([key, info]) => `<option value="${key}">${escapeHTML(info.label)}</option>`).join('');

  const userCreateBox = isPlatformAdmin() ? `
    <div class="managed-user-box platform-admin-note">
      <div class="box-title">Platform Admin kapsamı</div>
      <div class="mini-help">Bu panelde Platform Admin için yalnızca firma ve Firma Yöneticisi oluşturma/silme açıktır. Firma içi Operatör, Kalite Uzmanı ve Kalite Müdürü rolleri firma tarafından yönetilir.</div>
    </div>` : `
    <div class="managed-user-box">
      <div class="box-title">Firma içi kullanıcı oluştur</div>
      <div class="managed-user-grid">
        <input id="managed-user-name" placeholder="Ad Soyad">
        <input id="managed-user-email" type="email" placeholder="kullanici@firma.com">
        <input id="managed-user-password" type="password" placeholder="Geçici şifre">
        <select id="managed-user-role">${creatableRoles}</select>
        <input id="managed-user-company-label" value="${escapeHTML(activeCompany?.name || '')}" disabled>
        <button class="btn btn-accent btn-sm" onclick="createManagedUser()" type="button">Kullanıcı Oluştur</button>
      </div>
      <div class="mini-help">Firma Yöneticisi kendi firmasına Operatör, Kalite Uzmanı veya Kalite Müdürü ekleyebilir.</div>
    </div>`;

  wrap.innerHTML = `
    ${platformCreateBox}
    <div class="company-workspace-header">
      <div class="company-workspace-eyebrow">${isPlatformAdmin() ? 'Seçili firma' : 'Aktif firma çalışma alanı'}</div>
      <div class="company-workspace-name">${escapeHTML(activeCompany?.name || 'Firma seçilmedi')}</div>
      <div class="company-workspace-meta">${isPlatformAdmin() ? 'Platform Admin bu firmaya ait DÖF, şikayet, stok, fire, cam ambalaj kırılma veya demo kayıtlarını görüntülemez.' : 'Bu panelde görünen kullanıcılar ve kayıtlar yalnızca seçilen firma çalışma alanına göre ayrılır.'}</div>
    </div>
    ${companyCards}
    ${userCreateBox}
    <div class="mini-help" style="margin:10px 0 4px">${isPlatformAdmin() ? 'Görünen firma yöneticisi' : 'Görünen kullanıcı'}: ${visibleUsers.length}</div>`;
}

async function platformCreateCompany() {
  if(!isPlatformAdmin()) { alert('Firma oluşturma yetkisi yalnızca Platform Admin rolündedir.'); return; }
  const name = String(document.getElementById('new-company-name')?.value || '').trim();
  const managerName = String(document.getElementById('new-company-manager-name')?.value || '').trim();
  let loginEmail = normalizeEmail(document.getElementById('new-company-manager-login-email')?.value || '');
  const personalEmail = normalizeEmail(document.getElementById('new-company-manager-personal-email')?.value || '');
  const managerPassword = String(document.getElementById('new-company-manager-password')?.value || generateTempPassword());
  if(!name || !managerName || !personalEmail || !managerPassword) {
    alert('Firma adı, firma yöneticisi adı, kişisel mail ve geçici şifre zorunludur.');
    return;
  }
  if(!loginEmail) loginEmail = generateCompanyAdminLoginEmail(name, personalEmail);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail)) { alert('QMS Pro giriş e-postası geçerli değil.'); return; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalEmail)) { alert('Firma yöneticisi için geçerli kişisel e-posta yazın.'); return; }
  if(managerPassword.length < 6) { alert('Geçici şifre en az 6 karakter olmalı.'); return; }
  if(findUserByEmail(loginEmail)) { alert('Bu QMS Pro giriş e-postası ile zaten kullanıcı var.'); return; }
  if(getCompanies().some(c => c.name.toLocaleLowerCase('tr-TR') === name.toLocaleLowerCase('tr-TR'))) { alert('Bu firma adıyla zaten bir çalışma alanı var.'); return; }

  try {
    const c = createLocalCompany(name, loginEmail);
    const draft = await createCompanyAdminUser({
      company: c,
      managerName,
      loginEmail,
      personalEmail,
      tempPassword: managerPassword,
      source: 'manual'
    });
    addPlatformLog('Firma oluşturuldu', `${c.name} firması açıldı. Giriş hesabı: ${loginEmail}. Taslak alıcısı: ${personalEmail}.`);
    ['new-company-name','new-company-manager-name','new-company-manager-login-email','new-company-manager-personal-email','new-company-manager-password'].forEach(id => {
      const el = document.getElementById(id);
      if(el) el.value = '';
    });
    switchActiveCompany(c.id);
    renderRoleAdminRows();
    renderPlatformAdminHome();
    showToast(`${c.name} firması oluşturuldu; giriş maili taslağı hazır.`);
    openCredentialDraftModal(draft.id);
  } catch(err) {
    alert(err.message || 'Firma oluşturulamadı.');
  }
}

function deleteCompanyFromPlatform(companyId) {
  if(!isPlatformAdmin()) { alert('Firma silme yetkisi yalnızca Platform Admin rolündedir.'); return; }
  const company = getCompany(companyId);
  if(!company) { alert('Firma bulunamadı.'); return; }
  const users = getAllUsers().filter(u => u.companyId === companyId && u.role !== 'platform_admin');
  const managers = users.filter(u => u.role === 'company_admin').length;
  const ok = confirm(`${company.name} firması silinecek.\n\nBu işlem firma altındaki tüm kullanıcıları, Firma Yöneticilerini ve firma kayıtlarını bu demo sistemden kaldırır.\n\nEtkilenecek kullanıcı: ${users.length}\nFirma yöneticisi: ${managers}\n\nDevam edilsin mi?`);
  if(!ok) return;

  const deletedIds = JSON.parse(localStorage.getItem(DELETED_COMPANIES_KEY) || '[]');
  if(!deletedIds.includes(companyId)) {
    deletedIds.push(companyId);
    localStorage.setItem(DELETED_COMPANIES_KEY, JSON.stringify(deletedIds));
  }
  saveCompanies(getCompanies().filter(c => c.id !== companyId));
  saveRegisteredUsers(getRegisteredUsers().filter(u => u.companyId !== companyId));
  localStorage.removeItem(companyStateKey(companyId));
  addPlatformLog('Firma silindi', `${company.name} firması, alt kullanıcıları ve demo kayıt alanı kaldırıldı.`);

  const session = getSession();
  if(session?.activeCompanyId === companyId) {
    const next = getCompanies()[0]?.id || '';
    session.activeCompanyId = next;
    localStorage.setItem(ACTIVE_COMPANY_KEY, next);
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  resetState(false);
  loadState(session?.email || currentUserEmail());
  refreshAppUI();
  updateSessionUI(session);
  renderRoleAdminRows();
  renderPlatformAdminHome();
  showToast(`${company.name} firması ve alt kullanıcıları silindi.`);
}

async function createManagedUser() {
  if(!canManageRoles()) { alert('Kullanıcı oluşturma için Firma Yöneticisi gerekir.'); return; }
  if(isPlatformAdmin()) { alert('Platform Admin yalnızca firma ve Firma Yöneticisi oluşturabilir. Firma içi rolleri Firma Yöneticisi yönetir.'); return; }
  const name = String(document.getElementById('managed-user-name')?.value || '').trim();
  const email = normalizeEmail(document.getElementById('managed-user-email')?.value || '');
  const password = String(document.getElementById('managed-user-password')?.value || '');
  const role = normalizeRole(document.getElementById('managed-user-role')?.value || 'operator');
  const companyId = currentActorCompanyId();
  if(!name || !email || !password) { alert('Ad, e-posta ve geçici şifre zorunludur.'); return; }
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert('Geçerli e-posta yazın.'); return; }
  if(password.length < 6) { alert('Geçici şifre en az 6 karakter olmalı.'); return; }
  if(findUserByEmail(email)) { alert('Bu e-posta ile zaten kullanıcı var.'); return; }
  if(role === 'platform_admin' || role === 'company_admin') { alert('Bu panelden Platform Admin veya Firma Yöneticisi oluşturulamaz.'); return; }
  if(roleInfo(role).level >= roleInfo(currentActor().role).level) { alert('Kendi seviyenizde veya üstünüzde rol atayamazsınız.'); return; }
  const passwordHash = await sha256(password);
  const users = getRegisteredUsers();
  users.push({ email, name, role, companyId, passwordHash, mustChangePassword: true, tempPasswordCreatedAt: nowISO(), createdAt: nowISO(), createdBy: currentActor().email });
  saveRegisteredUsers(users);
  renderRoleAdminRows();
  showToast(`${email} kullanıcısı ${companyName(companyId)} firmasına eklendi.`);
}


function roleOptionsHTML(selectedRole, userCompanyId = currentCompanyId()) {
  const selected = normalizeRole(selectedRole);
  const actorRole = roleInfo(currentActor().role);
  return Object.entries(ROLE_DEFINITIONS)
    .filter(([key, info]) => {
      if(isPlatformAdmin()) return key === 'company_admin';
      if(key === 'platform_admin' || key === 'company_admin') return false;
      return userCompanyId === currentActorCompanyId() && info.level < actorRole.level;
    })
    .map(([key, info]) => `<option value="${key}" ${key===selected?'selected':''}>${escapeHTML(info.label)}</option>`).join('');
}


function openRoleAdminModal() {
  if(!canManageRoles()) { alert('Kullanıcı ve firma yetki yönetimi için Firma Yöneticisi veya Platform Admin rolü gerekir.'); return; }
  renderRoleAdminRows();
  const modal = document.getElementById('role-admin-modal');
  if(modal) {
    modal.classList.toggle('platform-admin-mode', isPlatformAdmin());
    modal.classList.add('open');
  }
}

function renderRoleAdminRows() {
  renderCompanyAdminTools();
  const tbody = document.getElementById('role-admin-rows');
  if(!tbody) return;
  const users = usersVisibleToCurrentActor().map(u => ({...u, email: normalizeEmail(u.email), role: normalizeRole(u.role)}));
  if(!users.length) { tbody.innerHTML = `<tr><td colspan="6" class="empty-row">${isPlatformAdmin() ? 'Henüz firma yöneticisi bulunamadı' : 'Bu firma için kullanıcı bulunamadı'}</td></tr>`; return; }
  tbody.innerHTML = users.map((u, idx) => {
    const info = roleInfo(u.role);
    const actorInfo = roleInfo(currentActor().role);
    const selectId = `role-select-${idx}`;
    const isCurrent = normalizeEmail(u.email) === currentActor().email;
    const sameCompany = u.companyId === currentActorCompanyId();
    const locked = isPlatformAdmin() || u.systemUser || isCurrent || (!isPlatformAdmin() && (!sameCompany || info.level >= actorInfo.level));
    const lockReason = isPlatformAdmin() ? 'Platform Admin bu panelde sadece firma ve Firma Yöneticisi oluşturur/siler; rol atama firma içinde yapılır.'
      : u.systemUser ? 'Demo sistem kullanıcısının rolü kod içinde sabittir.'
      : isCurrent ? 'Kendi rolünüzü bu panelden değiştiremezsiniz.'
      : (!sameCompany && !isPlatformAdmin()) ? 'Bu kullanıcı başka firmaya ait.'
      : (!isPlatformAdmin() && info.level >= actorInfo.level) ? 'Kendi seviyenizde veya üstünüzde rol değiştiremezsiniz.' : '';
    return `<tr>
      <td><strong>${escapeHTML(u.name || '—')}</strong>${u.systemUser ? '<div class="mini-help">Demo sistem kullanıcısı</div>' : '<div class="mini-help">Firma kullanıcısı</div>'}</td>
      <td>${escapeHTML(u.email)}${u.personalEmail ? `<div class="mini-help">Kişisel: ${escapeHTML(u.personalEmail)}</div>` : ''}${u.mustChangePassword ? '<div class="mini-help warning-mini">İlk girişte şifre değişecek</div>' : ''}</td>
      <td><div class="company-cell"><strong>${escapeHTML(companyName(u.companyId))}</strong><span>Firma çalışma alanı</span></div></td>
      <td><select id="${selectId}" ${locked?'disabled':''}>${roleOptionsHTML(u.role, u.companyId)}</select></td>
      <td style="color:var(--text3);font-size:12px;line-height:1.5"><strong>${escapeHTML(info.scope || '—')}</strong><br>${escapeHTML(info.description)}</td>
      <td><button class="btn btn-accent btn-sm" onclick="updateLocalUserRole('${escapeHTML(u.email)}','${selectId}')" ${locked?`disabled title="${escapeHTML(lockReason)}"`:''}>Rolü Kaydet</button></td>
    </tr>`;
  }).join('');
}

function updateLocalUserRole(email, selectId) {
  if(!canManageRoles()) { alert('Kullanıcı rolü değiştirme için Firma Yöneticisi veya Platform Admin rolü gerekir.'); return; }
  const clean = normalizeEmail(email);
  const selected = normalizeRole(document.getElementById(selectId)?.value || 'operator');
  const user = findUserByEmail(clean);
  if(!user) { alert('Kullanıcı bulunamadı.'); return; }
  if(clean === currentActor().email) { alert('Kendi rolünüzü bu panelden değiştiremezsiniz.'); return; }
  if(user.systemUser) { alert('Demo sistem kullanıcılarının rolü bu panelden değiştirilemez. Yeni oluşturulan kullanıcıların rolünü değiştirebilirsiniz.'); return; }
  if(isPlatformAdmin()) {
    if(selected !== 'company_admin') { alert('Platform Admin yalnızca Firma Yöneticisi rolünü yönetebilir.'); return; }
  } else {
    if(selected === 'platform_admin' || selected === 'company_admin') { alert('Bu panelden Platform Admin veya Firma Yöneticisi rolü atanamaz.'); return; }
    if(user.companyId !== currentActorCompanyId()) { alert('Başka firmadaki kullanıcıyı yönetemezsiniz.'); return; }
    if(roleInfo(selected).level >= roleInfo(currentActor().role).level) { alert('Kendi seviyenizde veya üstünüzde rol atayamazsınız.'); return; }
  }
  const users = getRegisteredUsers();
  const idx = users.findIndex(u => normalizeEmail(u.email) === clean);
  if(idx < 0) { alert('Kayıtlı kullanıcı bulunamadı.'); return; }
  const oldRole = users[idx].role;
  users[idx].role = selected;
  users[idx].updatedAt = nowISO();
  users[idx].updatedBy = currentActor().email;
  saveRegisteredUsers(users);
  const session = getSession();
  if(session && normalizeEmail(session.email) === clean) {
    session.role = selected;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
  renderRoleAdminRows();
  updateSessionUI();
  addAuditToAllOpenRecords('Yetki güncellendi', `${clean} rolü ${roleLabel(oldRole)} → ${roleLabel(selected)} olarak değiştirildi.`);
  showToast(`${clean} kullanıcısının rolü ${roleLabel(selected)} olarak güncellendi.`);
}

// Init öncesi çok firmalı kayıtları hazırlama.
ensureCompanies();
populateCompanySelects();
