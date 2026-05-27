// ── QUALITY SYSTEM EXTENSION MODULES ──
// Cleaned version: old duplicate override blocks were removed.


function val(id) { return String(document.getElementById(id)?.value || '').trim(); }

function setVal(id, value='') { const el = document.getElementById(id); if(el) el.value = value; }

function badgeByDecision(text) {
  const t = String(text || '').toLowerCase();
  if(t.includes('uygunsuz') || t.includes('majör') || t.includes('gecikti')) return 'b-red';
  if(t.includes('şartlı') || t.includes('minör') || t.includes('bekliyor') || t.includes('taslak') || t.includes('devam')) return 'b-orange';
  return 'b-green';
}

function setBadge(id, value) { const el = document.getElementById(id); if(el) el.textContent = value; }

function currentPersonName() { return currentActor().name || currentActor().email || 'Kullanıcı'; }


// ── SHARED MODULE HELPERS ──

function parseQCNumber(value) {
  const match = String(value || '').replace(',', '.').match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : NaN;
}

function qcAutoEvaluation() {
  const resultNum = parseQCNumber(val('qc-result'));
  const lowerRaw = val('qc-lower');
  const upperRaw = val('qc-upper');
  const lower = lowerRaw ? parseQCNumber(lowerRaw) : NaN;
  const upper = upperRaw ? parseQCNumber(upperRaw) : NaN;
  const hasResult = Number.isFinite(resultNum);
  const hasLower = Number.isFinite(lower);
  const hasUpper = Number.isFinite(upper);
  let decision = val('qc-decision') || 'Uygun';
  let note = 'Alt/üst limit ve sayısal sonuç girersen sistem kararı otomatik önerir.';
  if(hasResult && (hasLower || hasUpper)) {
    const below = hasLower && resultNum < lower;
    const above = hasUpper && resultNum > upper;
    decision = (below || above) ? 'Uygunsuz' : 'Uygun';
    const spec = `${hasLower ? lower : '—'} - ${hasUpper ? upper : '—'} ${val('qc-unit') || ''}`.trim();
    note = `Otomatik değerlendirme: sonuç ${resultNum} ${val('qc-unit') || ''} · spesifikasyon ${spec} · karar ${decision}.`;
  } else {
    const r = String(val('qc-result')).toLowerCase();
    if(r.includes('uygunsuz') || r.includes('red') || r.includes('sapma')) decision = 'Uygunsuz';
    else if(r.includes('uygun')) decision = 'Uygun';
  }
  return {decision, note, resultNum: hasResult ? resultNum : null, lower: hasLower ? lower : null, upper: hasUpper ? upper : null};
}

function syncQCAutoDecision() {
  const evalInfo = qcAutoEvaluation();
  const select = document.getElementById('qc-decision');
  if(select && evalInfo.decision) select.value = evalInfo.decision;
  const note = document.getElementById('qc-auto-note');
  if(note) {
    note.textContent = evalInfo.note;
    note.className = `module-hint ${evalInfo.decision === 'Uygunsuz' ? 'module-hint-danger' : 'module-hint-ok'}`;
  }
}

function auditFindingNeedsDof(a) {
  const f = String(a?.finding || '').toLowerCase();
  return f.includes('uygunsuzluk') || f.includes('majör') || f.includes('minör');
}

function normalizeDocumentRecord(d) {
  const history = Array.isArray(d.history) && d.history.length ? d.history : [{
    at: d.updatedAt || d.createdAt || nowISO(),
    rev: d.rev || '00',
    status: d.status || 'Yürürlükte',
    actor: d.approvedBy || d.owner || currentPersonName(),
    reason: d.revisionReason || 'İlk kayıt / mevcut revizyon kaydı'
  }];
  return {...d, history};
}


// ── MODULE GOVERNANCE, TRACEABILITY AND MODALS ──

function canViewModule(moduleName) {
  if(isPlatformAdmin()) return false;
  return hasPermission(`${moduleName}:view`) || hasPermission(`${moduleName}:create`);
}

function moduleLockedRow(colspan, label) {
  const role = roleInfo(currentActor().role).label;
  return `<tr><td colspan="${colspan}" class="empty-row">Bu modül ${role} rolü için kapalıdır. ${label || 'Firma içi yetki gerekir.'}</td></tr>`;
}

function linkedDofByNo(no) {
  if(!no) return null;
  return (dofList || []).find(d => String(d.no) === String(no)) || null;
}

function linkedDofStatusLabel(no) {
  const d = linkedDofByNo(no);
  if(!d) return no ? 'DÖF bulunamadı' : 'Bağlantı yok';
  return `${d.no} · ${dofStatus(d)}`;
}

function syncLinkedSourceStatuses() {
  (auditRecords || []).forEach(a => {
    if(a.dofNo) {
      const d = linkedDofByNo(a.dofNo);
      if(d) a.status = dofStatus(d) === 'Kapandı' ? 'DÖF Kapandı' : 'DÖF Açıldı';
    }
  });
  (qcRecords || []).forEach(q => {
    if(q.dofNo) {
      const d = linkedDofByNo(q.dofNo);
      if(d) q.status = dofStatus(d) === 'Kapandı' ? 'DÖF Kapandı' : 'DÖF Açıldı';
    }
  });
}

function ensureImprovementIds() {
  improvementRecords = (improvementRecords || []).map((r, idx) => r.id ? r : ({...r, id:`IMP-${String(idx + 1).padStart(3,'0')}`}));
}

function ensureAuditIds() {
  auditRecords = (auditRecords || []).map((r, idx) => r.id ? r : ({...r, id:`AUD-${String(idx + 1).padStart(3,'0')}`}));
}

function ensureQcIds() {
  qcRecords = (qcRecords || []).map((r, idx) => r.id ? r : ({...r, id:`QC-${String(idx + 1).padStart(3,'0')}`}));
}

function closeGenericModal(id) {
  const el = document.getElementById(id);
  if(el) el.remove();
}

function openGenericDetailModal(id, title, sub, html, printTitle = '') {
  const existing = document.getElementById(id);
  if(existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay open';
  overlay.id = id;
  overlay.innerHTML = `<div class="modal modal-wide module-detail-modal">
    <div class="modal-head">
      <div><div class="modal-title">${escapeHTML(title)}</div><div class="modal-sub">${escapeHTML(sub || '')}</div></div>
      <div class="modal-head-actions">
        <button class="btn btn-ghost btn-sm" onclick="window.print()" type="button">PDF / Yazdır</button>
        <button class="btn btn-ghost btn-sm" onclick="closeGenericModal('${id}')" type="button">Kapat</button>
      </div>
    </div>
    <div class="module-detail-body">${html}</div>
  </div>`;
  document.body.appendChild(overlay);
}

function moduleField(label, value) {
  return `<div><span>${escapeHTML(label)}</span><strong>${escapeHTML(value || '—')}</strong></div>`;
}


// ── AUDIT MODULE ──

function saveAuditRecord() {
  if(!requirePermission('audit:create', 'İç tetkik kaydı oluşturma yetkiniz yok.')) return;
  if(!val('au-note')) { alert('Bulgu açıklaması zorunludur.'); return; }
  const needsDof = auditFindingNeedsDof({finding: val('au-finding')});
  ensureAuditIds();
  auditRecords.unshift({
    id: 'AUD-' + String(auditRecords.length + 1).padStart(3,'0'),
    date: val('au-date') || todayISO(), type: val('au-type'), department: val('au-dept') || '—',
    auditor: val('au-auditor') || currentPersonName(), clause: val('au-clause') || '—',
    finding: val('au-finding'), note: val('au-note'), status: needsDof ? 'DÖF Bekliyor' : 'İzlemede',
    dof: needsDof ? 'DÖF açılmalı' : 'DÖF gerekmez', createdAt: nowISO(), createdBy: currentActor().email
  });
  ['au-dept','au-auditor','au-clause','au-note'].forEach(id=>setVal(id,''));
  saveState(); renderAuditPanel(); renderKpiPanel(); updateBadges(); showToast('İç tetkik bulgusu kaydedildi.');
}

function renderAuditPanel() {
  const body = document.getElementById('audit-rows'); if(!body) return;
  if(!canViewModule('audit')) { body.innerHTML = moduleLockedRow(8, 'İç tetkik kayıtlarını yalnızca kalite rolleri ve firma yöneticisi görebilir.'); return; }
  syncLinkedSourceStatuses(); ensureAuditIds();
  if(!auditRecords.length) { body.innerHTML = '<tr><td colspan="8" class="empty-row">Kayıt yok</td></tr>'; return; }
  body.innerHTML = auditRecords.map(a => {
    const needs = auditFindingNeedsDof(a);
    const canDof = hasPermission('audit:create_dof') && hasPermission('dof:create');
    return `<tr>
      <td>${escapeHTML(a.date || '—')}</td><td>${escapeHTML(a.type || '—')}</td><td>${escapeHTML(a.department || '—')}</td>
      <td><span class="badge ${badgeByDecision(a.finding)}">${escapeHTML(a.finding || '—')}</span><div class="mini-help">${escapeHTML(a.note || '')}</div></td>
      <td>${escapeHTML(a.clause || '—')}</td><td><span class="badge ${badgeByDecision(a.status)}">${escapeHTML(a.status || 'Açık')}</span></td>
      <td>${a.dofNo ? `<button class="btn btn-ghost btn-sm" onclick="openLinkedDofFromNo('${escapeHTML(a.dofNo)}')">${escapeHTML(linkedDofStatusLabel(a.dofNo))}</button>` : escapeHTML(a.dof || '—')}</td>
      <td><div class="row-actions">
        <button class="btn btn-ghost btn-sm" onclick="openAuditDetail('${escapeHTML(a.id)}')">Detay</button>
        <button class="btn btn-ghost btn-sm" onclick="downloadModulePdf('audit','${escapeHTML(a.id)}')" title="İç tetkik PDF raporu indir">PDF</button>
        <button class="btn btn-accent btn-sm" onclick="createDofFromAudit('${escapeHTML(a.id)}')" ${a.dofNo || !needs || !canDof ? 'disabled title="Bu bulgu için DÖF gerekmez, zaten açıldı veya yetkiniz yok"' : ''}>DÖF Oluştur</button>
      </div></td>
    </tr>`;
  }).join('');
}

function openAuditDetail(id) {
  const a = (auditRecords || []).find(x => String(x.id) === String(id));
  if(!a) return;
  const dof = linkedDofByNo(a.dofNo);
  const html = `
    <div class="detail-grid">
      ${moduleField('Kayıt No', a.id)}
      ${moduleField('Tarih', a.date)}
      ${moduleField('Denetim Türü', a.type)}
      ${moduleField('Bölüm', a.department)}
      ${moduleField('Denetçi', a.auditor)}
      ${moduleField('Standart / Madde', a.clause)}
      ${moduleField('Bulgu Tipi', a.finding)}
      ${moduleField('Durum', a.status)}
      ${moduleField('DÖF Bağlantısı', a.dofNo ? linkedDofStatusLabel(a.dofNo) : 'Yok')}
      ${moduleField('Oluşturan', a.createdBy)}
    </div>
    <div class="dof-detail-section"><h3>Bulgu Açıklaması</h3><div class="readonly-block">${escapeHTML(a.note || '—')}</div></div>
    <div class="dof-detail-section"><h3>Çift yönlü izlenebilirlik</h3><div class="readonly-block">${dof ? `${escapeHTML(dof.no)} kaydı şu anda "${escapeHTML(dofStatus(dof))}" durumunda. DÖF kapandığında bu bulgu "DÖF Kapandı" olarak güncellenir.` : 'Bu bulgu henüz DÖF sürecine bağlanmadı.'}</div></div>
  `;
  openGenericDetailModal('audit-detail-modal', `${a.id} — İç Tetkik Detayı`, `${a.type || ''} · ${a.department || ''}`, html);
}


// ── QUALITY CONTROL MODULE ──

function saveQCRecord() {
  if(!requirePermission('qc:create', 'Kalite kontrol kaydı oluşturma yetkiniz yok.')) return;
  if(!val('qc-product') || !val('qc-param')) { alert('Ürün/Lot ve parametre zorunludur.'); return; }
  const evalInfo = qcAutoEvaluation();
  const decisionEl = document.getElementById('qc-decision');
  const decision = decisionEl ? decisionEl.value : evalInfo.decision;
  const unit = val('qc-unit');
  const lowerRaw = val('qc-lower');
  const upperRaw = val('qc-upper');
  const specText = (lowerRaw || upperRaw) ? `${lowerRaw || '—'} - ${upperRaw || '—'} ${unit}`.trim() : 'Limit girilmedi';
  ensureQcIds();
  qcRecords.unshift({
    id:'QC-' + String(qcRecords.length + 1).padStart(3,'0'),
    date: val('qc-date') || todayISO(), type: val('qc-type'), product: val('qc-product'),
    parameter: val('qc-param'), result: val('qc-result') || '—', unit,
    lowerLimit: lowerRaw, upperLimit: upperRaw, specText,
    sampleSize: val('qc-sample') || '—', equipment: val('qc-equipment') || '—',
    decision, autoDecision: evalInfo.decision, note: val('qc-note'), inspector: currentPersonName(), createdAt: nowISO(), createdBy: currentActor().email
  });
  ['qc-product','qc-param','qc-result','qc-unit','qc-lower','qc-upper','qc-sample','qc-equipment','qc-note'].forEach(id=>setVal(id,''));
  const auto = document.getElementById('qc-auto-note'); if(auto) { auto.textContent = 'Alt/üst limit ve sayısal sonuç girersen sistem kararı otomatik önerir.'; auto.className = 'module-hint'; }
  saveState(); renderQCPanel(); renderKpiPanel(); updateBadges(); showToast(`Kalite kontrol kaydı oluşturuldu. Karar: ${decision}.`);
}

function renderQCPanel() {
  const body = document.getElementById('qc-rows'); if(!body) return;
  if(!canViewModule('qc')) { body.innerHTML = moduleLockedRow(10, 'KK kayıtları yalnızca kalite rolleri ve firma yöneticisi tarafından görülebilir.'); return; }
  syncLinkedSourceStatuses(); ensureQcIds();
  if(!qcRecords.length) { body.innerHTML = '<tr><td colspan="10" class="empty-row">Kayıt yok</td></tr>'; return; }
  body.innerHTML = qcRecords.map(q => {
    const needsDof = ['Uygunsuz','Tekrar Kontrol'].includes(q.decision || '');
    const canDof = hasPermission('qc:create_dof') && hasPermission('dof:create');
    return `<tr>
      <td>${escapeHTML(q.date || '—')}</td><td>${escapeHTML(q.type || '—')}</td><td>${escapeHTML(q.product || '—')}</td><td>${escapeHTML(q.parameter || '—')}</td>
      <td><strong>${escapeHTML(q.result || '—')}</strong> ${escapeHTML(q.unit || '')}<div class="mini-help">${escapeHTML(q.note || '')}</div></td>
      <td>${escapeHTML(q.specText || '—')}</td><td>${escapeHTML(q.sampleSize || '—')}<div class="mini-help">${escapeHTML(q.equipment || '')}</div></td>
      <td><span class="badge ${badgeByDecision(q.decision)}">${escapeHTML(q.decision || '—')}</span></td><td>${escapeHTML(q.inspector || '—')}</td>
      <td><div class="row-actions">
        <button class="btn btn-ghost btn-sm" onclick="openQCDetail('${escapeHTML(q.id)}')">Detay</button>
        <button class="btn btn-ghost btn-sm" onclick="downloadModulePdf('qc','${escapeHTML(q.id)}')" title="Kalite kontrol PDF raporu indir">PDF</button>
        ${q.dofNo ? `<button class="btn btn-ghost btn-sm" onclick="openLinkedDofFromNo('${escapeHTML(q.dofNo)}')">${escapeHTML(linkedDofStatusLabel(q.dofNo))}</button>` : `<button class="btn btn-ghost btn-sm" onclick="createDofFromQC('${escapeHTML(q.id)}')" ${needsDof && canDof ? '' : 'disabled title="DÖF yalnızca uygunsuz/tekrar kontrol kayıtları ve yetkili roller için açılır"'}>DÖF Aç</button>`}
      </div></td>
    </tr>`;
  }).join('');
}

function openQCDetail(id) {
  const q = (qcRecords || []).find(x => String(x.id) === String(id));
  if(!q) return;
  const dof = linkedDofByNo(q.dofNo);
  const html = `
    <div class="detail-grid">
      ${moduleField('Kayıt No', q.id)}
      ${moduleField('Tarih', q.date)}
      ${moduleField('Kontrol Tipi', q.type)}
      ${moduleField('Ürün / Lot', q.product)}
      ${moduleField('Parametre', q.parameter)}
      ${moduleField('Sonuç', `${q.result || '—'} ${q.unit || ''}`.trim())}
      ${moduleField('Spesifikasyon', q.specText)}
      ${moduleField('Numune', q.sampleSize)}
      ${moduleField('Ölçüm Cihazı', q.equipment)}
      ${moduleField('Karar', q.decision)}
      ${moduleField('Kontrol Eden', q.inspector)}
      ${moduleField('DÖF Bağlantısı', q.dofNo ? linkedDofStatusLabel(q.dofNo) : 'Yok')}
    </div>
    <div class="dof-detail-section"><h3>Kontrol Notu</h3><div class="readonly-block">${escapeHTML(q.note || '—')}</div></div>
    <div class="dof-detail-section"><h3>Çift yönlü izlenebilirlik</h3><div class="readonly-block">${dof ? `${escapeHTML(dof.no)} kaydı şu anda "${escapeHTML(dofStatus(dof))}" durumunda. DÖF kapandığında bu KK kaydı kapalı bağlantı olarak görünür.` : 'Bu KK kaydı henüz DÖF sürecine bağlanmadı.'}</div></div>
  `;
  openGenericDetailModal('qc-detail-modal', `${q.id} — Kalite Kontrol Detayı`, `${q.type || ''} · ${q.product || ''}`, html);
}


// ── DOCUMENT CONTROL MODULE ──

function saveDocumentRecord() {
  if(!hasPermission('doc:create') && !hasPermission('doc:update')) {
    alert('Doküman oluşturma/güncelleme yetkiniz yok.');
    return;
  }
  if(!val('doc-code') || !val('doc-title')) { alert('Doküman no ve başlık zorunludur.'); return; }
  const code = val('doc-code');
  const idx = documentRecords.findIndex(d => String(d.code).toLowerCase() === code.toLowerCase());
  if(idx >= 0 && !hasPermission('doc:update')) { alert('Bu dokümanı güncelleme yetkiniz yok.'); return; }
  const previous = idx >= 0 ? normalizeDocumentRecord(documentRecords[idx]) : null;
  const actor = currentPersonName();
  const event = {
    at: nowISO(), rev: val('doc-rev') || previous?.rev || '00', status: val('doc-status'),
    actor, reason: val('doc-rev-reason') || 'Revizyon / onay kaydı güncellendi',
    preparedBy: val('doc-prepared') || previous?.preparedBy || '—',
    checkedBy: val('doc-checked') || previous?.checkedBy || '—',
    approvedBy: val('doc-approved') || previous?.approvedBy || '—'
  };
  const record = {
    code, title: val('doc-title'), type: val('doc-type'), rev: event.rev, owner: val('doc-owner') || currentPersonName(),
    status: val('doc-status'), review: val('doc-review') || '', preparedBy: event.preparedBy, checkedBy: event.checkedBy,
    approvedBy: event.approvedBy, issuedAt: val('doc-issued') || previous?.issuedAt || '', revisedAt: val('doc-rev-date') || todayISO(),
    revisionReason: event.reason, fileRef: val('doc-file-ref') || previous?.fileRef || '',
    history: previous ? [event, ...(previous.history || [])] : [event], updatedAt: nowISO(), updatedBy: currentActor().email
  };
  if(idx >= 0) documentRecords[idx] = record; else documentRecords.unshift(record);
  ['doc-code','doc-title','doc-rev','doc-owner','doc-review','doc-prepared','doc-checked','doc-approved','doc-issued','doc-rev-date','doc-rev-reason','doc-file-ref'].forEach(id=>setVal(id,''));
  saveState(); renderDocumentPanel(); renderKpiPanel(); updateBadges(); showToast('Doküman kaydı ve revizyon/onay geçmişi güncellendi.');
}

function renderDocumentPanel() {
  const body = document.getElementById('doc-rows'); if(!body) return;
  if(!canViewModule('doc')) { body.innerHTML = moduleLockedRow(8, 'Doküman kayıtları yalnızca kalite rolleri ve firma yöneticisi tarafından görülebilir.'); return; }
  if(!documentRecords.length) { body.innerHTML = '<tr><td colspan="8" class="empty-row">Kayıt yok</td></tr>'; return; }
  documentRecords = documentRecords.map(normalizeDocumentRecord);
  body.innerHTML = documentRecords.map(d => `<tr>
    <td><strong>${escapeHTML(d.code || '—')}</strong><div class="mini-help">${escapeHTML(d.fileRef || '')}</div></td><td>${escapeHTML(d.title || '—')}</td><td>${escapeHTML(d.type || '—')}</td><td>${escapeHTML(d.rev || '—')}</td>
    <td><strong>Haz.:</strong> ${escapeHTML(d.preparedBy || '—')}<br><strong>Kont.:</strong> ${escapeHTML(d.checkedBy || '—')}<br><strong>Onay:</strong> ${escapeHTML(d.approvedBy || '—')}</td>
    <td><span class="badge ${badgeByDecision(d.status)}">${escapeHTML(d.status || '—')}</span></td><td>${escapeHTML(d.review || '—')}<div class="mini-help">Son rev.: ${escapeHTML(d.revisedAt || '—')}</div></td>
    <td><div class="row-actions"><button class="btn btn-ghost btn-sm" onclick="openDocumentDetail('${escapeHTML(d.code)}')">Detay</button><button class="btn btn-ghost btn-sm" onclick="downloadModulePdf('doc','${escapeHTML(d.code)}')" title="Doküman PDF raporu indir">PDF</button><button class="btn btn-ghost btn-sm" onclick="showDocumentHistory('${escapeHTML(d.code)}')" ${hasPermission('doc:history')?'':'disabled'}>Geçmiş</button></div><div class="mini-help">${(d.history || []).length} kayıt</div></td>
  </tr>`).join('');
}

function openDocumentDetail(code) {
  const d = documentRecords.map(normalizeDocumentRecord).find(x => String(x.code) === String(code));
  if(!d) return;
  const latest = (d.history || [])[0] || {};
  const html = `
    <div class="detail-grid">
      ${moduleField('Doküman No', d.code)}
      ${moduleField('Başlık', d.title)}
      ${moduleField('Tür', d.type)}
      ${moduleField('Revizyon', d.rev)}
      ${moduleField('Durum', d.status)}
      ${moduleField('Sorumlu', d.owner)}
      ${moduleField('Hazırlayan', d.preparedBy)}
      ${moduleField('Kontrol Eden', d.checkedBy)}
      ${moduleField('Onaylayan', d.approvedBy)}
      ${moduleField('Yayın Tarihi', d.issuedAt)}
      ${moduleField('Son Revizyon', d.revisedAt)}
      ${moduleField('Gözden Geçirme', d.review)}
      ${moduleField('Dosya / Ek', d.fileRef)}
    </div>
    <div class="dof-detail-section"><h3>Son Revizyon Nedeni</h3><div class="readonly-block">${escapeHTML(latest.reason || d.revisionReason || '—')}</div></div>
    <div class="dof-detail-section"><h3>Onay / Revizyon Geçmişi</h3><div class="tw"><table><thead><tr><th>Tarih</th><th>Rev.</th><th>Durum</th><th>İşlem Yapan</th><th>Neden</th></tr></thead><tbody>${(d.history||[]).map(h=>`<tr><td>${escapeHTML(formatDateTime(h.at))}</td><td>${escapeHTML(h.rev||'—')}</td><td>${escapeHTML(h.status||'—')}</td><td>${escapeHTML(h.actor||'—')}</td><td>${escapeHTML(h.reason||'—')}</td></tr>`).join('')}</tbody></table></div></div>
  `;
  openGenericDetailModal('doc-detail-modal', `${d.code} — Doküman Detayı`, d.title || '', html);
}

function showDocumentHistory(code) {
  const d = documentRecords.map(normalizeDocumentRecord).find(x => String(x.code) === String(code));
  if(!d) return;
  const existing = document.getElementById('doc-history-modal');
  if(existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay open';
  overlay.id = 'doc-history-modal';
  overlay.innerHTML = `<div class="modal modal-wide">
    <div class="modal-head"><div><div class="modal-title">${escapeHTML(d.code)} — Revizyon / Onay Geçmişi</div><div class="modal-sub">${escapeHTML(d.title || '')}</div></div><button class="btn btn-ghost btn-sm" onclick="document.getElementById('doc-history-modal').remove()">Kapat</button></div>
    <div class="tw"><table><thead><tr><th>Tarih</th><th>Rev.</th><th>Durum</th><th>İşlem Yapan</th><th>Hazırlayan</th><th>Kontrol</th><th>Onay</th><th>Neden</th></tr></thead><tbody>${(d.history || []).map(h => `<tr><td>${formatDateTime(h.at || nowISO())}</td><td>${escapeHTML(h.rev || '—')}</td><td>${escapeHTML(h.status || '—')}</td><td>${escapeHTML(h.actor || '—')}</td><td>${escapeHTML(h.preparedBy || '—')}</td><td>${escapeHTML(h.checkedBy || '—')}</td><td>${escapeHTML(h.approvedBy || '—')}</td><td>${escapeHTML(h.reason || '—')}</td></tr>`).join('')}</tbody></table></div>
  </div>`;
  document.body.appendChild(overlay);
}

// KPI override: include new module links and stronger action list


// ── TRAINING / IMPROVEMENT MODULE ──

function saveImprovementRecord() {
  if(!requirePermission('improvement:create', 'Eğitim/iyileştirme kaydı oluşturma yetkiniz yok.')) return;
  if(!val('imp-title')) { alert('Başlık zorunludur.'); return; }
  ensureImprovementIds();
  improvementRecords.unshift({
    id:'IMP-' + String(improvementRecords.length + 1).padStart(3,'0'),
    type: val('imp-type'), title: val('imp-title'), owner: val('imp-owner') || currentPersonName(), due: val('imp-due') || '',
    status: val('imp-status'), impact: val('imp-impact') || '—', note: val('imp-note'), createdAt: nowISO(), createdBy: currentActor().email
  });
  ['imp-title','imp-owner','imp-due','imp-impact','imp-note'].forEach(id=>setVal(id,''));
  saveState(); renderImprovementPanel(); renderKpiPanel(); updateBadges(); showToast('Eğitim / iyileştirme kaydı oluşturuldu.');
}

function renderImprovementPanel() {
  const body = document.getElementById('imp-rows'); if(!body) return;
  if(!canViewModule('improvement')) { body.innerHTML = moduleLockedRow(7, 'Eğitim ve iyileştirme kayıtları kalite rolleri ve firma yöneticisi tarafından yönetilir.'); return; }
  ensureImprovementIds();
  if(!improvementRecords.length) { body.innerHTML = '<tr><td colspan="7" class="empty-row">Kayıt yok</td></tr>'; return; }
  body.innerHTML = improvementRecords.map(i => `<tr>
    <td>${escapeHTML(i.type || '—')}</td><td><strong>${escapeHTML(i.title || '—')}</strong><div class="mini-help">${escapeHTML(i.note || '')}</div></td><td>${escapeHTML(i.owner || '—')}</td>
    <td>${escapeHTML(i.due || '—')}</td><td><span class="badge ${badgeByDecision(i.status)}">${escapeHTML(i.status || '—')}</span></td><td>${escapeHTML(i.impact || '—')}</td>
    <td><div class="row-actions"><button class="btn btn-ghost btn-sm" onclick="openImprovementDetail('${escapeHTML(i.id)}')">Detay</button><button class="btn btn-ghost btn-sm" onclick="downloadModulePdf('imp','${escapeHTML(i.id)}')" title="Eğitim/iyileştirme PDF raporu indir">PDF</button></div></td>
  </tr>`).join('');
}

function openImprovementDetail(id) {
  ensureImprovementIds();
  const i = (improvementRecords || []).find(x => String(x.id) === String(id));
  if(!i) return;
  const html = `
    <div class="detail-grid">
      ${moduleField('Kayıt No', i.id)}
      ${moduleField('Tip', i.type)}
      ${moduleField('Başlık', i.title)}
      ${moduleField('Sorumlu', i.owner)}
      ${moduleField('Termin', i.due)}
      ${moduleField('Durum', i.status)}
      ${moduleField('Etki', i.impact)}
      ${moduleField('Oluşturan', i.createdBy)}
    </div>
    <div class="dof-detail-section"><h3>Açıklama</h3><div class="readonly-block">${escapeHTML(i.note || '—')}</div></div>
  `;
  openGenericDetailModal('imp-detail-modal', `${i.id} — Eğitim / İyileştirme Detayı`, i.title || '', html);
}


// ── KPI AND BADGE EXTENSIONS ──

function renderKpiPanel() {
  const m = document.getElementById('kpi-metrics'); if(!m) return;
  const openDof = dofList.filter(d => !['Kapandı','İptal Edildi'].includes(dofStatus ? dofStatus(d) : d.durum)).length;
  const complaints = sikList.length;
  const qcBad = qcRecords.filter(q => ['Uygunsuz','Tekrar Kontrol'].includes(q.decision)).length;
  const auditOpen = auditRecords.filter(a => !['Kapandı','DÖF Açıldı'].includes(a.status)).length;
  const docsReview = documentRecords.filter(d => d.status === 'Revizyon Bekliyor').length;
  const impOpen = improvementRecords.filter(i => i.status !== 'Tamamlandı').length;
  m.innerHTML = `<div class="metric"><div class="metric-val">${openDof}</div><div class="metric-label">Açık DÖF</div></div><div class="metric"><div class="metric-val" style="color:var(--orange)">${complaints}</div><div class="metric-label">Şikayet</div></div><div class="metric"><div class="metric-val" style="color:var(--red)">${qcBad}</div><div class="metric-label">KK Uygunsuz</div></div><div class="metric"><div class="metric-val">${auditOpen}</div><div class="metric-label">Açık Tetkik</div></div><div class="metric"><div class="metric-val">${docsReview}</div><div class="metric-label">Revizyon Bekleyen</div></div><div class="metric"><div class="metric-val" style="color:var(--teal)">${impOpen}</div><div class="metric-label">Açık CIP/Eğitim</div></div>`;
  const src = {}; dofList.forEach(d => src[d.kaynak || 'Diğer'] = (src[d.kaynak || 'Diğer'] || 0) + 1);
  const entries = Object.entries(src).sort((a,b)=>b[1]-a[1]);
  const pareto = document.getElementById('kpi-pareto');
  if(pareto) pareto.innerHTML = entries.length ? '<div class="bar-wrap">' + entries.map(([k,v]) => `<div class="bar-row"><div class="bar-label">${escapeHTML(k)}</div><div class="bar-bg"><div class="bar-fill" style="width:${Math.max(8, Math.round(v/Math.max(...entries.map(x=>x[1]))*100))}%"></div></div><div class="bar-val">${v}</div></div>`).join('') + '</div>' : '<div class="empty-row">DÖF verisi yok</div>';
  const actions = document.getElementById('kpi-actions');
  if(actions) {
    const list = [];
    if(qcBad) list.push(`${qcBad} KK kaydı spesifikasyon dışı veya tekrar kontrol istiyor.`);
    const auditNeeds = auditRecords.filter(a => auditFindingNeedsDof(a) && !a.dofNo).length;
    if(auditNeeds) list.push(`${auditNeeds} tetkik bulgusu DÖF/CAPA sürecine aktarılmalı.`);
    if(docsReview) list.push(`${docsReview} doküman revizyon/onay bekliyor.`);
    if(impOpen) list.push(`${impOpen} eğitim/iyileştirme aksiyonu açık.`);
    actions.innerHTML = list.length ? list.map(x=>`<div class="dof-item"><div class="dof-no">Aksiyon</div><div class="dof-info"><div>${escapeHTML(x)}</div><span>Kalite yönetim takibi önerilir</span></div></div>`).join('') : '<div class="empty-row">Kritik aksiyon görünmüyor ✓</div>';
  }
  const sum = document.getElementById('kpi-summary');
  if(sum) sum.innerHTML = `Bu ay sistemde ${dofList.length} DÖF, ${sikList.length} şikayet, ${qcRecords.length} kalite kontrol kaydı, ${auditRecords.length} tetkik bulgusu ve ${improvementRecords.length} eğitim/iyileştirme kaydı izleniyor. Yeni sürümde KK sonuçları spesifikasyon limitlerine göre otomatik değerlendiriliyor, tetkik bulguları DÖF'e aktarılabiliyor ve doküman revizyon/onay geçmişi tutuluyor.`;
}



// ── MODULE GOVERNANCE OVERRIDES: role-based access, detail modals, linked DÖF traceability ──

// Badge override: core + new modules
const __oldUpdateBadges = updateBadges;
updateBadges = function() {
  if(typeof __oldUpdateBadges === 'function') __oldUpdateBadges();
  setBadge('nb-audit', auditRecords.filter(a => a.status !== 'Kapandı').length);
  setBadge('nb-qc', qcRecords.filter(q => ['Uygunsuz','Tekrar Kontrol'].includes(q.decision)).length);
  setBadge('nb-docs', documentRecords.filter(d => d.status === 'Revizyon Bekliyor').length);
  setBadge('nb-imp', improvementRecords.filter(i => i.status !== 'Tamamlandı').length);
};


// ── LINKED DÖF / CAPA CREATION ──

function openLinkedDofFromNo(no) {
  const idx = (dofList || []).findIndex(d => String(d.no) === String(no));
  if(idx < 0) { alert('Bağlı DÖF kaydı bulunamadı.'); return; }
  openDofDetail(idx);
}

// Override linked DÖF creation with source metadata

function createDofFromAudit(auditId) {
  if(!requirePermission('audit:create_dof', 'Tetkik bulgusundan DÖF açma yetkiniz yok.')) return;
  if(!requirePermission('dof:create', 'DÖF açma yetkiniz yok.')) return;
  const a = auditRecords.find(x => x.id === auditId);
  if(!a) { alert('Tetkik kaydı bulunamadı.'); return; }
  if(a.dofNo) { alert(`${a.id} zaten ${a.dofNo} ile DÖF sürecine bağlanmış.`); return; }
  if(!auditFindingNeedsDof(a)) { alert('Bu bulgu tipi için DÖF zorunlu değil.'); return; }
  const no = `DÖF-${String(dofCounter++).padStart(3,'0')}`;
  const actor = currentActor();
  const record = normalizeDofRecord({
    id: `${no}-${Date.now()}`, no, tur: 'Düzeltici', kaynak: 'İç Tetkik', upkaynak: a.type || 'Denetim Bulgusu',
    bolum: a.department || 'Kalite', urun: a.clause || 'Denetim maddesi', tarih: a.date || todayISO(), termin: a.date || todayISO(),
    sorumlu: a.auditor || 'Kalite Uzmanı', onay: 'Kalite Müdürü',
    aciklama: `${a.type || 'İç tetkik'} kapsamında ${a.finding || 'uygunsuzluk'} tespit edildi. Madde: ${a.clause || '—'}. Bulgu: ${a.note || '—'}`,
    duzeltme: 'Denetim bulgusu için geçici kontrol ve düzeltici faaliyet planlaması başlatıldı.',
    nedenler: ['Denetim bulgusu DÖF sürecine aktarıldı', 'Kök neden analizi kalite ekibi tarafından tamamlanacak'],
    kokneden: 'İç tetkik bulgusu için kök neden bekleniyor.', aksiyon: 'Aksiyon planı ve etkinlik kontrolü tanımlanacak.', dogrulama: 'Beklemede',
    status: 'Açık', durum: 'Açık', sourceRecordType:'audit', sourceRecordId:a.id,
    tarihOlustur: todayISO(), createdAt: nowISO(), createdBy: actor.email, createdByName: actor.name,
    auditTrail: [{at: nowISO(), actor: actor.name, actorEmail: actor.email, action: 'Tetkik bulgusundan DÖF oluşturuldu', note: `${a.id} kaydından aktarıldı.`}]
  }, dofList.length);
  dofList.push(record);
  a.dofNo = no; a.dof = no; a.status = 'DÖF Açıldı'; a.linkedAt = nowISO();
  saveState(); renderAuditPanel(); renderKayitlar(); renderKpiPanel(); updateBadges(); showToast(`${a.id} bulgusundan ${no} oluşturuldu.`);
}

function createDofFromQC(qcId) {
  if(!requirePermission('qc:create_dof', 'KK uygunsuzluğundan DÖF açma yetkiniz yok.')) return;
  if(!requirePermission('dof:create', 'DÖF açma yetkiniz yok.')) return;
  const q = qcRecords.find(x => x.id === qcId);
  if(!q) { alert('KK kaydı bulunamadı.'); return; }
  if(q.dofNo) { alert(`${q.id} zaten ${q.dofNo} ile DÖF sürecine bağlanmış.`); return; }
  if(!['Uygunsuz','Tekrar Kontrol'].includes(q.decision || '')) { alert('DÖF yalnızca uygunsuz veya tekrar kontrol gereken KK kayıtları için açılır.'); return; }
  const no = `DÖF-${String(dofCounter++).padStart(3,'0')}`;
  const actor = currentActor();
  const specText = q.specText || `${q.lowerLimit ?? '—'} - ${q.upperLimit ?? '—'} ${q.unit || ''}`.trim();
  const record = normalizeDofRecord({
    id: `${no}-${Date.now()}`, no, tur: 'Düzeltici', kaynak: 'Kalite Kontrol', upkaynak: q.type || 'KK Kaydı',
    bolum: 'Kalite', urun: q.product || '—', tarih: q.date || todayISO(), termin: q.date || todayISO(),
    sorumlu: q.inspector || 'Kalite Uzmanı', onay: 'Kalite Müdürü',
    aciklama: `${q.type || 'KK'} sonucunda ${q.parameter || 'parametre'} için uygunsuz/şüpheli sonuç tespit edildi. Sonuç: ${q.result || '—'} ${q.unit || ''}. Spesifikasyon: ${specText}.`,
    duzeltme: 'Etkilenen lot için geçici bekletme/karantina ve tekrar kontrol başlatıldı.',
    nedenler: ['Ölçüm sonucu spesifikasyon dışında veya tekrar kontrol gerektiriyor', 'Proses ayarı, hammadde değişkenliği veya ekipman doğrulaması incelenmeli'],
    kokneden: 'KK uygunsuzluğu için kök neden analizi bekleniyor.', aksiyon: 'Lot değerlendirme, ekipman doğrulama ve proses parametre kontrolü yapılacak.', dogrulama: 'Beklemede',
    status: 'Açık', durum: 'Açık', sourceRecordType:'qc', sourceRecordId:q.id,
    tarihOlustur: todayISO(), createdAt: nowISO(), createdBy: actor.email, createdByName: actor.name,
    auditTrail: [{at: nowISO(), actor: actor.name, actorEmail: actor.email, action: 'KK uygunsuzluğundan DÖF oluşturuldu', note: `${q.id} kaydından aktarıldı.`}]
  }, dofList.length);
  dofList.push(record);
  q.dofNo = no; q.dof = no; q.status = 'DÖF Açıldı'; q.linkedAt = nowISO();
  saveState(); renderQCPanel(); renderKayitlar(); renderKpiPanel(); updateBadges(); showToast(`${q.id} kaydından ${no} oluşturuldu.`);
}
