// QMS Pro — FMEA, SPC and Process Mining demo tools
// Static demo layer: stores records in localStorage. Real event logs, automatic SPC data feeds and process mining connectors will move to Supabase/backend.

function advancedEsc(value) {
  return typeof escapeHTML === 'function' ? escapeHTML(value) : String(value ?? '');
}
function advancedVal(id) {
  return String(document.getElementById(id)?.value || '').trim();
}
function ensureAdvancedAnalysisArray() {
  if(!Array.isArray(advancedAnalysisRecords)) advancedAnalysisRecords = [];
}
function calculateRpn(severity, occurrence, detection) {
  return Math.max(1, Number(severity) || 1) * Math.max(1, Number(occurrence) || 1) * Math.max(1, Number(detection) || 1);
}
function advancedPriority(rpn, cpk) {
  const c = Number(cpk || 0);
  if(rpn >= 150 || (c && c < 1.0)) return 'Kritik';
  if(rpn >= 100 || (c && c < 1.33)) return 'Yüksek';
  if(rpn >= 60) return 'Orta';
  return 'Düşük';
}
function advancedBadge(label) {
  if(typeof scopeStatusBadge === 'function') return scopeStatusBadge(label);
  const low = String(label || '').toLocaleLowerCase('tr-TR');
  let cls = 'badge';
  if(low.includes('kritik') || low.includes('yüksek') || low.includes('açık')) cls += ' badge-red';
  else if(low.includes('orta') || low.includes('bekliyor') || low.includes('taslak')) cls += ' badge-orange';
  else cls += ' badge-green';
  return `<span class="${cls}">${advancedEsc(label)}</span>`;
}
function canAdvancedView() {
  if(typeof isPlatformAdmin === 'function' && isPlatformAdmin()) return false;
  if(typeof hasPermission !== 'function') return true;
  return hasPermission('advanced:view') || hasPermission('advanced:create');
}
function saveAdvancedAnalysisRecord() {
  if(typeof requirePermission === 'function' && !requirePermission('advanced:create', 'FMEA / SPC kaydı oluşturma yetkiniz yok.')) return;
  ensureAdvancedAnalysisArray();
  const process = advancedVal('adv-process');
  if(!process) { alert('Süreç / hat adı yazmalısınız.'); return; }
  const severity = Math.min(10, Math.max(1, Number(advancedVal('adv-severity') || 1)));
  const occurrence = Math.min(10, Math.max(1, Number(advancedVal('adv-occurrence') || 1)));
  const detection = Math.min(10, Math.max(1, Number(advancedVal('adv-detection') || 1)));
  const cpkRaw = advancedVal('adv-cpk');
  const cpk = cpkRaw === '' ? '' : Number(cpkRaw);
  const rpn = calculateRpn(severity, occurrence, detection);
  const priority = advancedPriority(rpn, cpk);
  advancedAnalysisRecords.unshift({
    id: `FMEA-SPC-${String(advancedAnalysisRecords.length + 1).padStart(3, '0')}`,
    process,
    failureMode: advancedVal('adv-failure') || '—',
    severity,
    occurrence,
    detection,
    rpn,
    spcMetric: advancedVal('adv-metric') || '—',
    cpk,
    processMiningStatus: advancedVal('adv-mining-status') || 'Supabase tarafında yapılacak',
    owner: advancedVal('adv-owner') || '—',
    action: advancedVal('adv-action') || '',
    priority,
    date: advancedVal('advanced-date') || '',
    createdAt: typeof nowISO === 'function' ? nowISO() : new Date().toISOString(),
    createdBy: typeof scopeActorName === 'function' ? scopeActorName() : 'Kullanıcı'
  });
  ['adv-process','adv-failure','adv-metric','adv-cpk','adv-owner','adv-action'].forEach(id => { const el = document.getElementById(id); if(el) el.value = ''; });
  if(document.getElementById('adv-severity')) document.getElementById('adv-severity').value = '5';
  if(document.getElementById('adv-occurrence')) document.getElementById('adv-occurrence').value = '4';
  if(document.getElementById('adv-detection')) document.getElementById('adv-detection').value = '4';
  if(typeof saveState === 'function') saveState();
  renderAdvancedAnalysisPanel();
  if(typeof updateQualityScopeBadges === 'function') updateQualityScopeBadges();
  if(typeof updateQualityScopeDashboard === 'function') updateQualityScopeDashboard();
  if(typeof renderKpiPanel === 'function') renderKpiPanel();
  if(typeof showToast === 'function') showToast('FMEA / SPC kaydı oluşturuldu.');
}
function renderAdvancedAnalysisPanel() {
  const body = document.getElementById('advanced-rows');
  if(!body) return;
  ensureAdvancedAnalysisArray();
  if(!canAdvancedView()) { body.innerHTML = '<tr><td colspan="9" class="empty-row">Bu rol için FMEA / SPC modülü kapalıdır.</td></tr>'; return; }
  if(!advancedAnalysisRecords.length) { body.innerHTML = '<tr><td colspan="9" class="empty-row">Kayıt yok</td></tr>'; return; }
  body.innerHTML = advancedAnalysisRecords.map(a => `<tr>
    <td><strong>${advancedEsc(a.process)}</strong><br><small>${advancedEsc(a.id)}</small></td>
    <td>${advancedEsc(a.failureMode)}</td>
    <td>${advancedEsc(a.severity)} / ${advancedEsc(a.occurrence)} / ${advancedEsc(a.detection)}</td>
    <td>${advancedBadge(a.rpn)}</td>
    <td>${advancedEsc(a.spcMetric)}</td>
    <td>${advancedEsc(a.cpk === '' ? '—' : a.cpk)}</td>
    <td>${advancedBadge(a.priority)}</td>
    <td>${advancedEsc(a.processMiningStatus)}</td>
    <td><button class="btn btn-ghost btn-sm" onclick="openAdvancedAnalysisDetail('${advancedEsc(a.id)}')">Detay</button></td>
  </tr>`).join('');
  renderAdvancedSummary();
}
function renderAdvancedSummary() {
  const box = document.getElementById('advanced-summary');
  if(!box) return;
  ensureAdvancedAnalysisArray();
  const total = advancedAnalysisRecords.length;
  const high = advancedAnalysisRecords.filter(a => ['Kritik','Yüksek'].includes(a.priority)).length;
  const weakCpk = advancedAnalysisRecords.filter(a => Number(a.cpk || 0) && Number(a.cpk || 0) < 1.33).length;
  const miningWait = advancedAnalysisRecords.filter(a => String(a.processMiningStatus || '').includes('Supabase') || String(a.processMiningStatus || '').includes('Bekliyor')).length;
  box.innerHTML = `<div class="metrics module-metrics">
    <div class="metric"><div class="metric-val">${total}</div><div class="metric-label">FMEA/SPC kaydı</div></div>
    <div class="metric"><div class="metric-val" style="color:var(--red)">${high}</div><div class="metric-label">Yüksek/Kritik öncelik</div></div>
    <div class="metric"><div class="metric-val" style="color:var(--orange)">${weakCpk}</div><div class="metric-label">Cpk &lt; 1.33</div></div>
    <div class="metric"><div class="metric-val" style="color:var(--accent)">${miningWait}</div><div class="metric-label">Supabase/entegrasyon bekleyen</div></div>
  </div>`;
}
function openAdvancedAnalysisDetail(id) {
  ensureAdvancedAnalysisArray();
  const a = advancedAnalysisRecords.find(x => String(x.id) === String(id));
  if(!a) return;
  const html = `<div class="detail-grid">
    ${moduleField('Kayıt No', a.id)}${moduleField('Süreç / Hat', a.process)}${moduleField('Hata Türü', a.failureMode)}${moduleField('S/O/D', `${a.severity} / ${a.occurrence} / ${a.detection}`)}
    ${moduleField('RPN', a.rpn)}${moduleField('Öncelik', a.priority)}${moduleField('SPC Parametresi', a.spcMetric)}${moduleField('Cpk', a.cpk === '' ? '—' : a.cpk)}
    ${moduleField('Process Mining', a.processMiningStatus)}${moduleField('Sorumlu', a.owner)}${moduleField('Tarih', a.date)}${moduleField('Oluşturan', a.createdBy)}
  </div><div class="dof-detail-section"><h3>Aksiyon / Not</h3><div class="readonly-block">${advancedEsc(a.action || '—')}</div></div>
  <div class="dof-detail-section"><h3>Supabase aşaması</h3><div class="readonly-block">Gerçek SPC veri akışı, değiştirilemez olay kayıtları, event log tablosu ve process mining analizleri backend/Supabase tarafında tamamlanacaktır. Bu ekran şu an portfolyo/demo için kayıt ve önceliklendirme mantığını gösterir.</div></div>`;
  openGenericDetailModal('advanced-detail-modal', `${a.id} — FMEA / SPC Detayı`, a.process || '', html);
}

(function initAdvancedAnalysisModule(){
  setTimeout(() => {
    try { ensureAdvancedAnalysisArray(); renderAdvancedAnalysisPanel(); renderAdvancedSummary(); }
    catch(e) { console.warn('Advanced analysis module could not initialize', e); }
  }, 220);
})();
