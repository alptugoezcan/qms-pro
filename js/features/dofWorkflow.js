// QMS Pro — DÖF/CAPA workflow, permissions, detail modal and status transitions.

const DOF_WORKFLOW = ['Açık','İncelemede','Aksiyon Planlandı','Uygulandı','Etkinlik Kontrolü','Kapandı'];
const DOF_FINAL_STATUSES = ['Kapandı','İptal Edildi'];

function nowISO() { return new Date().toISOString(); }
function todayISO() { return new Date().toISOString().split('T')[0]; }
function formatDateTime(value) {
  if(!value) return '—';
  const d = new Date(value);
  if(Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('tr-TR', {dateStyle:'short', timeStyle:'short'});
}
function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if(n < 1024) return `${n} B`;
  if(n < 1024 * 1024) return `${(n/1024).toFixed(1)} KB`;
  return `${(n/1024/1024).toFixed(1)} MB`;
}
function normalizeRole(role) {
  const r = String(role || '').trim();
  const map = {
    user: 'operator',
    quality: 'quality_specialist',
    specialist: 'quality_specialist',
    manager: 'quality_manager',
    kalite: 'quality_specialist',
    mudur: 'quality_manager',
    müdür: 'quality_manager',
    admin: 'platform_admin',
    super_admin: 'platform_admin',
    platform: 'platform_admin',
    owner: 'platform_admin',
    firma_admin: 'company_admin',
    company_admin: 'company_admin',
    company: 'company_admin'
  };
  return ROLE_DEFINITIONS[r] ? r : (map[r] || 'operator');
}
function roleInfo(role = currentActor().role) {
  return ROLE_DEFINITIONS[normalizeRole(role)] || ROLE_DEFINITIONS.operator;
}
function roleLabel(role = currentActor().role) {
  return roleInfo(role).label;
}
function currentActor() {
  const s = getSession();
  if(!s) return {email:'guest', name:'Guest', role:'guest'};
  return {email: normalizeEmail(s.email), name: s.name || s.email || 'Kullanıcı', role: normalizeRole(s.role || 'operator')};
}
function hasPermission(permission) {
  const perms = roleInfo(currentActor().role).permissions || [];
  return perms.includes('*') || perms.includes(permission);
}
function requirePermission(permission, message) {
  if(hasPermission(permission)) return true;
  alert(message || `Bu işlem için yetkiniz yok. Gerekli yetki: ${permission}`);
  return false;
}
function isPlatformAdmin() { return currentActor().role === 'platform_admin'; }
function isCompanyAdmin() { return currentActor().role === 'company_admin'; }
function isAdminUser() { return isCompanyAdmin(); }

function isRecordOwner(d) { return normalizeEmail(d?.createdBy || '') === currentActor().email; }
function canCreateDof() { return hasPermission('dof:create'); }

function canAddDofAttachment(d) {
  const status = dofStatus(d);
  if(status === 'İptal Edildi') return false;
  if(status === 'Kapandı') return hasPermission('dof:reopen') || isAdminUser();
  return hasPermission('dof:add_attachment');
}
function canCancelDof(d) {
  return dofStatus(d) !== 'İptal Edildi' && hasPermission('dof:cancel');
}
function canTransitionDof(d, nextStatus) {
  const oldStatus = dofStatus(d);
  const next = normalizeDofStatus(nextStatus);
  if(oldStatus === 'İptal Edildi') return false;
  if(oldStatus === 'Kapandı' && next !== 'Kapandı' && !hasPermission('dof:reopen')) return false;
  const perm = DOF_STATUS_PERMISSIONS[next];
  if(!perm) return false;
  if(next === 'Açık') return hasPermission('dof:reopen') || oldStatus === 'Açık' || hasPermission('dof:create');
  return hasPermission(perm);
}

function normalizeDofStatus(status) {
  const s = String(status || 'Açık').trim();
  const map = {
    'Kapalı':'Kapandı',
    'Kapali':'Kapandı',
    'Closed':'Kapandı',
    'Tamamlandı':'Kapandı',
    'Iptal':'İptal Edildi',
    'İptal':'İptal Edildi',
    'Cancelled':'İptal Edildi'
  };
  return map[s] || s;
}
function dofStatus(d) { return normalizeDofStatus(d?.status || d?.durum || 'Açık'); }
function isDofFinal(d) { return DOF_FINAL_STATUSES.includes(dofStatus(d)); }
function dateOnly(value) {
  if(!value) return '';
  const parsed = new Date(value);
  if(!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0,10);
  return String(value).slice(0,10);
}
function compareDateDays(a, b) {
  const d1 = new Date(dateOnly(a) + 'T00:00:00');
  const d2 = new Date(dateOnly(b) + 'T00:00:00');
  if(Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return null;
  return Math.round((d1 - d2) / 86400000);
}
function dofClosureInfo(d) {
  const due = d?.tarih || d?.termin;
  const status = dofStatus(d);
  if(status !== 'Kapandı') return null;
  const closedAt = d?.closedAt || d?.updatedAt || d?.createdAt || '';
  const diff = due && closedAt ? compareDateDays(closedAt, due) : null;
  if(diff === null) return {label:'Kapandı', cls:'b-green', closedAt};
  if(diff <= 0) return {label:'Zamanında kapatıldı', cls:'b-green', closedAt, days:diff};
  return {label:`${diff} gün gecikmeli kapatıldı`, cls:'b-orange', closedAt, days:diff};
}
function dofTerminInfo(d) {
  const due = d?.tarih || d?.termin;
  const status = dofStatus(d);
  if(!due) return {label:'Termin yok', cls:'b-blue', days:null, overdue:false};
  if(status === 'Kapandı') {
    const closure = dofClosureInfo(d);
    return {label: closure?.label || 'Kapandı', cls: closure?.cls || 'b-green', days: closure?.days ?? null, overdue:false, closedAt: closure?.closedAt || ''};
  }
  if(status === 'İptal Edildi') return {label:'İptal edildi', cls:'b-red', days:null, overdue:false};
  const today = new Date(todayISO() + 'T00:00:00');
  const dueDate = new Date(due + 'T00:00:00');
  const diff = Math.round((dueDate - today) / 86400000);
  if(diff < 0) return {label:`${Math.abs(diff)} gün gecikti`, cls:'b-red', days:diff, overdue:true};
  if(diff === 0) return {label:'Bugün termin', cls:'b-orange', days:0, overdue:false};
  if(diff <= 3) return {label:`${diff} gün kaldı`, cls:'b-orange', days:diff, overdue:false};
  return {label:`${diff} gün kaldı`, cls:'b-green', days:diff, overdue:false};
}
function inferDofRisk(d) {
  const text = `${d?.aciklama || ''} ${d?.kaynak || ''} ${d?.upkaynak || ''} ${d?.urun || ''}`.toLocaleLowerCase('tr-TR');
  const hasFoodSafety = /(haccp|kritik limit|cam|sızdır|sizdir|vakum|ph|sıcaklık|sicaklik|patojen|kontamin|alerjen|yabancı madde|yabanci madde)/i.test(text);
  const isCritical = /(cam|kritik limit|haccp|patojen|alerjen|kontamin)/i.test(text);
  const isHigh = isCritical || /(sızdır|sizdir|vakum|ph|sıcaklık|sicaklik|hammadde|redd|iade)/i.test(text);
  const severity = isCritical ? 'Kritik' : (isHigh ? 'Yüksek' : 'Orta');
  return {
    severity,
    foodSafety: hasFoodSafety ? 'Var' : 'Değerlendirilmeli',
    haccp: /haccp|kritik limit|sıcaklık|sicaklik|ph|cam|kontamin/i.test(text) ? 'Var / incelenmeli' : 'Yok / düşük olasılık'
  };
}
function buildDefaultDofAudit(d, status, createdAt, actor) {
  const baseActor = d.createdByName || actor.name;
  const baseEmail = d.createdBy || actor.email;
  const events = [{
    at: createdAt,
    actor: baseActor,
    actorEmail: baseEmail,
    action: 'DÖF oluşturuldu',
    note: 'Kayıt profesyonel DÖF/CAPA akışına alındı.'
  }];
  if(status !== 'Açık') {
    events.unshift({
      at: d.updatedAt || d.closedAt || createdAt,
      actor: d.onay || baseActor,
      actorEmail: d.closedBy || baseEmail,
      action: `Durum güncellendi: ${status}`,
      note: status === 'Kapandı' ? 'Aksiyon ve etkinlik kontrolü tamamlanarak kapatıldı.' : 'DÖF durumu güncellendi.'
    });
  }
  if(status === 'Kapandı') {
    events.unshift({
      at: d.closedAt || d.updatedAt || createdAt,
      actor: d.onay || baseActor,
      actorEmail: d.closedBy || baseEmail,
      action: 'DÖF kapatıldı',
      note: d.dogrulama && d.dogrulama !== 'Beklemede' ? d.dogrulama : 'Kapanış onayı verildi.'
    });
  }
  if(status === 'İptal Edildi') {
    events.unshift({
      at: d.cancelledAt || d.updatedAt || createdAt,
      actor: d.onay || baseActor,
      actorEmail: d.cancelledBy || baseEmail,
      action: 'DÖF iptal edildi',
      note: d.cancelReason || 'İptal nedeni kayıt altına alınmadı.'
    });
  }
  return events;
}
function dofStatusClass(status) {
  if(status === 'Kapandı') return 'b-green';
  if(status === 'İptal Edildi') return 'b-red';
  if(status === 'Açık') return 'b-red';
  if(status === 'İncelemede') return 'b-orange';
  if(status === 'Aksiyon Planlandı') return 'b-blue';
  if(status === 'Uygulandı') return 'b-accent';
  if(status === 'Etkinlik Kontrolü') return 'b-accent';
  return 'b-blue';
}
function isDofRecordNormalized(d) {
  return Boolean(d && d.__normalizedVersion === 1 && d.effectiveness && Array.isArray(d.auditTrail));
}

function normalizeDofRecord(d, idx = 0) {
  const actor = currentActor();
  const createdAt = d.createdAt || (d.tarihOlustur ? `${d.tarihOlustur}T09:00:00.000Z` : nowISO());
  const status = normalizeDofStatus(d.status || d.durum || 'Açık');
  const defaultClosedAt = status === 'Kapandı' ? (d.closedAt || d.updatedAt || createdAt) : d.closedAt;
  const defaultAuditTrail = Array.isArray(d.auditTrail) && d.auditTrail.length ? d.auditTrail : buildDefaultDofAudit(d, status, createdAt, actor);
  const normalized = {
    ...d,
    id: d.id || `${d.no || 'DOF'}-${idx}-${createdAt}`.replace(/[^a-zA-Z0-9_-]/g,'_'),
    status,
    durum: status,
    closedAt: defaultClosedAt,
    termin: d.termin || d.tarih || '',
    tarih: d.tarih || d.termin || '',
    createdAt,
    createdBy: d.createdBy || actor.email,
    createdByName: d.createdByName || actor.name,
    updatedAt: d.updatedAt || createdAt,
    attachments: Array.isArray(d.attachments) ? d.attachments : [],
    effectiveness: d.effectiveness || {
      dueDate: d.etkinlikTarih || '',
      responsible: d.etkinlikSorumlu || '',
      result: d.etkinlikSonuc || '',
      checkedAt: d.dogrulama && d.dogrulama !== 'Beklemede' ? d.updatedAt || '' : ''
    },
    auditTrail: defaultAuditTrail,
    __normalizedVersion: 1
  };
  return normalized;
}
function normalizeDofList(force = false) {
  if(!Array.isArray(dofList)) {
    dofList = [];
    return dofList;
  }
  if(!force && dofList.every(isDofRecordNormalized)) return dofList;
  dofList = dofList.map((d,i) => (force || !isDofRecordNormalized(d)) ? normalizeDofRecord(d,i) : d);
  return dofList;
}
function addDofAudit(d, action, note = '') {
  const actor = currentActor();
  if(!Array.isArray(d.auditTrail)) d.auditTrail = [];
  d.auditTrail.unshift({at: nowISO(), actor: actor.name, actorEmail: actor.email, action, note});
  d.updatedAt = nowISO();
}
function collectAttachmentMetadata(inputId) {
  const input = document.getElementById(inputId);
  if(!input || !input.files) return [];
  return Array.from(input.files).map(f => ({
    name: f.name,
    size: f.size,
    type: f.type || 'bilinmiyor',
    uploadedAt: nowISO(),
    uploadedBy: currentActor().email
  }));
}
function workflowHTML(status) {
  const activeIndex = DOF_WORKFLOW.indexOf(status);
  return `<div class="workflow-strip">${DOF_WORKFLOW.map((step, idx) => {
    let cls = 'workflow-step';
    if(idx < activeIndex) cls += ' done';
    if(idx === activeIndex) cls += ' active';
    return `<div class="${cls}">${escapeHTML(step)}</div>`;
  }).join('')}</div>`;
}

// Override: kullanıcı verisini okurken eski DÖF kayıtlarını yeni formata taşır.

// Override: DÖF formunu profesyonel alanlarla temizler.
function clearDOF() {
  ['f-urun','f-sorumlu','f-onay','f-aciklama','f-duzeltme','f-aksiyon','f-etkinlik-sorumlu','f-etkinlik-sonuc'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.value = '';
  });
  const effDate = document.getElementById('f-etkinlik-tarih');
  if(effDate) effDate.value = '';
  const fileEl = document.getElementById('f-kanit');
  if(fileEl) fileEl.value = '';
  document.querySelectorAll('.neden-input').forEach(i => i.value = '');
  ['neden-ai-out','aksiyon-ai-out'].forEach(id => { const el = document.getElementById(id); if(el) el.innerHTML = ''; });
}

// Override: DÖF kaydını workflow, kanıt, etkinlik kontrolü ve audit trail ile kaydeder.
function saveDOF() {
  if(!requirePermission('dof:create', 'DÖF açma yetkiniz yok. Bu işlem firma içi kalite rolleri tarafından yapılır: Operatör, Kalite Uzmanı, Kalite Müdürü veya Firma Yöneticisi.')) return;
  const aciklama = document.getElementById('f-aciklama').value.trim();
  if(!aciklama) { showAlert('dof-alert','Uygunsuzluk açıklaması zorunludur.','warn'); return; }
  const no = `DÖF-${String(dofCounter++).padStart(3,'0')}`;
  const actor = currentActor();
  const record = {
    id: `${no}-${Date.now()}`,
    no,
    tur: document.getElementById('f-tur').value,
    kaynak: document.getElementById('f-kaynak').value,
    upkaynak: document.getElementById('f-upkaynak').value,
    bolum: document.getElementById('f-bolum').value,
    urun: document.getElementById('f-urun').value || '—',
    tarih: document.getElementById('f-tarih').value,
    termin: document.getElementById('f-tarih').value,
    sorumlu: document.getElementById('f-sorumlu').value || '—',
    onay: document.getElementById('f-onay').value || '—',
    aciklama,
    duzeltme: document.getElementById('f-duzeltme').value,
    nedenler: [...document.querySelectorAll('.neden-input')].map(i => i.value),
    kokneden: document.getElementById('f-kokneden').value,
    aksiyon: document.getElementById('f-aksiyon').value,
    dogrulama: document.getElementById('f-dogrulama').value,
    effectiveness: {
      dueDate: document.getElementById('f-etkinlik-tarih')?.value || '',
      responsible: document.getElementById('f-etkinlik-sorumlu')?.value || '',
      result: document.getElementById('f-etkinlik-sonuc')?.value || '',
      checkedAt: ''
    },
    attachments: collectAttachmentMetadata('f-kanit'),
    status: 'Açık',
    durum: 'Açık',
    tarihOlustur: todayISO(),
    createdAt: nowISO(),
    createdBy: actor.email,
    createdByName: actor.name,
    updatedAt: nowISO(),
    auditTrail: [{at: nowISO(), actor: actor.name, actorEmail: actor.email, action: 'DÖF oluşturuldu', note: 'Kayıt Açık durumunda başlatıldı.'}]
  };
  dofList.push(record);
  showAlert('dof-alert', `${no} başarıyla kaydedildi. Detay, onay akışı ve PDF İndir butonu Tüm Kayıtlar bölümünden açılabilir.`, 'ok');
  updateBadges();
  renderKayitlar();
  saveState();
  clearDOF();
}

function canEditDof(d) {
  const status = dofStatus(d);
  if(status === 'İptal Edildi') return false;
  if(status === 'Kapandı') return hasPermission('dof:reopen') || isAdminUser();
  if(hasPermission('dof:edit')) return true;
  return hasPermission('dof:edit_own_open') && isRecordOwner(d) && status === 'Açık';
}

// Override: DÖF kayıtları masaüstünde tablo, telefonda kart görünümü ile gösterilir.
function ensureMobileRecordHost(tbodyId, hostId) {
  const tbody = document.getElementById(tbodyId);
  if(!tbody) return null;
  let host = document.getElementById(hostId);
  if(host) return host;
  host = document.createElement('div');
  host.id = hostId;
  host.className = 'mobile-record-list';
  const wrap = tbody.closest('.tw') || tbody.closest('.table-wrap') || tbody.closest('table');
  if(wrap && wrap.parentNode) wrap.parentNode.insertBefore(host, wrap.nextSibling);
  return host;
}

function mobileRecordMeta(label, value) {
  return `<div><span>${escapeHTML(label)}</span><strong>${escapeHTML(value || '—')}</strong></div>`;
}

function renderMobileDofCards() {
  const host = ensureMobileRecordHost('kayit-dof-rows', 'kayit-dof-mobile-cards');
  if(!host) return;
  if(!dofList.length) {
    host.innerHTML = '<div class="mobile-empty">Henüz DÖF kaydı yok. Hamburger menüden DÖF formuna gidip yeni kayıt açabilirsiniz.</div>';
    return;
  }
  host.innerHTML = dofList.map((d,i) => {
    const status = dofStatus(d);
    const termin = dofTerminInfo(d);
    return `<div class="mobile-record-card">
      <div class="mobile-record-head">
        <button class="linklike mobile-record-no" onclick="openDofDetail(${i})">${escapeHTML(d.no)}</button>
        <span class="badge ${dofStatusClass(status)}">${escapeHTML(status)}</span>
      </div>
      <div class="mobile-record-title">${escapeHTML(d.urun !== '—' ? d.urun : d.aciklama || d.kaynak)}</div>
      <div class="mobile-record-meta">
        ${mobileRecordMeta('Tür', d.tur)}
        ${mobileRecordMeta('Kaynak', d.kaynak)}
        ${mobileRecordMeta('Bölüm', d.bolum)}
        ${mobileRecordMeta('Termin', d.tarih || '—')}
      </div>
      <div style="margin-top:10px"><span class="badge ${termin.cls}">${escapeHTML(termin.label)}</span></div>
      <div class="mobile-record-actions">
        <button class="btn btn-ghost btn-sm" onclick="openDofDetail(${i})">Detay</button>
        <button class="btn btn-accent btn-sm" onclick="printDofReport(${i})" ${hasPermission('pdf:view')?'':'disabled title="PDF görüntüleme yetkiniz yok"'}>PDF</button>
      </div>
    </div>`;
  }).join('');
}

function renderMobileComplaintCards() {
  const host = ensureMobileRecordHost('kayit-sik-rows', 'kayit-sik-mobile-cards');
  if(!host) return;
  if(!sikList.length) {
    host.innerHTML = '<div class="mobile-empty">Henüz şikayet kaydı yok.</div>';
    return;
  }
  host.innerHTML = sikList.map((s,i) => `<div class="mobile-record-card">
    <div class="mobile-record-head">
      <div class="mobile-record-no">Şikayet #${escapeHTML(s.no)}</div>
      <span class="badge ${s.mem==='Sağlandı'?'b-green':'b-orange'}">${escapeHTML(s.mem)}</span>
    </div>
    <div class="mobile-record-title">${escapeHTML(s.konu)}</div>
    <div class="mobile-record-meta">
      ${mobileRecordMeta('Müşteri', s.musteri)}
      ${mobileRecordMeta('Kategori', s.kategori)}
      ${mobileRecordMeta('Miktar', `${s.miktar || '0'} ton`)}
      ${mobileRecordMeta('Ay', s.ay)}
    </div>
    <div class="mobile-record-actions">
      <button class="btn btn-ghost btn-sm" onclick="viewSikayet(${i})">Detay</button>
      <button class="btn btn-ghost btn-sm" onclick="showPanel('dof', null)">DÖF Aç</button>
    </div>
  </div>`).join('');
}

function renderKayitlar() {
  normalizeDofList();
  const dofRows = document.getElementById('kayit-dof-rows');
  if(!dofRows) return;
  if(!dofList.length) dofRows.innerHTML = '<tr><td colspan="9" class="empty-row">DÖF kaydı yok</td></tr>';
  else dofRows.innerHTML = dofList.map((d,i) => {
    const status = dofStatus(d);
    const termin = dofTerminInfo(d);
    return `<tr>
      <td><button class="linklike" onclick="openDofDetail(${i})">${escapeHTML(d.no)}</button></td>
      <td><span class="badge ${d.tur==='Düzeltici'?'b-blue':'b-accent'}">${escapeHTML(d.tur)}</span></td>
      <td style="color:var(--text3)">${escapeHTML(d.kaynak)}</td>
      <td>${escapeHTML(d.urun)}</td>
      <td style="color:var(--text3)">${escapeHTML(d.bolum)}</td>
      <td style="color:var(--text3)">${escapeHTML(d.tarih || '—')}</td>
      <td><span class="badge ${termin.cls}">${escapeHTML(termin.label)}</span></td>
      <td><span class="badge ${dofStatusClass(status)}">${escapeHTML(status)}</span></td>
      <td><div class="row-actions">
        <button class="btn btn-ghost btn-sm" onclick="openDofDetail(${i})">Detay</button>
        <button class="btn btn-accent btn-sm" onclick="printDofReport(${i})" ${hasPermission('pdf:view')?'':'disabled title="PDF görüntüleme yetkiniz yok"'}>PDF İndir</button>
        <button class="btn btn-danger btn-sm" onclick="cancelDof(${i})" ${canCancelDof(d)?'':'disabled title="İptal yetkisi Kalite Müdürü veya Firma Yöneticisi rolündedir"'}>İptal</button>
      </div></td>
    </tr>`;
  }).join('');

  renderMobileDofCards();
  const sikRows = document.getElementById('kayit-sik-rows');
  if(sikRows) sikRows.innerHTML = sikayetRowsHTML();
  renderMobileComplaintCards();
  renderSikayetPanel();
}

function openDofDetail(i) {
  normalizeDofList();
  const d = dofList[i];
  if(!d) return;
  const status = dofStatus(d);
  const termin = dofTerminInfo(d);
  const editable = canEditDof(d);
  const modal = document.getElementById('dof-detail-modal');
  const title = document.getElementById('dof-detail-title');
  const sub = document.getElementById('dof-detail-sub');
  const body = document.getElementById('dof-detail-body');
  if(!modal || !body) return;
  const pdfBtn = document.getElementById('dof-detail-pdf-btn');
  if(pdfBtn) {
    pdfBtn.style.display = 'inline-flex';
    pdfBtn.onclick = () => printDofReport(i);
  }
  title.textContent = `${d.no} — DÖF Detayı`;
  sub.innerHTML = `Durum: <strong>${escapeHTML(status)}</strong> · Termin: <strong>${escapeHTML(d.tarih || '—')}</strong> · Oluşturan: <strong>${escapeHTML(d.createdByName || d.createdBy || '—')}</strong>`;
  const nedenler = (Array.isArray(d.nedenler) ? d.nedenler : []).filter(Boolean);
  const attachments = Array.isArray(d.attachments) ? d.attachments : [];
  const audit = Array.isArray(d.auditTrail) ? d.auditTrail : [];
  const actor = currentActor();
  const currentRole = roleInfo(actor.role);
  const statusOptions = [...DOF_WORKFLOW,'İptal Edildi'].map(st => {
    const allowed = st === status || canTransitionDof(d, st);
    return `<option ${st===status?'selected':''} ${allowed?'':'disabled'}>${escapeHTML(st)}</option>`;
  }).join('');
  const canUpdateStatus = [...DOF_WORKFLOW,'İptal Edildi'].some(st => st !== status && canTransitionDof(d, st));
  const attachmentAllowed = canAddDofAttachment(d);
  const cancelAllowed = canCancelDof(d);
  body.innerHTML = `
    ${workflowHTML(status)}
    <div class="role-access-note">
      <strong>Aktif rol:</strong> ${escapeHTML(currentRole.label)} · ${escapeHTML(currentRole.description)}
    </div>
    <div class="detail-grid" style="margin-bottom:12px">
      <div><span>DÖF No</span><strong>${escapeHTML(d.no)}</strong></div>
      <div><span>Durum</span><strong><span class="badge ${dofStatusClass(status)}">${escapeHTML(status)}</span></strong></div>
      <div><span>Termin Durumu</span><strong><span class="badge ${termin.cls}">${escapeHTML(termin.label)}</span></strong></div>
      <div><span>Tür</span><strong>${escapeHTML(d.tur)}</strong></div>
      <div><span>Kaynak</span><strong>${escapeHTML(d.kaynak)}</strong></div>
      <div><span>Uygunsuzluk Kaynağı</span><strong>${escapeHTML(d.upkaynak || '—')}</strong></div>
      <div><span>Bölüm</span><strong>${escapeHTML(d.bolum)}</strong></div>
      <div><span>Ürün / Süreç</span><strong>${escapeHTML(d.urun)}</strong></div>
      <div><span>Sorumlu</span><strong>${escapeHTML(d.sorumlu || '—')}</strong></div>
      <div><span>Onaylayan</span><strong>${escapeHTML(d.onay || '—')}</strong></div>
      <div><span>Oluşturma</span><strong>${escapeHTML(formatDateTime(d.createdAt))}</strong></div>
      <div><span>Son Güncelleme</span><strong>${escapeHTML(formatDateTime(d.updatedAt))}</strong></div>
    </div>

    <div class="dof-detail-section">
      <h3>Uygunsuzluk ve Aksiyon Özeti</h3>
      <div class="grid2">
        <div class="fg col-full"><label>Uygunsuzluk Açıklaması</label><div class="readonly-block">${escapeHTML(d.aciklama || '—')}</div></div>
        <div class="fg col-full"><label>Anlık Düzeltme</label><div class="readonly-block">${escapeHTML(d.duzeltme || '—')}</div></div>
        <div class="fg col-full"><label>Planlanan Aksiyonlar</label><div class="readonly-block">${escapeHTML(d.aksiyon || '—')}</div></div>
        <div class="fg"><label>Kök Neden Sınıfı</label><div class="readonly-block">${escapeHTML(d.kokneden || '—')}</div></div>
        <div class="fg"><label>Doğrulama Durumu</label><div class="readonly-block">${escapeHTML(d.dogrulama || '—')}</div></div>
        <div class="fg col-full"><label>5 Neden Analizi</label><div class="readonly-block">${nedenler.length ? nedenler.map((n,idx)=>`${idx+1}. ${n}`).join('\n') : '—'}</div></div>
      </div>
    </div>

    <div class="dof-detail-section">
      <h3>Onay Akışı ve Durum Yönetimi</h3>
      <div class="grid2">
        <div class="fg"><label>Yeni Durum</label><select id="dof-status-${i}" ${status==='İptal Edildi' || !canUpdateStatus?'disabled':''}>${statusOptions}</select></div>
        <div class="fg"><label>Durum Notu</label><input id="dof-status-note-${i}" placeholder="Örn. aksiyon uygulandı, etkinlik kontrolü bekleniyor..." ${canUpdateStatus?'':'disabled'}></div>
      </div>
      <div class="actions"><button class="btn btn-accent" onclick="updateDofStatus(${i})" ${canUpdateStatus?'':'disabled title="Bu rol için uygun durum geçişi yok"'}>Durumu Güncelle</button></div>
    </div>

    <div class="dof-detail-section">
      <h3>Düzenleme</h3>
      ${editable ? `<div class="grid2">
        <div class="fg"><label>Ürün / Süreç</label><input id="dof-edit-urun-${i}" value="${escapeHTML(d.urun || '')}"></div>
        <div class="fg"><label>Bölüm</label><input id="dof-edit-bolum-${i}" value="${escapeHTML(d.bolum || '')}"></div>
        <div class="fg"><label>Sorumlu</label><input id="dof-edit-sorumlu-${i}" value="${escapeHTML(d.sorumlu || '')}"></div>
        <div class="fg"><label>Onaylayan</label><input id="dof-edit-onay-${i}" value="${escapeHTML(d.onay || '')}"></div>
        <div class="fg"><label>Termin</label><input type="date" id="dof-edit-tarih-${i}" value="${escapeHTML(d.tarih || '')}"></div>
        <div class="fg"><label>Doğrulama</label><select id="dof-edit-dogrulama-${i}">${['Beklemede','Doğrulandı — Etkili','Doğrulandı — Etkisiz'].map(v => `<option ${v===(d.dogrulama||'Beklemede')?'selected':''}>${escapeHTML(v)}</option>`).join('')}</select></div>
        <div class="fg col-full"><label>Uygunsuzluk Açıklaması</label><textarea id="dof-edit-aciklama-${i}">${escapeHTML(d.aciklama || '')}</textarea></div>
        <div class="fg col-full"><label>Anlık Düzeltme</label><textarea id="dof-edit-duzeltme-${i}">${escapeHTML(d.duzeltme || '')}</textarea></div>
        <div class="fg col-full"><label>Planlanan Aksiyonlar</label><textarea id="dof-edit-aksiyon-${i}">${escapeHTML(d.aksiyon || '')}</textarea></div>
        <div class="fg"><label>Etkinlik Kontrol Tarihi</label><input type="date" id="dof-edit-eff-date-${i}" value="${escapeHTML(d.effectiveness?.dueDate || '')}"></div>
        <div class="fg"><label>Etkinlik Kontrol Sorumlusu</label><input id="dof-edit-eff-resp-${i}" value="${escapeHTML(d.effectiveness?.responsible || '')}"></div>
        <div class="fg col-full"><label>Etkinlik Kontrol Notu</label><textarea id="dof-edit-eff-result-${i}">${escapeHTML(d.effectiveness?.result || '')}</textarea></div>
      </div>
      <div class="actions"><button class="btn btn-accent" onclick="saveDofEdit(${i})">Değişiklikleri Kaydet</button></div>` : `<div class="alert alert-warn" style="display:flex;margin:0">Bu DÖF kapalı/iptal durumda olduğu için düzenlemeye kapalıdır. Kalite Müdürü veya Firma Yöneticisi kapalı kaydı yeniden açabilir.</div>`}
    </div>

    <div class="dof-detail-section">
      <h3>Kanıt / Ek Dosyalar</h3>
      <div class="attachment-list" style="margin-bottom:12px">${attachments.length ? attachments.map(a => `<span class="attachment-chip">📎 ${escapeHTML(a.name)} · ${escapeHTML(formatFileSize(a.size))}</span>`).join('') : '<span class="empty-row" style="padding:8px">Ek kanıt yok</span>'}</div>
      <div class="fg"><label>Yeni Kanıt Ekle</label><input type="file" id="dof-extra-files-${i}" multiple ${attachmentAllowed?'':'disabled'}></div>
      <div class="actions"><button class="btn btn-ghost" onclick="addDofAttachments(${i})" ${attachmentAllowed?'':'disabled title="Kanıt ekleme yetkiniz yok"'}>Kanıtları Ekle</button></div>
    </div>

    <div class="dof-detail-section">
      <h3>Audit Trail</h3>
      <div class="audit-list">${audit.length ? audit.map(a => `<div class="audit-item"><strong>${escapeHTML(a.action)}</strong>${a.note?` — ${escapeHTML(a.note)}`:''}<span>${escapeHTML(formatDateTime(a.at))} · ${escapeHTML(a.actor || '—')} · ${escapeHTML(a.actorEmail || '')}</span></div>`).join('') : '<div class="empty-row">İşlem geçmişi yok</div>'}</div>
    </div>

    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px">
      <button class="btn btn-accent" onclick="printDofReport(${i})">PDF İndir / Rapor</button>
      <button class="btn btn-danger" onclick="cancelDof(${i})" ${cancelAllowed?'':'disabled title="İptal yetkisi Kalite Müdürü veya Firma Yöneticisi rolündedir"'}>DÖF İptal Et</button>
    </div>
  `;
  modal.classList.add('open');
}

function closeDofDetail() {
  const modal = document.getElementById('dof-detail-modal');
  const pdfBtn = document.getElementById('dof-detail-pdf-btn');
  if(pdfBtn) pdfBtn.onclick = null;
  if(modal) modal.classList.remove('open');
}

function saveDofEdit(i) {
  const d = dofList[i];
  if(!d) return;
  if(!canEditDof(d)) { alert('Bu DÖF kaydını düzenleme yetkiniz yok. Operatör yalnızca kendi açık DÖF kayıtlarını düzenleyebilir.'); return; }
  d.urun = document.getElementById(`dof-edit-urun-${i}`).value || '—';
  d.bolum = document.getElementById(`dof-edit-bolum-${i}`).value || '—';
  d.sorumlu = document.getElementById(`dof-edit-sorumlu-${i}`).value || '—';
  d.onay = document.getElementById(`dof-edit-onay-${i}`).value || '—';
  d.tarih = document.getElementById(`dof-edit-tarih-${i}`).value || '';
  d.termin = d.tarih;
  d.aciklama = document.getElementById(`dof-edit-aciklama-${i}`).value || '';
  d.duzeltme = document.getElementById(`dof-edit-duzeltme-${i}`).value || '';
  d.aksiyon = document.getElementById(`dof-edit-aksiyon-${i}`).value || '';
  d.dogrulama = document.getElementById(`dof-edit-dogrulama-${i}`).value || 'Beklemede';
  d.effectiveness = {
    dueDate: document.getElementById(`dof-edit-eff-date-${i}`).value || '',
    responsible: document.getElementById(`dof-edit-eff-resp-${i}`).value || '',
    result: document.getElementById(`dof-edit-eff-result-${i}`).value || '',
    checkedAt: d.dogrulama && d.dogrulama !== 'Beklemede' ? nowISO() : (d.effectiveness?.checkedAt || '')
  };
  addDofAudit(d, 'DÖF güncellendi', 'Detay alanları düzenlendi.');
  saveState();
  renderKayitlar();
  updateBadges();
  openDofDetail(i);
  showToast(`${d.no} güncellendi.`);
}

function updateDofStatus(i) {
  const d = dofList[i];
  if(!d) return;
  const oldStatus = dofStatus(d);
  if(oldStatus === 'İptal Edildi') return;
  if(oldStatus === 'Kapandı' && !hasPermission('dof:reopen')) {
    alert('Kapalı DÖF yalnızca Kalite Müdürü veya Firma Yöneticisi tarafından yeniden açılabilir.');
    return;
  }
  const next = document.getElementById(`dof-status-${i}`).value;
  if(!canTransitionDof(d, next)) { alert(`Bu durum geçişi için yetkiniz yok. Aktif rol: ${roleLabel(currentActor().role)}.`); return; }
  const note = document.getElementById(`dof-status-note-${i}`).value.trim();
  if(next === 'Kapandı') {
    const effectiveOk = d.dogrulama && d.dogrulama !== 'Beklemede';
    const effNote = String(d.effectiveness?.result || '').trim();
    if(!effectiveOk || !effNote) {
      alert('DÖF kapatılmadan önce doğrulama durumu ve etkinlik kontrol notu tamamlanmalıdır.');
      return;
    }
  }
  d.status = next;
  d.durum = next;
  if(next === 'Kapandı') { d.closedAt = nowISO(); d.closedBy = currentActor().email; }
  if(next === 'İptal Edildi') { d.cancelledAt = nowISO(); d.cancelledBy = currentActor().email; }
  addDofAudit(d, `Durum değişti: ${oldStatus} → ${next}`, note || 'Durum akışı güncellendi.');
  saveState();
  renderKayitlar();
  updateBadges();
  openDofDetail(i);
}

function cancelDof(i) {
  const d = dofList[i];
  if(!d) return;
  if(!canCancelDof(d)) { alert('DÖF iptal etme yetkisi yalnızca Kalite Müdürü veya Firma Yöneticisi rolündedir.'); return; }
  if(dofStatus(d) === 'İptal Edildi') return;
  const reason = prompt(`${d.no} silinmeyecek, "İptal Edildi" durumuna alınacak. İptal nedeni yazın:`);
  if(reason === null) return;
  if(!reason.trim()) { alert('İptal nedeni zorunludur.'); return; }
  const oldStatus = dofStatus(d);
  d.status = 'İptal Edildi';
  d.durum = 'İptal Edildi';
  d.cancelReason = reason.trim();
  d.cancelledAt = nowISO();
  d.cancelledBy = currentActor().email;
  addDofAudit(d, `DÖF iptal edildi: ${oldStatus} → İptal Edildi`, reason.trim());
  saveState();
  renderKayitlar();
  updateBadges();
  closeDofDetail();
  showToast(`${d.no} iptal edildi. Kayıt silinmedi, audit trail içinde saklandı.`);
}

function addDofAttachments(i) {
  const d = dofList[i];
  if(!d) return;
  if(!canAddDofAttachment(d)) { alert('Bu DÖF kaydına kanıt ekleme yetkiniz yok.'); return; }
  const list = collectAttachmentMetadata(`dof-extra-files-${i}`);
  if(!list.length) { alert('Eklenecek dosya seçilmedi.'); return; }
  d.attachments = [...(Array.isArray(d.attachments) ? d.attachments : []), ...list];
  addDofAudit(d, 'Kanıt eklendi', `${list.length} dosya: ${list.map(x=>x.name).join(', ')}`);
  saveState();
  openDofDetail(i);
  showToast('Kanıt bilgisi DÖF kaydına eklendi.');
}

// Eski kapat/aç butonu için geriye uyumluluk: artık workflow'a taşır.
function toggleDOF(i) {
  const d = dofList[i];
  if(!d) return;
  const oldStatus = dofStatus(d);
  const next = oldStatus === 'Kapandı' ? 'Açık' : 'Kapandı';
  d.status = next;
  d.durum = next;
  addDofAudit(d, `Hızlı durum değişti: ${oldStatus} → ${next}`, 'Tablo hızlı işleminden güncellendi.');
  renderKayitlar();
  updateBadges();
  saveState();
}
