// QMS Pro — direct PDF generator
// Replaces browser print dialogs with one-click PDF download in the static demo.

(function(){
  const previousPrintDofReport = window.printDofReport;
  const previousOpenGenericDetailModal = window.openGenericDetailModal;

  function esc(value) {
    try {
      if (typeof escapeHTML === 'function') return escapeHTML(value ?? '');
    } catch(e) {}
    return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }

  function cleanFileName(value) {
    return String(value || 'QMS_Rapor')
      .replace(/[çÇ]/g, 'c').replace(/[ğĞ]/g, 'g').replace(/[ıİ]/g, 'i')
      .replace(/[öÖ]/g, 'o').replace(/[şŞ]/g, 's').replace(/[üÜ]/g, 'u')
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'QMS_Rapor';
  }

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function statusOf(record) {
    try { return typeof dofStatus === 'function' ? dofStatus(record) : (record?.status || record?.durum || 'Açık'); }
    catch(e) { return record?.status || record?.durum || 'Açık'; }
  }

  function dueLabel(record) {
    try { return typeof dueStatusLabel === 'function' ? dueStatusLabel(record) : (record?.termin || record?.dueDate || '—'); }
    catch(e) { return record?.termin || record?.dueDate || '—'; }
  }

  function value(record, keys, fallback = '—') {
    for (const key of keys) {
      const v = record?.[key];
      if (v !== undefined && v !== null && String(v).trim() !== '') return v;
    }
    return fallback;
  }

  function asList(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    if (!value) return [];
    return String(value).split(/\n|;/).map(x => x.trim()).filter(Boolean);
  }

  function tableRows(items, cols, empty = 'Kayıt yok') {
    if (!items || !items.length) return `<tr><td colspan="${cols}" class="muted">${esc(empty)}</td></tr>`;
    return items.join('');
  }

  function reportStyle() {
    return `<style>
      .qms-pdf-report{width:794px;min-height:1123px;background:#fff;color:#111827;font-family:Arial,Helvetica,sans-serif;padding:34px;box-sizing:border-box;line-height:1.42;}
      .qms-pdf-top{display:flex;justify-content:space-between;gap:18px;border-bottom:3px solid #111827;padding-bottom:14px;margin-bottom:18px;}
      .qms-pdf-title h1{margin:0;font-size:23px;letter-spacing:.2px;color:#111827;}
      .qms-pdf-title p{margin:6px 0 0;color:#4b5563;font-size:12px;}
      .qms-doc-box{border:1px solid #d1d5db;border-radius:10px;overflow:hidden;min-width:235px;font-size:10px;}
      .qms-doc-box div{display:grid;grid-template-columns:96px 1fr;border-bottom:1px solid #e5e7eb;}
      .qms-doc-box div:last-child{border-bottom:0;}
      .qms-doc-box span{padding:6px 8px;background:#f3f4f6;font-weight:700;color:#374151;}
      .qms-doc-box strong{padding:6px 8px;color:#111827;font-weight:700;}
      .qms-badge{display:inline-block;padding:4px 9px;border-radius:999px;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;font-size:11px;font-weight:800;}
      .qms-badge.warn{background:#fff7ed;color:#c2410c;border-color:#fed7aa;}
      .qms-badge.danger{background:#fef2f2;color:#b91c1c;border-color:#fecaca;}
      .qms-section{margin-top:13px;border:1px solid #d1d5db;border-radius:12px;overflow:hidden;break-inside:avoid;}
      .qms-section h2{margin:0;padding:9px 12px;background:#111827;color:#fff;font-size:13px;letter-spacing:.3px;}
      .qms-section .body{padding:12px;}
      .qms-grid{display:grid;grid-template-columns:repeat(3,1fr);border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;}
      .qms-cell{padding:8px;border-right:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;min-height:42px;}
      .qms-cell:nth-child(3n){border-right:0;}
      .qms-cell label{display:block;color:#6b7280;font-size:9px;text-transform:uppercase;letter-spacing:.45px;margin-bottom:3px;font-weight:800;}
      .qms-cell strong{display:block;color:#111827;font-size:12px;word-break:break-word;}
      .qms-text{white-space:pre-wrap;font-size:12px;color:#111827;}
      .qms-table{width:100%;border-collapse:collapse;font-size:11px;}
      .qms-table th{background:#f3f4f6;color:#374151;text-align:left;padding:7px;border:1px solid #e5e7eb;font-size:10px;text-transform:uppercase;letter-spacing:.3px;}
      .qms-table td{padding:7px;border:1px solid #e5e7eb;vertical-align:top;color:#111827;}
      .qms-sign{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:14px;}
      .qms-sign div{border:1px solid #d1d5db;border-radius:10px;padding:10px;min-height:70px;}
      .qms-sign span{display:block;font-size:10px;color:#6b7280;text-transform:uppercase;font-weight:800;margin-bottom:16px;}
      .qms-footer{margin-top:16px;color:#6b7280;font-size:10px;text-align:center;border-top:1px solid #e5e7eb;padding-top:8px;}
    </style>`;
  }

  function cell(label, text) {
    return `<div class="qms-cell"><label>${esc(label)}</label><strong>${esc(text)}</strong></div>`;
  }

  function buildDofReport(record) {
    const status = statusOf(record);
    const statusClass = status === 'Kapandı' ? '' : (status === 'İptal Edildi' ? 'danger' : 'warn');
    const rootCauses = asList(value(record, ['nedenler', 'rootCauses'], []));
    const attachments = Array.isArray(record.attachments) ? record.attachments : [];
    const auditTrail = Array.isArray(record.auditTrail) ? record.auditTrail : [];
    const effectiveness = record.effectiveness || {};
    const dofNo = value(record, ['no', 'dof_no'], 'DÖF');

    return `<div class="qms-pdf-report">
      ${reportStyle()}
      <div class="qms-pdf-top">
        <div class="qms-pdf-title">
          <h1>DÖF / CAPA Resmi Raporu</h1>
          <p>Corrective and Preventive Action Record - QMS Pro</p>
          <p><span class="qms-badge ${statusClass}">${esc(status)}</span></p>
        </div>
        <div class="qms-doc-box">
          <div><span>Döküman No</span><strong>QMS-FRM-DOF-001</strong></div>
          <div><span>Revizyon</span><strong>01</strong></div>
          <div><span>Rapor Tarihi</span><strong>${today()}</strong></div>
          <div><span>DÖF No</span><strong>${esc(dofNo)}</strong></div>
        </div>
      </div>

      <div class="qms-section"><h2>1. DÖF Kimlik ve Sınıflandırma</h2><div class="body"><div class="qms-grid">
        ${cell('DÖF No', dofNo)}${cell('Tür', value(record, ['tur', 'type']))}${cell('Durum', status)}
        ${cell('Kaynak', value(record, ['kaynak', 'source']))}${cell('Üst Kaynak', value(record, ['upkaynak', 'sourceDetail']))}${cell('Bölüm', value(record, ['bolum', 'department']))}
        ${cell('Ürün / Proses', value(record, ['urun', 'product_process']))}${cell('Açılış Tarihi', value(record, ['tarih', 'createdAt', 'tarihOlustur']))}${cell('Termin Durumu', dueLabel(record))}
        ${cell('Sorumlu', value(record, ['sorumlu', 'responsible_person']))}${cell('Onaylayan', value(record, ['onay', 'approver']))}${cell('Oluşturan', value(record, ['createdByName', 'createdBy']))}
      </div></div></div>

      <div class="qms-section"><h2>2. Uygunsuzluk Açıklaması</h2><div class="body"><div class="qms-text">${esc(value(record, ['aciklama', 'nonconformity']))}</div></div></div>
      <div class="qms-section"><h2>3. Acil Düzeltme / Geçici Önlem</h2><div class="body"><div class="qms-text">${esc(value(record, ['duzeltme', 'immediate_correction']))}</div></div></div>
      <div class="qms-section"><h2>4. Kök Neden Analizi</h2><div class="body">
        <table class="qms-table"><thead><tr><th>#</th><th>5 Neden / Kök Neden Bulgusu</th></tr></thead><tbody>
          ${tableRows(rootCauses.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x)}</td></tr>`), 2, 'Kök neden listesi girilmemiş')}
        </tbody></table>
        <div class="qms-text" style="margin-top:8px"><strong>Özet Kök Neden:</strong> ${esc(value(record, ['kokneden', 'root_cause']))}</div>
      </div></div>
      <div class="qms-section"><h2>5. Düzeltici Faaliyet Planı</h2><div class="body"><div class="qms-text">${esc(value(record, ['aksiyon', 'corrective_action']))}</div></div></div>
      <div class="qms-section"><h2>6. Etkinlik Kontrolü</h2><div class="body"><div class="qms-grid">
        ${cell('Kontrol Tarihi', effectiveness.checkedAt || effectiveness.dueDate || value(record, ['effectivenessDate'], '—'))}
        ${cell('Kontrol Eden', effectiveness.responsible || value(record, ['effectivenessResponsible'], '—'))}
        ${cell('Sonuç', value(record, ['dogrulama', 'verification'], effectiveness.result || '—'))}
      </div><div class="qms-text" style="margin-top:8px">${esc(effectiveness.result || value(record, ['effectiveness_check'], '—'))}</div></div></div>
      <div class="qms-section"><h2>7. Kanıt / Ek Dosyalar</h2><div class="body"><table class="qms-table"><thead><tr><th>Dosya</th><th>Tür</th><th>Yükleyen</th><th>Tarih</th></tr></thead><tbody>
        ${tableRows(attachments.map(a=>`<tr><td>${esc(a.name)}</td><td>${esc(a.type || '—')}</td><td>${esc(a.uploadedBy || '—')}</td><td>${esc(a.uploadedAt || '—')}</td></tr>`), 4, 'Ek dosya referansı yok')}
      </tbody></table></div></div>
      <div class="qms-section"><h2>8. Audit Trail / İşlem Geçmişi</h2><div class="body"><table class="qms-table"><thead><tr><th>Tarih</th><th>Kişi</th><th>İşlem</th><th>Not</th></tr></thead><tbody>
        ${tableRows(auditTrail.map(t=>`<tr><td>${esc(t.at || '—')}</td><td>${esc(t.actor || t.actorEmail || '—')}</td><td>${esc(t.action || '—')}</td><td>${esc(t.note || '—')}</td></tr>`), 4, 'İşlem geçmişi yok')}
      </tbody></table></div></div>
      <div class="qms-sign"><div><span>Hazırlayan</span>${esc(value(record, ['createdByName', 'createdBy']))}</div><div><span>Kontrol Eden</span>${esc(value(record, ['sorumlu']))}</div><div><span>Onaylayan</span>${esc(value(record, ['onay']))}</div></div>
      <div class="qms-footer">Bu PDF QMS Pro tarafından tek tıkla oluşturulmuştur. Firma kalite verileri ilgili firma çalışma alanına aittir.</div>
    </div>`;
  }


  function moduleReportTitle(kind) {
    const map = {
      audit: ['İç Tetkik / Denetim Raporu', 'QMS-FRM-AUD-001'],
      qc: ['Kalite Kontrol Sonuç Raporu', 'QMS-FRM-QC-001'],
      doc: ['Doküman Yönetimi Revizyon Raporu', 'QMS-FRM-DOC-001'],
      imp: ['Eğitim / Sürekli İyileştirme Raporu', 'QMS-FRM-CIP-001']
    };
    return map[kind] || ['QMS Modül Raporu', 'QMS-FRM-MOD-001'];
  }

  function moduleHistoryRows(record) {
    const history = Array.isArray(record?.history) ? record.history : [];
    return tableRows(history.map(h => `<tr><td>${esc(h.at || '—')}</td><td>${esc(h.action || h.status || 'İşlem')}</td><td>${esc(h.actor || '—')}</td><td>${esc(h.note || h.reason || '—')}</td></tr>`), 4, 'İşlem geçmişi yok');
  }

  function moduleEvidenceRows(record) {
    const evidence = Array.isArray(record?.evidence) ? record.evidence : [];
    const refs = [];
    if(record?.fileRef) refs.push({name: record.fileRef, actor: record.owner || '—', at: record.revisedAt || record.createdAt || '—'});
    if(record?.attachmentRef) refs.push({name: record.attachmentRef, actor: record.owner || '—', at: record.updatedAt || record.createdAt || '—'});
    const all = evidence.concat(refs);
    return tableRows(all.map(e => `<tr><td>${esc(e.name || 'Ek')}</td><td>${esc(e.actor || '—')}</td><td>${esc(e.at || '—')}</td></tr>`), 3, 'Kanıt / ek referansı yok');
  }

  function buildModuleReport(kind, record) {
    const [title, docNo] = moduleReportTitle(kind);
    const status = value(record, ['status', 'decision'], 'Açık');
    const subtitle = kind === 'audit' ? value(record, ['type'], 'İç Tetkik')
      : kind === 'qc' ? value(record, ['type'], 'Kalite Kontrol')
      : kind === 'doc' ? value(record, ['type'], 'Doküman')
      : value(record, ['type'], 'İyileştirme');
    const identity = kind === 'doc' ? value(record, ['code'], 'DOC') : value(record, ['id'], 'Kayıt');
    const mainText = kind === 'audit' ? value(record, ['note'], '—')
      : kind === 'qc' ? `Parametre: ${esc(value(record, ['parameter']))} | Sonuç: ${esc(value(record, ['result']))} ${esc(value(record, ['unit'], ''))} | Spesifikasyon: ${esc(value(record, ['specText']))}`
      : kind === 'doc' ? value(record, ['revisionReason'], '—')
      : value(record, ['note'], '—');

    return `<div class="qms-pdf-report">
      ${reportStyle()}
      <div class="qms-pdf-top">
        <div class="qms-pdf-title">
          <h1>${esc(title)}</h1>
          <p>${esc(subtitle)} - QMS Pro</p>
          <p><span class="qms-badge">${esc(status)}</span></p>
        </div>
        <div class="qms-doc-box">
          <div><span>Döküman No</span><strong>${esc(docNo)}</strong></div>
          <div><span>Revizyon</span><strong>01</strong></div>
          <div><span>Rapor Tarihi</span><strong>${today()}</strong></div>
          <div><span>Kayıt No</span><strong>${esc(identity)}</strong></div>
        </div>
      </div>

      <div class="qms-section"><h2>1. Kayıt Kimlik Bilgileri</h2><div class="body"><div class="qms-grid">
        ${cell('Kayıt No', identity)}
        ${cell('Tür', subtitle)}
        ${cell('Durum', status)}
        ${cell('Tarih', value(record, ['date', 'createdAt', 'issuedAt', 'due']))}
        ${cell('Bölüm / Ürün', value(record, ['department', 'product', 'title']))}
        ${cell('Sorumlu', value(record, ['owner', 'auditor', 'inspector', 'approvedBy']))}
        ${cell('Termin / Gözden Geçirme', value(record, ['dueDate', 'due', 'review']))}
        ${cell('Oluşturan', value(record, ['createdBy', 'preparedBy']))}
        ${cell('DÖF Bağlantısı', value(record, ['dofNo', 'dof'], 'Yok'))}
      </div></div></div>

      <div class="qms-section"><h2>2. Açıklama / Sonuç</h2><div class="body"><div class="qms-text">${mainText}</div></div></div>

      <div class="qms-section"><h2>3. Kanıtlar / Ek Referansları</h2><div class="body"><table class="qms-table"><thead><tr><th>Ek</th><th>Kişi</th><th>Tarih</th></tr></thead><tbody>${moduleEvidenceRows(record)}</tbody></table></div></div>

      <div class="qms-section"><h2>4. İşlem Geçmişi</h2><div class="body"><table class="qms-table"><thead><tr><th>Tarih</th><th>İşlem</th><th>Kişi</th><th>Not</th></tr></thead><tbody>${moduleHistoryRows(record)}</tbody></table></div></div>

      <div class="qms-sign"><div><span>Hazırlayan</span>${esc(value(record, ['createdBy', 'preparedBy', 'owner']))}</div><div><span>Kontrol Eden</span>${esc(value(record, ['checkedBy', 'owner']))}</div><div><span>Onaylayan</span>${esc(value(record, ['approvedBy']))}</div></div>
      <div class="qms-footer">Bu PDF QMS Pro tarafından tek tıkla oluşturulmuştur. Firma kalite verileri ilgili firma çalışma alanına aittir.</div>
    </div>`;
  }

  function moduleRecordFromModalId(modalId) {
    const m = String(modalId || '').match(/^(audit|qc|doc|imp)-detail-modal$/);
    if(!m) return null;
    const kind = m[1];
    const title = document.querySelector(`#${modalId} .modal-title`)?.textContent || '';
    if(kind === 'audit') {
      const id = title.split('—')[0].trim();
      return {kind, record: (window.auditRecords || auditRecords || []).find(x => String(x.id) === id)};
    }
    if(kind === 'qc') {
      const id = title.split('—')[0].trim();
      return {kind, record: (window.qcRecords || qcRecords || []).find(x => String(x.id) === id)};
    }
    if(kind === 'doc') {
      const code = title.split('—')[0].trim();
      return {kind, record: (window.documentRecords || documentRecords || []).find(x => String(x.code) === code)};
    }
    if(kind === 'imp') {
      const id = title.split('—')[0].trim();
      return {kind, record: (window.improvementRecords || improvementRecords || []).find(x => String(x.id) === id)};
    }
    return null;
  }

  window.downloadModulePdf = async function(kind, recordOrId) {
    let record = recordOrId;
    if(typeof recordOrId === 'string') {
      if(kind === 'audit') record = (auditRecords || []).find(x => String(x.id) === recordOrId);
      if(kind === 'qc') record = (qcRecords || []).find(x => String(x.id) === recordOrId);
      if(kind === 'doc') record = (documentRecords || []).find(x => String(x.code) === recordOrId);
      if(kind === 'imp') record = (improvementRecords || []).find(x => String(x.id) === recordOrId);
    }
    if(!record) return alert('PDF için kayıt bulunamadı.');
    const id = kind === 'doc' ? value(record, ['code'], 'DOC') : value(record, ['id'], 'KAYIT');
    await downloadHtmlAsPdf(buildModuleReport(kind, record), `${id}_QMS_Raporu`);
  };


  async function saveElementAsPdf(element, fileName) {
    if (typeof html2pdf !== 'function') {
      alert('PDF motoru yüklenemedi. İnternet bağlantısını veya CDN erişimini kontrol et. Geçici olarak yazdırma ekranına yönlendirileceksin.');
      window.print();
      return;
    }
    const opt = {
      margin: 0,
      filename: cleanFileName(fileName) + '.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'px', format: [794, 1123], orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] }
    };
    await html2pdf().set(opt).from(element).save();
  }

  async function downloadHtmlAsPdf(html, fileName) {
    const wrap = document.createElement('div');
    wrap.className = 'qms-pdf-export-host';
    wrap.style.position = 'fixed';
    wrap.style.left = '-10000px';
    wrap.style.top = '0';
    wrap.style.background = '#fff';
    wrap.innerHTML = html;
    document.body.appendChild(wrap);
    try { await saveElementAsPdf(wrap.firstElementChild || wrap, fileName); }
    finally { wrap.remove(); }
  }

  window.downloadHtmlAsQmsPdf = downloadHtmlAsPdf;

  window.printDofReport = async function(i) {
    try {
      if (typeof requirePermission === 'function' && !requirePermission('pdf:view', 'PDF rapor indirme yetkiniz yok.')) return;
      const record = Array.isArray(dofList) ? dofList[i] : null;
      if (!record) return alert('DÖF kaydı bulunamadı.');
      const no = value(record, ['no'], 'DOF_Rapor');
      await downloadHtmlAsPdf(buildDofReport(record), `${no}_CAPA_Raporu`);
    } catch (err) {
      console.error('PDF oluşturulamadı:', err);
      if (typeof previousPrintDofReport === 'function') previousPrintDofReport(i);
      else alert('PDF oluşturulamadı.');
    }
  };

  window.downloadCurrentModalPdf = async function(modalId, title) {
    const moduleMatch = moduleRecordFromModalId(modalId);
    if(moduleMatch && moduleMatch.record) {
      const id = moduleMatch.kind === 'doc' ? value(moduleMatch.record, ['code'], 'DOC') : value(moduleMatch.record, ['id'], 'KAYIT');
      return downloadHtmlAsPdf(buildModuleReport(moduleMatch.kind, moduleMatch.record), `${id}_QMS_Raporu`);
    }
    const overlay = document.getElementById(modalId);
    const modal = overlay?.querySelector('.modal');
    if (!modal) return alert('PDF için detay penceresi bulunamadı.');
    const clone = modal.cloneNode(true);
    clone.querySelectorAll('button,.actions,.modal-head-actions').forEach(el => el.remove());
    clone.style.background = '#ffffff';
    clone.style.color = '#111827';
    clone.style.width = '794px';
    clone.style.maxWidth = '794px';
    clone.style.borderRadius = '0';
    clone.style.padding = '28px';
    const style = document.createElement('style');
    style.textContent = `
      .modal{font-family:Arial,Helvetica,sans-serif;background:#fff;color:#111827;}
      .modal-title{font-size:22px;font-weight:800;margin-bottom:4px;color:#111827;}
      .modal-sub{font-size:12px;color:#4b5563;margin-bottom:14px;}
      .detail-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;}
      .detail-grid div{border:1px solid #d1d5db;border-radius:8px;padding:8px;background:#fff;}
      .detail-grid span{display:block;color:#6b7280;font-size:9px;text-transform:uppercase;font-weight:800;margin-bottom:3px;}
      .detail-grid strong{display:block;color:#111827;font-size:12px;}
      .dof-detail-section{border:1px solid #d1d5db;border-radius:10px;padding:10px;margin:10px 0;break-inside:avoid;}
      .dof-detail-section h3{margin:0 0 8px;color:#111827;font-size:14px;}
      .readonly-block{white-space:pre-wrap;color:#111827;font-size:12px;}
      table{width:100%;border-collapse:collapse;font-size:10px;} th,td{border:1px solid #e5e7eb;padding:6px;text-align:left;color:#111827;} th{background:#f3f4f6;}
    `;
    clone.prepend(style);
    await downloadHtmlAsPdf(clone.outerHTML, title || 'QMS_Detay_Raporu');
  };

  if (typeof previousOpenGenericDetailModal === 'function') {
    window.openGenericDetailModal = function(id, title, sub, html, printTitle = '') {
      previousOpenGenericDetailModal(id, title, sub, html, printTitle);
      setTimeout(() => {
        const overlay = document.getElementById(id);
        const actionBox = overlay?.querySelector('.modal-head-actions');
        if (!actionBox) return;
        const printBtn = Array.from(actionBox.querySelectorAll('button')).find(btn => /PDF|Yazdır|print/i.test(btn.textContent || ''));
        if (printBtn) {
          printBtn.textContent = 'PDF İndir';
          printBtn.onclick = () => window.downloadCurrentModalPdf(id, printTitle || title || 'QMS_Detay_Raporu');
        }
      }, 20);
    };
  }
})();
