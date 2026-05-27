// QMS Pro — Global constants, role matrix and in-memory state.

// QMS Pro — Main application logic
// State management, form handlers, render functions and exports.

// ── STATE ──
const STORAGE_KEY = 'qms_pro_state_v2';
const SESSION_KEY = 'qms_pro_session';
const AUTH_FAIL_KEY = 'qms_pro_auth_fail';
const ACCOUNTS_KEY = 'qms_pro_accounts_v1';
const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 saat
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_MS = 1000 * 60; // 1 dakika

// GitHub Pages statik demo için yerel kullanıcı doğrulama katmanı.
// Yeni hesaplar tarayıcı localStorage alanında tutulur ve her kullanıcının verisi ayrı anahtarda saklanır.
// Kurumsal canlı kullanımda bu bölüm Firebase/Supabase/backend auth + database tarafına taşınmalıdır.
const SYSTEM_USERS = [
  { email: 'operator@qmspro.demo', name: 'Operatör Demo', role: 'operator', passwordHash: 'ec6e1c25258002eb1c67d15c7f45da7945fa4c58778fd7d88faa5e53e3b4698d' }, // operator123
  { email: 'quality@qmspro.demo', name: 'Kalite Uzmanı Demo', role: 'quality_specialist', passwordHash: 'd3ad9315b7be5dd53b31a273b3b3aba5defe700808305aa16a3062b76658a791' }, // demo123
  { email: 'manager@qmspro.demo', name: 'Kalite Müdürü Demo', role: 'quality_manager', passwordHash: '4d3ef8d9ccbbc0848d45842b476b6afba6d211dc2eb15ef4d6961693f959c872' }, // mudur123
  { email: 'company.admin@qmspro.demo', name: 'Firma Yöneticisi Demo', role: 'company_admin', passwordHash: '6900aa8a5deb621dcd3b7997a62512fe121b88459b6b559065d6a1ceacaab806' }, // firma123
  { email: 'admin@qmspro.demo', name: 'Sistem Sahibi Demo', role: 'platform_admin', passwordHash: '6051fc84a7a0d74c225fb18a496b09952da5642e60723ecae543298edd7d82d6' } // admin2026
];

const ROLE_DEFINITIONS = {
  operator: {
    label: 'Operatör',
    shortLabel: 'Operatör',
    level: 10,
    scope: 'Firma içi',
    description: 'DÖF açabilir, kendi açık DÖF taslaklarını düzenleyebilir ve kanıt ekleyebilir.',
    permissions: ['dof:create','dof:view','dof:edit_own_open','dof:add_attachment','pdf:view']
  },
  quality_specialist: {
    label: 'Kalite Uzmanı',
    shortLabel: 'Kalite Uzmanı',
    level: 20,
    scope: 'Firma içi',
    description: 'DÖF inceleyebilir, kök neden/aksiyon/etkinlik kontrolü alanlarını yönetebilir.',
    permissions: ['dof:create','dof:view','dof:edit','dof:add_attachment','dof:review','dof:plan','dof:apply','dof:effectiveness','pdf:view','records:export']
  },
  quality_manager: {
    label: 'Kalite Müdürü',
    shortLabel: 'Kalite Müdürü',
    level: 30,
    scope: 'Firma içi',
    description: 'DÖF onaylayabilir, kapatabilir, iptal edebilir ve kapalı kayıtları yeniden açabilir.',
    permissions: ['dof:create','dof:view','dof:edit','dof:add_attachment','dof:review','dof:plan','dof:apply','dof:effectiveness','dof:close','dof:cancel','dof:reopen','pdf:view','records:export']
  },
  company_admin: {
    label: 'Firma Yöneticisi',
    shortLabel: 'Firma Admin',
    level: 40,
    scope: 'Firma içi üst rol',
    description: 'Firmaya ait kullanıcıları, rol dağılımını, demo veriyi ve firma içi kalite kayıtlarını yönetir. Platform ayarlarını değiştiremez.',
    permissions: ['company:manage_users','company:manage_settings','dof:create','dof:view','dof:edit','dof:add_attachment','dof:review','dof:plan','dof:apply','dof:effectiveness','dof:close','dof:cancel','dof:reopen','pdf:view','records:export']
  },
  platform_admin: {
    label: 'Platform Admin / Sistem Sahibi',
    shortLabel: 'Platform Admin',
    level: 100,
    scope: 'Uygulama geneli',
    description: 'QMS Pro uygulamasının sahibi/yöneticisidir. Firmaları, firma yöneticilerini ve platform ayarlarını yönetir; firma içi DÖF süreçlerine operasyonel müdahale etmez.',
    permissions: ['platform:manage_companies','platform:manage_settings','company:manage_users','company:manage_settings','dof:view','pdf:view','records:export']
  }
};


// ── MODULE PERMISSION MATRIX ─────────────────────────────────────
// Platform Admin firma verilerini göremez; firma içi kalite modülleri yalnızca firma rolleri içindir.
ROLE_DEFINITIONS.operator.permissions = ['dof:create','dof:view','dof:edit_own_open','dof:add_attachment','pdf:view'];
ROLE_DEFINITIONS.quality_specialist.permissions = [
  'dof:create','dof:view','dof:edit','dof:add_attachment','dof:review','dof:plan','dof:apply','dof:effectiveness','pdf:view','records:export',
  'audit:view','audit:create','audit:create_dof',
  'qc:view','qc:create','qc:create_dof',
  'doc:view','doc:history',
  'improvement:view','improvement:create'
];
ROLE_DEFINITIONS.quality_manager.permissions = [
  'dof:create','dof:view','dof:edit','dof:add_attachment','dof:review','dof:plan','dof:apply','dof:effectiveness','dof:close','dof:cancel','dof:reopen','pdf:view','records:export',
  'audit:view','audit:create','audit:create_dof','audit:close',
  'qc:view','qc:create','qc:create_dof','qc:approve',
  'doc:view','doc:create','doc:update','doc:approve','doc:history',
  'improvement:view','improvement:create','improvement:close'
];
ROLE_DEFINITIONS.company_admin.permissions = [
  'company:manage_users','company:manage_settings',
  'dof:create','dof:view','dof:edit','dof:add_attachment','dof:review','dof:plan','dof:apply','dof:effectiveness','dof:close','dof:cancel','dof:reopen','pdf:view','records:export',
  'audit:view','audit:create','audit:create_dof','audit:close',
  'qc:view','qc:create','qc:create_dof','qc:approve',
  'doc:view','doc:create','doc:update','doc:approve','doc:history',
  'improvement:view','improvement:create','improvement:close'
];
ROLE_DEFINITIONS.platform_admin.permissions = ['platform:manage_companies','platform:manage_settings'];

// Ek kalite sistemi kapsam modülleri: statik demo içinde çalışır; canlı kullanımda Supabase tablolarına taşınır.
(function extendQualityScopePermissions(){
  const add = (role, perms) => {
    if(!ROLE_DEFINITIONS[role]) return;
    const current = ROLE_DEFINITIONS[role].permissions || [];
    ROLE_DEFINITIONS[role].permissions = Array.from(new Set([...current, ...perms]));
  };
  add('operator', ['responsibility:view','supplier:view','competency:view','advanced:view']);
  add('quality_specialist', ['responsibility:view','responsibility:create','supplier:view','supplier:create','competency:view','competency:create','advanced:view','advanced:create']);
  add('quality_manager', ['responsibility:view','responsibility:create','supplier:view','supplier:create','competency:view','competency:create','advanced:view','advanced:create']);
  add('company_admin', ['responsibility:view','responsibility:create','supplier:view','supplier:create','competency:view','competency:create','advanced:view','advanced:create']);
})();


const DOF_STATUS_PERMISSIONS = {
  'Açık': 'dof:create',
  'İncelemede': 'dof:review',
  'Aksiyon Planlandı': 'dof:plan',
  'Uygulandı': 'dof:apply',
  'Etkinlik Kontrolü': 'dof:effectiveness',
  'Kapandı': 'dof:close',
  'İptal Edildi': 'dof:cancel'
};
let dofList = [];
let sikList = [];
let stoklar = defaultStoklar();
let fireler = [];
let kavlar = [];
let auditRecords = [];
let qcRecords = [];
let documentRecords = [];
let improvementRecords = [];
let responsibilityRecords = [];
let supplierRecords = [];
let competencyRecords = [];
let advancedAnalysisRecords = [];
let dofCounter = 1;
let demoMode = false;
// AI vendor API keys are no longer stored in frontend. See services/aiService.js and server/.env.example.
let charts = {};
