// QMS Pro — Quality scope extension modules
// Adds responsibility matrix, supplier risk tracking, competency matrix and static FMEA/SPC cards for demo use.
// Live SaaS version should move these arrays to Supabase tables with Auth + RLS.

function scopeEsc(value) {
  return typeof escapeHTML === 'function' ? escapeHTML(value) : String(value ?? '');
}
function scopeVal(id) {
  return String(document.getElementById(id)?.value || '').trim();
}
function scopeDateLabel(value) {
  return value || '—';
}
function scopeActorName() {
  try { return currentActor().name || currentActor().email || 'Kullanıcı'; }
  catch(e) { return 'Kullanıcı'; }
}
function ensureQualityScopeArrays() {
  if(!Array.isArray(responsibilityRecords)) responsibilityRecords = [];
  if(!Array.isArray(supplierRecords)) supplierRecords = [];
  if(!Array.isArray(competencyRecords)) competencyRecords = [];
  if(!Array.isArray(advancedAnalysisRecords)) advancedAnalysisRecords = [];
}
function nextScopeId(prefix, arr) {
  return `${prefix}-${String((arr || []).length + 1).padStart(3, '0')}`;
}
function scopeStatusBadge(label) {
  const value = String(label || '—');
  const low = value.toLocaleLowerCase('tr-TR');
  let cls = 'badge';
  if(low.includes('kritik') || low.includes('yüksek') || low.includes('geçmiş') || low.includes('eksik') || low.includes('onaysız')) cls += ' badge-red';
  else if(low.includes('orta') || low.includes('yaklaşıyor') || low.includes('bekliyor') || low.includes('şartlı') || low.includes('takip')) cls += ' badge-orange';
  else cls += ' badge-green';
  return `<span class="${cls}">${scopeEsc(value)}</span>`;
}
function canScopeView(moduleName) {
  if(typeof isPlatformAdmin === 'function' && isPlatformAdmin()) return false;
  if(typeof hasPermission !== 'function') return true;
  return hasPermission(`${moduleName}:view`) || hasPermission(`${moduleName}:create`);
}
function scopeLockedRow(colspan, label) {
  const role = typeof roleInfo === 'function' ? roleInfo(currentActor().role).label : 'Bu rol';
  return `<tr><td colspan="${colspan}" class="empty-row">${scopeEsc(role)} rolü için ${scopeEsc(label)} modülü kapalıdır.</td></tr>`;
}
function scopeSaveAndRefresh() {
  if(typeof saveState === 'function') saveState();
  if(typeof renderResponsibilityPanel === 'function') renderResponsibilityPanel();
  if(typeof renderSupplierPanel === 'function') renderSupplierPanel();
  if(typeof renderCompetencyPanel === 'function') renderCompetencyPanel();
  if(typeof renderAdvancedAnalysisPanel === 'function') renderAdvancedAnalysisPanel();
  if(typeof updateQualityScopeDashboard === 'function') updateQualityScopeDashboard();
  if(typeof updateQualityScopeBadges === 'function') updateQualityScopeBadges();
  if(typeof renderKpiPanel === 'function') renderKpiPanel();
}

function saveResponsibilityRecord() {
  if(typeof requirePermission === 'function' && !requirePermission('responsibility:create', 'Sorumluluk matrisi kaydı oluşturma yetkiniz yok.')) return;
  ensureQualityScopeArrays();
  const process = scopeVal('resp-process');
  if(!process) { alert('Süreç / alan yazmalısınız.'); return; }
  responsibilityRecords.unshift({
    id: nextScopeId('RACI', responsibilityRecords),
    process,
    owner: scopeVal('resp-owner') || '—',
    support: scopeVal('resp-support') || '—',
    authority: scopeVal('resp-authority') || '—',
    reviewDate: scopeVal('resp-review') || '',
    status: scopeVal('resp-status') || 'Aktif',
    note: scopeVal('resp-note') || '',
    createdAt: typeof nowISO === 'function' ? nowISO() : new Date().toISOString(),
    createdBy: scopeActorName()
  });
  ['resp-process','resp-owner','resp-support','resp-note'].forEach(id => { const el = document.getElementById(id); if(el) el.value = ''; });
  const st = document.getElementById('resp-status'); if(st) st.value = 'Aktif';
  scopeSaveAndRefresh();
  if(typeof showToast === 'function') showToast('Sorumluluk kaydı oluşturuldu.');
}
function renderResponsibilityPanel() {
  const body = document.getElementById('resp-rows');
  if(!body) return;
  ensureQualityScopeArrays();
  if(!canScopeView('responsibility')) { body.innerHTML = scopeLockedRow(7, 'Sorumluluk Matrisi'); return; }
  if(!responsibilityRecords.length) { body.innerHTML = '<tr><td colspan="7" class="empty-row">Kayıt yok</td></tr>'; return; }
  body.innerHTML = responsibilityRecords.map(r => `<tr>
    <td><strong>${scopeEsc(r.process)}</strong><br><small>${scopeEsc(r.id)}</small></td>
    <td>${scopeEsc(r.owner)}</td>
    <td>${scopeEsc(r.support)}</td>
    <td>${scopeEsc(r.authority)}</td>
    <td>${scopeEsc(scopeDateLabel(r.reviewDate))}</td>
    <td>${scopeStatusBadge(r.status)}</td>
    <td><button class="btn btn-ghost btn-sm" onclick="openResponsibilityDetail('${scopeEsc(r.id)}')">Detay</button></td>
  </tr>`).join('');
}
function openResponsibilityDetail(id) {
  ensureQualityScopeArrays();
  const r = responsibilityRecords.find(x => String(x.id) === String(id));
  if(!r) return;
  const html = `<div class="detail-grid">
    ${moduleField('Kayıt No', r.id)}${moduleField('Süreç / Alan', r.process)}${moduleField('Süreç Sahibi', r.owner)}${moduleField('Destek Rol', r.support)}
    ${moduleField('Karar Yetkisi', r.authority)}${moduleField('Gözden Geçirme', r.reviewDate)}${moduleField('Durum', r.status)}${moduleField('Oluşturan', r.createdBy)}
  </div><div class="dof-detail-section"><h3>Not</h3><div class="readonly-block">${scopeEsc(r.note || '—')}</div></div>
  <div class="dof-detail-section"><h3>Canlı sistem notu</h3><div class="readonly-block">Bu kayıt Supabase sürümünde şirket bazlı RLS ile yalnızca ilgili firma kullanıcıları tarafından görüntülenecektir.</div></div>`;
  openGenericDetailModal('resp-detail-modal', `${r.id} — Sorumluluk Detayı`, r.process || '', html);
}

function saveSupplierRecord() {
  if(typeof requirePermission === 'function' && !requirePermission('supplier:create', 'Tedarikçi kaydı oluşturma yetkiniz yok.')) return;
  ensureQualityScopeArrays();
  const name = scopeVal('sup-name');
  if(!name) { alert('Tedarikçi adı yazmalısınız.'); return; }
  const score = Math.max(0, Math.min(100, Number(scopeVal('sup-score') || 0)));
  supplierRecords.unshift({
    id: nextScopeId('SUP', supplierRecords),
    name,
    category: scopeVal('sup-category') || '—',
    risk: scopeVal('sup-risk') || 'Orta',
    approval: scopeVal('sup-approval') || 'Onay Bekliyor',
    documentStatus: scopeVal('sup-doc') || 'Eksik Belge',
    evalDate: scopeVal('supplier-eval-date') || '',
    score: score || '',
    owner: scopeVal('sup-owner') || '—',
    actionStatus: scopeVal('sup-action-status') || 'Aksiyon Yok',
    action: scopeVal('sup-action') || '',
    createdAt: typeof nowISO === 'function' ? nowISO() : new Date().toISOString(),
    createdBy: scopeActorName()
  });
  ['sup-name','sup-score','sup-owner','sup-action'].forEach(id => { const el = document.getElementById(id); if(el) el.value = ''; });
  scopeSaveAndRefresh();
  if(typeof showToast === 'function') showToast('Tedarikçi değerlendirmesi kaydedildi.');
}
function renderSupplierPanel() {
  const body = document.getElementById('supplier-rows');
  if(!body) return;
  ensureQualityScopeArrays();
  if(!canScopeView('supplier')) { body.innerHTML = scopeLockedRow(8, 'Tedarikçi Risk'); return; }
  if(!supplierRecords.length) { body.innerHTML = '<tr><td colspan="8" class="empty-row">Kayıt yok</td></tr>'; return; }
  body.innerHTML = supplierRecords.map(s => `<tr>
    <td><strong>${scopeEsc(s.name)}</strong><br><small>${scopeEsc(s.id)}</small></td>
    <td>${scopeEsc(s.category)}</td>
    <td>${scopeStatusBadge(s.risk)}</td>
    <td>${scopeEsc(s.approval)}</td>
    <td>${scopeStatusBadge(s.documentStatus)}</td>
    <td>${scopeEsc(s.score || '—')}</td>
    <td>${scopeStatusBadge(s.actionStatus)}</td>
    <td><button class="btn btn-ghost btn-sm" onclick="openSupplierDetail('${scopeEsc(s.id)}')">Detay</button></td>
  </tr>`).join('');
}
function openSupplierDetail(id) {
  ensureQualityScopeArrays();
  const s = supplierRecords.find(x => String(x.id) === String(id));
  if(!s) return;
  const html = `<div class="detail-grid">
    ${moduleField('Kayıt No', s.id)}${moduleField('Tedarikçi', s.name)}${moduleField('Kategori', s.category)}${moduleField('Risk', s.risk)}
    ${moduleField('Onay', s.approval)}${moduleField('Belge Durumu', s.documentStatus)}${moduleField('Son Değerlendirme', s.evalDate)}${moduleField('Puan', s.score || '—')}
    ${moduleField('Sorumlu', s.owner)}${moduleField('Aksiyon Durumu', s.actionStatus)}${moduleField('Oluşturan', s.createdBy)}
  </div><div class="dof-detail-section"><h3>Aksiyon / Not</h3><div class="readonly-block">${scopeEsc(s.action || '—')}</div></div>
  <div class="dof-detail-section"><h3>Supabase'e taşınacak</h3><div class="readonly-block">Belge yükleme, belge son tarih alarmı, tedarikçi portalı ve otomatik mail bildirimleri backend/Supabase aşamasında tamamlanacaktır.</div></div>`;
  openGenericDetailModal('supplier-detail-modal', `${s.id} — Tedarikçi Detayı`, s.name || '', html);
}

function saveCompetencyRecord() {
  if(typeof requirePermission === 'function' && !requirePermission('competency:create', 'Yetkinlik kaydı oluşturma yetkiniz yok.')) return;
  ensureQualityScopeArrays();
  const person = scopeVal('comp-person');
  if(!person) { alert('Çalışan adı yazmalısınız.'); return; }
  competencyRecords.unshift({
    id: nextScopeId('CMP', competencyRecords),
    person,
    role: scopeVal('comp-role') || '—',
    topic: scopeVal('comp-topic') || '—',
    level: scopeVal('comp-level') || 'Başlangıç',
    result: scopeVal('comp-result') || 'Değerlendirme Bekliyor',
    date: scopeVal('competency-date') || '',
    due: scopeVal('competency-due') || '',
    evaluator: scopeVal('comp-evaluator') || '—',
    status: scopeVal('comp-status') || 'Geçerli',
    note: scopeVal('comp-note') || '',
    createdAt: typeof nowISO === 'function' ? nowISO() : new Date().toISOString(),
    createdBy: scopeActorName()
  });
  ['comp-person','comp-role','comp-topic','comp-evaluator','comp-note'].forEach(id => { const el = document.getElementById(id); if(el) el.value = ''; });
  scopeSaveAndRefresh();
  if(typeof showToast === 'function') showToast('Yetkinlik kaydı oluşturuldu.');
}
function renderCompetencyPanel() {
  const body = document.getElementById('competency-rows');
  if(!body) return;
  ensureQualityScopeArrays();
  if(!canScopeView('competency')) { body.innerHTML = scopeLockedRow(8, 'Yetkinlik Matrisi'); return; }
  if(!competencyRecords.length) { body.innerHTML = '<tr><td colspan="8" class="empty-row">Kayıt yok</td></tr>'; return; }
  body.innerHTML = competencyRecords.map(c => `<tr>
    <td><strong>${scopeEsc(c.person)}</strong><br><small>${scopeEsc(c.id)}</small></td>
    <td>${scopeEsc(c.role)}</td>
    <td>${scopeEsc(c.topic)}</td>
    <td>${scopeEsc(c.level)}</td>
    <td>${scopeStatusBadge(c.result)}</td>
    <td>${scopeEsc(scopeDateLabel(c.due))}</td>
    <td>${scopeStatusBadge(c.status)}</td>
    <td><button class="btn btn-ghost btn-sm" onclick="openCompetencyDetail('${scopeEsc(c.id)}')">Detay</button></td>
  </tr>`).join('');
}
function openCompetencyDetail(id) {
  ensureQualityScopeArrays();
  const c = competencyRecords.find(x => String(x.id) === String(id));
  if(!c) return;
  const html = `<div class="detail-grid">
    ${moduleField('Kayıt No', c.id)}${moduleField('Çalışan', c.person)}${moduleField('Rol', c.role)}${moduleField('Yetkinlik', c.topic)}
    ${moduleField('Seviye', c.level)}${moduleField('Sonuç', c.result)}${moduleField('Değerlendirme Tarihi', c.date)}${moduleField('Yenileme / Termin', c.due)}
    ${moduleField('Değerlendiren', c.evaluator)}${moduleField('Durum', c.status)}${moduleField('Oluşturan', c.createdBy)}
  </div><div class="dof-detail-section"><h3>Not</h3><div class="readonly-block">${scopeEsc(c.note || '—')}</div></div>`;
  openGenericDetailModal('competency-detail-modal', `${c.id} — Yetkinlik Detayı`, c.person || '', html);
}

function scopeDueNeedsAttention(dateValue) {
  if(!dateValue) return false;
  const now = new Date();
  const d = new Date(dateValue);
  if(Number.isNaN(d.getTime())) return false;
  const diff = (d - now) / (1000 * 60 * 60 * 24);
  return diff <= 30;
}
function updateQualityScopeBadges() {
  ensureQualityScopeArrays();
  const setText = (id, value) => { const el = document.getElementById(id); if(el) el.textContent = value; };
  const respNeeds = responsibilityRecords.filter(r => String(r.status || '').includes('Gözden') || String(r.status || '').includes('Revizyon') || scopeDueNeedsAttention(r.reviewDate)).length;
  const supplierNeeds = supplierRecords.filter(s => ['Yüksek','Kritik'].includes(s.risk) || ['Eksik Belge','Süresi Yaklaşıyor','Süresi Geçmiş'].includes(s.documentStatus) || ['Aksiyon Açık','Takipte'].includes(s.actionStatus)).length;
  const competencyNeeds = competencyRecords.filter(c => ['Tekrar Eğitim Gerekli','Değerlendirme Bekliyor'].includes(c.result) || ['Yenileme Yaklaşıyor','Eksik'].includes(c.status) || scopeDueNeedsAttention(c.due)).length;
  const advancedNeeds = (Array.isArray(advancedAnalysisRecords) ? advancedAnalysisRecords : []).filter(a => Number(a.rpn || 0) >= 100 || ['Kritik','Yüksek'].includes(a.priority) || Number(a.cpk || 0) < 1.33).length;
  setText('nb-resp', respNeeds);
  setText('nb-supplier', supplierNeeds);
  setText('nb-comp', competencyNeeds);
  setText('nb-advanced', advancedNeeds);
}
function updateQualityScopeDashboard() {
  const el = document.getElementById('quality-scope-dashboard');
  if(!el) return;
  ensureQualityScopeArrays();
  const note = el.querySelector('.scope-supabase-note');
  if(note) {
    const supplierNeeds = supplierRecords.filter(s => ['Yüksek','Kritik'].includes(s.risk) || ['Eksik Belge','Süresi Geçmiş'].includes(s.documentStatus)).length;
    const compNeeds = competencyRecords.filter(c => ['Tekrar Eğitim Gerekli','Değerlendirme Bekliyor'].includes(c.result) || ['Eksik'].includes(c.status)).length;
    const advancedNeeds = (Array.isArray(advancedAnalysisRecords) ? advancedAnalysisRecords : []).filter(a => Number(a.rpn || 0) >= 100 || ['Kritik','Yüksek'].includes(a.priority) || Number(a.cpk || 0) < 1.33).length;
    note.innerHTML = `Aktif demo kapsamı: ${responsibilityRecords.length} sorumluluk, ${supplierRecords.length} tedarikçi, ${competencyRecords.length} yetkinlik ve ${advancedAnalysisRecords.length} FMEA/SPC kaydı izleniyor. Dikkat isteyen alanlar: ${supplierNeeds} tedarikçi riski / belge, ${compNeeds} yetkinlik veya eğitim, ${advancedNeeds} FMEA/SPC takip noktası. Canlı SaaS sürümünde dosya saklama, değiştirilemez audit log, mail bildirimleri ve gerçek process mining entegrasyonu Supabase ile tamamlanacaktır.`;
  }
}

// Optional audit evidence field support. Existing audit module can store evidence later from detail screen;
// this hook also picks up future input ids if present.
(function initQualityScopeModule(){
  setTimeout(() => {
    try {
      ensureQualityScopeArrays();
      renderResponsibilityPanel();
      renderSupplierPanel();
      renderCompetencyPanel();
      if(typeof renderAdvancedAnalysisPanel === 'function') renderAdvancedAnalysisPanel();
      updateQualityScopeDashboard();
      updateQualityScopeBadges();
    } catch(e) { console.warn('Quality scope modules could not initialize', e); }
  }, 180);
})();
