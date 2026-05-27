
// QMS Pro — Quality module governance layer
// Adds lifecycle, evidence/reference fields and editable status controls to newer modules.

(function(){
  function esc(v){
    try { return typeof escapeHTML === 'function' ? escapeHTML(v) : String(v ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
    catch(e){ return String(v ?? ''); }
  }
  function now(){
    try { return typeof nowISO === 'function' ? nowISO() : new Date().toISOString(); }
    catch(e){ return new Date().toISOString(); }
  }
  function actor(){
    try { const a = currentActor(); return a?.name || a?.email || 'Kullanıcı'; }
    catch(e){ return 'Kullanıcı'; }
  }
  function field(label, value){
    try { return typeof moduleField === 'function' ? moduleField(label, value) : `<div><span>${esc(label)}</span><strong>${esc(value || '—')}</strong></div>`; }
    catch(e){ return `<div><span>${esc(label)}</span><strong>${esc(value || '—')}</strong></div>`; }
  }
  function safeSave(){
    try { saveState(); refreshAppUI(); } catch(e) {}
  }
  function arrByType(type){
    if(type === 'audit') return auditRecords;
    if(type === 'qc') return qcRecords;
    if(type === 'doc') return documentRecords;
    if(type === 'imp') return improvementRecords;
    return [];
  }
  function findRecord(type, id){
    const arr = arrByType(type) || [];
    if(type === 'doc') return arr.find(x => String(x.code) === String(id));
    return arr.find(x => String(x.id) === String(id));
  }
  function ensureGov(record, type){
    if(!record) return record;
    if(!Array.isArray(record.history)) record.history = [];
    if(!Array.isArray(record.evidence)) record.evidence = [];
    if(!record.owner && record.auditor) record.owner = record.auditor;
    if(!record.owner && record.inspector) record.owner = record.inspector;
    if(!record.owner && record.approvedBy) record.owner = record.approvedBy;
    if(!record.dueDate) record.dueDate = record.due || record.review || record.date || '';
    if(!record.status) record.status = type === 'doc' ? 'Taslak' : 'Açık';
    return record;
  }
  function historyTable(record){
    const rows = (record.history || []).slice(0, 12);
    if(!rows.length) return '<div class="empty-row">Henüz işlem geçmişi yok.</div>';
    return `<div class="tw"><table><thead><tr><th>Tarih</th><th>İşlem</th><th>Kişi</th><th>Not</th></tr></thead><tbody>${rows.map(h=>`<tr><td>${esc(typeof formatDateTime === 'function' ? formatDateTime(h.at) : h.at)}</td><td>${esc(h.action || 'Güncelleme')}</td><td>${esc(h.actor || '—')}</td><td>${esc(h.note || '—')}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function evidenceList(record){
    const ev = record.evidence || [];
    if(!ev.length && !record.fileRef && !record.attachmentRef) return '<div class="empty-row">Kanıt / ek referansı yok.</div>';
    const all = [...ev];
    if(record.fileRef) all.push({name: record.fileRef, at: record.revisedAt || record.createdAt || now(), actor: record.owner || '—'});
    if(record.attachmentRef) all.push({name: record.attachmentRef, at: record.updatedAt || record.createdAt || now(), actor: record.owner || '—'});
    return `<div class="evidence-list">${all.map(e => `<div class="evidence-row"><strong>${esc(e.name || 'Ek')}</strong><span>${esc(e.actor || '—')} · ${esc(typeof formatDateTime === 'function' ? formatDateTime(e.at) : e.at)}</span></div>`).join('')}</div>`;
  }
  function governanceEditor(type, id, statuses){
    return `<div class="governance-editor">
      <div class="grid3">
        <div class="fg"><label>Durum</label><select id="gov-status-${type}-${esc(id)}">${statuses.map(s=>`<option>${esc(s)}</option>`).join('')}</select></div>
        <div class="fg"><label>Sorumlu</label><input id="gov-owner-${type}-${esc(id)}" placeholder="Sorumlu kişi"></div>
        <div class="fg"><label>Termin / Gözden Geçirme</label><input type="date" id="gov-due-${type}-${esc(id)}"></div>
      </div>
      <div class="fg" style="margin-top:8px"><label>Kanıt / Ek Referansı</label><input id="gov-evidence-${type}-${esc(id)}" placeholder="Fotoğraf, rapor, form, klasör yolu veya dosya adı"></div>
      <div class="fg" style="margin-top:8px"><label>İşlem Notu</label><textarea id="gov-note-${type}-${esc(id)}" placeholder="Güncelleme notu..."></textarea></div>
      <div class="actions">
        <button class="btn btn-accent btn-sm" onclick="updateModuleGovernance('${esc(type)}','${esc(id)}')">Durumu Güncelle</button>
        <button class="btn btn-ghost btn-sm" onclick="window.print()">PDF / Yazdır</button>
      </div>
    </div>`;
  }

  window.updateModuleGovernance = function(type, id){
    const record = ensureGov(findRecord(type, id), type);
    if(!record) return alert('Kayıt bulunamadı.');
    const status = document.getElementById(`gov-status-${type}-${id}`)?.value || record.status;
    const owner = document.getElementById(`gov-owner-${type}-${id}`)?.value || record.owner || '';
    const due = document.getElementById(`gov-due-${type}-${id}`)?.value || record.dueDate || '';
    const evidence = document.getElementById(`gov-evidence-${type}-${id}`)?.value || '';
    const note = document.getElementById(`gov-note-${type}-${id}`)?.value || '';

    record.status = status;
    record.owner = owner || record.owner;
    record.dueDate = due || record.dueDate;
    record.updatedAt = now();
    if(evidence) record.evidence.unshift({name:evidence, at:now(), actor:actor()});
    record.history.unshift({at:now(), action:'Durum / sorumlu güncellendi', actor:actor(), note: note || `${status} durumuna alındı.`});

    safeSave();
    alert('Kayıt güncellendi.');
    if(type === 'audit') openAuditDetail(id);
    if(type === 'qc') openQCDetail(id);
    if(type === 'doc') openDocumentDetail(id);
    if(type === 'imp') openImprovementDetail(id);
  };

  window.openAuditDetail = function(id){
    const a = ensureGov((auditRecords || []).find(x => String(x.id) === String(id)), 'audit');
    if(!a) return;
    const dof = (typeof linkedDofByNo === 'function') ? linkedDofByNo(a.dofNo) : null;
    const html = `
      <div class="detail-grid">
        ${field('Kayıt No', a.id)}${field('Tarih', a.date)}${field('Denetim Türü', a.type)}${field('Bölüm', a.department)}
        ${field('Denetçi', a.auditor)}${field('Sorumlu', a.owner)}${field('Termin', a.dueDate)}${field('Standart / Madde', a.clause)}
        ${field('Bulgu Tipi', a.finding)}${field('Durum', a.status)}${field('DÖF Bağlantısı', a.dofNo ? (typeof linkedDofStatusLabel === 'function' ? linkedDofStatusLabel(a.dofNo) : a.dofNo) : 'Yok')}
      </div>
      <div class="dof-detail-section"><h3>Bulgu Açıklaması</h3><div class="readonly-block">${esc(a.note || '—')}</div></div>
      <div class="dof-detail-section"><h3>Durum / Kanıt Güncelle</h3>${governanceEditor('audit', a.id, ['Açık','DÖF Bekliyor','DÖF Açıldı','DÖF Kapandı','Kapandı'])}</div>
      <div class="dof-detail-section"><h3>Kanıt / Ekler</h3>${evidenceList(a)}</div>
      <div class="dof-detail-section"><h3>İşlem Geçmişi</h3>${historyTable(a)}</div>
      <div class="dof-detail-section"><h3>Çift yönlü izlenebilirlik</h3><div class="readonly-block">${dof ? `${esc(dof.no)} kaydı şu anda "${esc(typeof dofStatus === 'function' ? dofStatus(dof) : dof.status)}" durumunda.` : 'Bu bulgu henüz DÖF sürecine bağlanmadı.'}</div></div>`;
    openGenericDetailModal('audit-detail-modal', `${a.id} — İç Tetkik Detayı`, `${a.type || ''} · ${a.department || ''}`, html);
    setTimeout(()=>{ const s=document.getElementById(`gov-status-audit-${a.id}`); if(s) s.value=a.status||'Açık'; const o=document.getElementById(`gov-owner-audit-${a.id}`); if(o) o.value=a.owner||''; const d=document.getElementById(`gov-due-audit-${a.id}`); if(d) d.value=a.dueDate||''; }, 40);
  };

  window.openQCDetail = function(id){
    const q = ensureGov((qcRecords || []).find(x => String(x.id) === String(id)), 'qc');
    if(!q) return;
    const dof = (typeof linkedDofByNo === 'function') ? linkedDofByNo(q.dofNo) : null;
    const html = `
      <div class="detail-grid">
        ${field('Kayıt No', q.id)}${field('Tarih', q.date)}${field('Kontrol Tipi', q.type)}${field('Ürün / Lot', q.product)}
        ${field('Parametre', q.parameter)}${field('Sonuç', `${q.result || '—'} ${q.unit || ''}`.trim())}${field('Spesifikasyon', q.specText)}
        ${field('Numune', q.sampleSize)}${field('Ölçüm Cihazı', q.equipment)}${field('Karar', q.decision)}
        ${field('Sorumlu', q.owner || q.inspector)}${field('Termin', q.dueDate)}${field('DÖF Bağlantısı', q.dofNo ? (typeof linkedDofStatusLabel === 'function' ? linkedDofStatusLabel(q.dofNo) : q.dofNo) : 'Yok')}
      </div>
      <div class="dof-detail-section"><h3>Kontrol Notu</h3><div class="readonly-block">${esc(q.note || '—')}</div></div>
      <div class="dof-detail-section"><h3>Durum / Kanıt Güncelle</h3>${governanceEditor('qc', q.id, ['Açık','Tekrar Kontrol','Karantina','DÖF Açıldı','DÖF Kapandı','Kapandı'])}</div>
      <div class="dof-detail-section"><h3>Kanıt / Ekler</h3>${evidenceList(q)}</div>
      <div class="dof-detail-section"><h3>İşlem Geçmişi</h3>${historyTable(q)}</div>
      <div class="dof-detail-section"><h3>Çift yönlü izlenebilirlik</h3><div class="readonly-block">${dof ? `${esc(dof.no)} kaydı şu anda "${esc(typeof dofStatus === 'function' ? dofStatus(dof) : dof.status)}" durumunda.` : 'Bu KK kaydı henüz DÖF sürecine bağlanmadı.'}</div></div>`;
    openGenericDetailModal('qc-detail-modal', `${q.id} — Kalite Kontrol Detayı`, `${q.type || ''} · ${q.product || ''}`, html);
    setTimeout(()=>{ const s=document.getElementById(`gov-status-qc-${q.id}`); if(s) s.value=q.status||q.decision||'Açık'; const o=document.getElementById(`gov-owner-qc-${q.id}`); if(o) o.value=q.owner||q.inspector||''; const d=document.getElementById(`gov-due-qc-${q.id}`); if(d) d.value=q.dueDate||''; }, 40);
  };

  window.openDocumentDetail = function(code){
    const d = ensureGov((documentRecords || []).find(x => String(x.code) === String(code)), 'doc');
    if(!d) return;
    const latest = (d.history || [])[0] || {};
    const html = `
      <div class="detail-grid">
        ${field('Doküman No', d.code)}${field('Başlık', d.title)}${field('Tür', d.type)}${field('Revizyon', d.rev)}
        ${field('Durum', d.status)}${field('Sorumlu', d.owner)}${field('Termin/Gözden Geçirme', d.dueDate || d.review)}
        ${field('Hazırlayan', d.preparedBy)}${field('Kontrol Eden', d.checkedBy)}${field('Onaylayan', d.approvedBy)}
        ${field('Yayın Tarihi', d.issuedAt)}${field('Son Revizyon', d.revisedAt)}${field('Dosya / Ek', d.fileRef)}
      </div>
      <div class="dof-detail-section"><h3>Son Revizyon Nedeni</h3><div class="readonly-block">${esc(latest.reason || d.revisionReason || '—')}</div></div>
      <div class="dof-detail-section"><h3>Durum / Kanıt Güncelle</h3>${governanceEditor('doc', d.code, ['Taslak','Kontrolde','Onay Bekliyor','Yürürlükte','Revizyon Bekliyor','İptal'])}</div>
      <div class="dof-detail-section"><h3>Dosya / Ekler</h3>${evidenceList(d)}</div>
      <div class="dof-detail-section"><h3>Onay / Revizyon Geçmişi</h3>${historyTable(d)}</div>`;
    openGenericDetailModal('doc-detail-modal', `${d.code} — Doküman Detayı`, d.title || '', html);
    setTimeout(()=>{ const s=document.getElementById(`gov-status-doc-${d.code}`); if(s) s.value=d.status||'Taslak'; const o=document.getElementById(`gov-owner-doc-${d.code}`); if(o) o.value=d.owner||''; const due=document.getElementById(`gov-due-doc-${d.code}`); if(due) due.value=d.dueDate||d.review||''; }, 40);
  };

  window.openImprovementDetail = function(id){
    const i = ensureGov((improvementRecords || []).find(x => String(x.id) === String(id)), 'imp');
    if(!i) return;
    const html = `
      <div class="detail-grid">
        ${field('Kayıt No', i.id)}${field('Tip', i.type)}${field('Başlık', i.title)}${field('Sorumlu', i.owner)}
        ${field('Termin', i.dueDate || i.due)}${field('Durum', i.status)}${field('Etki', i.impact)}${field('Oluşturan', i.createdBy)}
      </div>
      <div class="dof-detail-section"><h3>Açıklama</h3><div class="readonly-block">${esc(i.note || '—')}</div></div>
      <div class="dof-detail-section"><h3>Durum / Kanıt Güncelle</h3>${governanceEditor('imp', i.id, ['Planlandı','Devam Ediyor','Gecikti','Tamamlandı','Kapandı'])}</div>
      <div class="dof-detail-section"><h3>Kanıt / Ekler</h3>${evidenceList(i)}</div>
      <div class="dof-detail-section"><h3>İşlem Geçmişi</h3>${historyTable(i)}</div>`;
    openGenericDetailModal('imp-detail-modal', `${i.id} — Eğitim / İyileştirme Detayı`, i.title || '', html);
    setTimeout(()=>{ const s=document.getElementById(`gov-status-imp-${i.id}`); if(s) s.value=i.status||'Planlandı'; const o=document.getElementById(`gov-owner-imp-${i.id}`); if(o) o.value=i.owner||''; const due=document.getElementById(`gov-due-imp-${i.id}`); if(due) due.value=i.dueDate||i.due||''; }, 40);
  };

  setTimeout(() => { try { if(typeof refreshAppUI === 'function') refreshAppUI(); } catch(e) {} }, 150);
})();
