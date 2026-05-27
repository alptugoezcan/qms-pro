// QMS Pro — Mobile usability polish
// Desktop layout is untouched. This layer only adds mobile card mirrors for table-heavy modules.

(function(){
  function mEsc(value) {
    try { return typeof escapeHTML === 'function' ? escapeHTML(value ?? '') : String(value ?? ''); }
    catch(e) { return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
  }
  function mAttr(value) { return mEsc(value).replace(/`/g, '&#96;'); }
  function mJs(value) { return String(value ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, ' '); }
  function mNum(value) {
    const n = Number(value || 0);
    return Number.isFinite(n) ? n.toLocaleString('tr-TR') : mEsc(value || '0');
  }
  function mBadge(text, cls) {
    return `<span class="badge ${cls || 'b-blue'}">${mEsc(text || '—')}</span>`;
  }
  function mDecisionBadge(text) {
    try { if(typeof badgeByDecision === 'function') return `<span class="badge ${badgeByDecision(text)}">${mEsc(text || '—')}</span>`; }
    catch(e) {}
    return mBadge(text, 'b-blue');
  }
  function mScopeBadge(text) {
    try { if(typeof scopeStatusBadge === 'function') return scopeStatusBadge(text || '—'); }
    catch(e) {}
    return mDecisionBadge(text || '—');
  }
  function mAdvancedBadge(text) {
    try { if(typeof advancedBadge === 'function') return advancedBadge(text || '—'); }
    catch(e) {}
    return mDecisionBadge(text || '—');
  }
  function mMeta(label, value) {
    return `<div><span>${mEsc(label)}</span><strong>${mEsc(value || '—')}</strong></div>`;
  }
  function mHost(tbodyId, hostId) {
    const tbody = document.getElementById(tbodyId);
    if(!tbody) return null;
    let host = document.getElementById(hostId);
    if(host) return host;
    host = document.createElement('div');
    host.id = hostId;
    host.className = 'mobile-record-list mobile-polish-list';
    const wrap = tbody.closest('.tw') || tbody.closest('.table-wrap') || tbody.closest('table');
    if(wrap && wrap.parentNode) wrap.parentNode.insertBefore(host, wrap.nextSibling);
    return host;
  }
  function mEmpty(text) { return `<div class="mobile-empty">${mEsc(text)}</div>`; }
  function mRender(tbodyId, hostId, records, emptyText, builder) {
    const host = mHost(tbodyId, hostId);
    if(!host) return;
    const list = Array.isArray(records) ? records : [];
    if(!list.length) { host.innerHTML = mEmpty(emptyText || 'Kayıt yok.'); return; }
    host.innerHTML = list.map(builder).join('');
  }
  function mActions(buttons) {
    const html = buttons.filter(Boolean).join('');
    return html ? `<div class="mobile-record-actions">${html}</div>` : '';
  }
  function mBtn(label, onclick, accent) {
    return `<button class="btn ${accent ? 'btn-accent' : 'btn-ghost'} btn-sm" onclick="${onclick}">${mEsc(label)}</button>`;
  }

  function renderMobileStokCards() {
    mRender('stok-rows', 'stok-mobile-cards', window.stoklar || stoklar, 'Stok kaydı yok.', s => {
      const d = typeof stokDurum === 'function' ? stokDurum(s) : {label:'—', cls:'b-blue', pct:0};
      const kalan = Number(s.giren || 0) - Number(s.kullanilan || 0);
      return `<div class="mobile-record-card">
        <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(s.ad)}</div>${mBadge(d.label, d.cls)}</div>
        <div class="mobile-record-title">${mEsc(s.ozellik || 'Stok kartı')}</div>
        <div class="mobile-stock-bar"><div style="width:${Math.max(0, Math.min(100, d.pct || 0))}%"></div></div>
        <div class="mobile-record-meta">
          ${mMeta('Kalan', `${mNum(kalan)} ${s.birim || ''}`)}${mMeta('Giren', mNum(s.giren))}${mMeta('Kullanılan', mNum(s.kullanilan))}${mMeta('Minimum', s.min ? mNum(s.min) : '—')}
        </div>
      </div>`;
    });
  }

  function renderMobileFireCards() {
    const records = Array.isArray(fireler) ? fireler.slice().reverse() : [];
    mRender('fire-rows', 'fire-mobile-cards', records, 'Fire kaydı yok.', f => {
      const oran = Number(f.islem || 0) > 0 ? (Number(f.fire || 0) / Number(f.islem || 0) * 100).toFixed(1) : '';
      const oranNum = Number(oran);
      const cls = !oran ? 'b-blue' : oranNum > 5 ? 'b-red' : oranNum > 2 ? 'b-orange' : 'b-green';
      const dofBtn = oran && oranNum >= 5 ? mBtn('DÖF Aç', `prefillDOFFromFire('${mJs(f.urun)}','${mJs(f.hat)}','${mJs(oran)}')`, true) : '';
      return `<div class="mobile-record-card">
        <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(f.urun)}</div>${mBadge(oran ? `%${oran}` : 'Oran yok', cls)}</div>
        <div class="mobile-record-title">${mEsc(f.hat || 'Hat bilgisi yok')}</div>
        <div class="mobile-record-meta">${mMeta('Fire', `${mNum(f.fire)} kg`)}${mMeta('İşlenen', `${mNum(f.islem)} kg`)}${mMeta('Operatör', f.operator)}${mMeta('Tarih', f.tarih)}</div>
        ${mActions([dofBtn])}
      </div>`;
    });
  }

  function renderMobileKavanozCards() {
    const records = Array.isArray(kavlar) ? kavlar.slice().reverse() : [];
    mRender('kav-rows', 'kav-mobile-cards', records, 'Kavanoz kırılma kaydı yok.', k => {
      const ppm = Number(k.islem || 0) > 0 ? Math.round(Number(k.kirilan || 0) / Number(k.islem || 0) * 1000000) : null;
      const cls = ppm === null ? 'b-blue' : ppm > 500 ? 'b-red' : ppm > 200 ? 'b-orange' : 'b-green';
      return `<div class="mobile-record-card">
        <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(k.urun)}</div>${mBadge(ppm === null ? 'PPM yok' : `${ppm} PPM`, cls)}</div>
        <div class="mobile-record-title">${mEsc(k.yer || 'Kırılma noktası girilmemiş')}</div>
        <div class="mobile-record-meta">${mMeta('Cins', k.cins)}${mMeta('İşlenen', mNum(k.islem))}${mMeta('Kırılan', mNum(k.kirilan))}${mMeta('Tarih', k.tarih)}</div>
      </div>`;
    });
  }

  function renderMobileSikayetPanelCards() {
    mRender('sik-panel-rows', 'sik-panel-mobile-cards', window.sikList || sikList, 'Şikayet kaydı yok.', (s, i) => `<div class="mobile-record-card">
      <div class="mobile-record-head"><div class="mobile-record-no">Şikayet #${mEsc(s.no)}</div>${mBadge(s.mem, s.mem === 'Sağlandı' ? 'b-green' : 'b-orange')}</div>
      <div class="mobile-record-title">${mEsc(s.konu)}</div>
      <div class="mobile-record-meta">${mMeta('Müşteri', s.musteri)}${mMeta('Kategori', s.kategori)}${mMeta('Miktar', `${s.miktar || '0'} ton`)}${mMeta('DÖF', s.dof)}</div>
      ${mActions([mBtn('Detay', `viewSikayet(${i})`, false), mBtn('DÖF Aç', `prefillDOFFromSikayet(${i})`, true)])}
    </div>`);
  }

  function renderMobileAuditCards() {
    mRender('audit-rows', 'audit-mobile-cards', window.auditRecords || auditRecords, 'İç tetkik kaydı yok.', a => {
      const needs = typeof auditFindingNeedsDof === 'function' ? auditFindingNeedsDof(a) : false;
      const canDof = typeof hasPermission === 'function' && hasPermission('audit:create_dof') && hasPermission('dof:create') && !a.dofNo && needs;
      return `<div class="mobile-record-card">
        <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(a.id)}</div>${mDecisionBadge(a.status || a.finding)}</div>
        <div class="mobile-record-title">${mEsc(a.note || a.type || 'Tetkik bulgusu')}</div>
        <div class="mobile-record-meta">${mMeta('Tarih', a.date)}${mMeta('Bölüm', a.department)}${mMeta('Denetçi', a.auditor)}${mMeta('Madde', a.clause)}</div>
        ${mActions([mBtn('Detay', `openAuditDetail('${mAttr(a.id)}')`, false), mBtn('PDF', `downloadModulePdf('audit','${mAttr(a.id)}')`, false), canDof ? mBtn('DÖF Oluştur', `createDofFromAudit('${mAttr(a.id)}')`, true) : ''])}
      </div>`;
    });
  }

  function renderMobileQCCards() {
    mRender('qc-rows', 'qc-mobile-cards', window.qcRecords || qcRecords, 'Kalite kontrol kaydı yok.', q => {
      const needs = ['Uygunsuz','Tekrar Kontrol'].includes(q.decision || '');
      const canDof = typeof hasPermission === 'function' && hasPermission('qc:create_dof') && hasPermission('dof:create') && needs && !q.dofNo;
      return `<div class="mobile-record-card">
        <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(q.id)}</div>${mDecisionBadge(q.decision)}</div>
        <div class="mobile-record-title">${mEsc(q.product || 'Ürün/Lot yok')} · ${mEsc(q.parameter || 'Parametre yok')}</div>
        <div class="mobile-record-meta">${mMeta('Sonuç', `${q.result || '—'} ${q.unit || ''}`.trim())}${mMeta('Spesifikasyon', q.specText)}${mMeta('Numune', q.sampleSize)}${mMeta('Kontrol Eden', q.inspector)}</div>
        ${mActions([mBtn('Detay', `openQCDetail('${mAttr(q.id)}')`, false), mBtn('PDF', `downloadModulePdf('qc','${mAttr(q.id)}')`, false), canDof ? mBtn('DÖF Aç', `createDofFromQC('${mAttr(q.id)}')`, true) : (q.dofNo ? mBtn('DÖF', `openLinkedDofFromNo('${mAttr(q.dofNo)}')`, false) : '')])}
      </div>`;
    });
  }

  function renderMobileDocumentCards() {
    const records = Array.isArray(documentRecords) && typeof normalizeDocumentRecord === 'function' ? documentRecords.map(normalizeDocumentRecord) : (documentRecords || []);
    mRender('doc-rows', 'doc-mobile-cards', records, 'Doküman kaydı yok.', d => `<div class="mobile-record-card">
      <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(d.code)}</div>${mDecisionBadge(d.status)}</div>
      <div class="mobile-record-title">${mEsc(d.title || 'Doküman başlığı yok')}</div>
      <div class="mobile-record-meta">${mMeta('Tür', d.type)}${mMeta('Revizyon', d.rev)}${mMeta('Sorumlu', d.owner)}${mMeta('Gözden Geçirme', d.review)}</div>
      ${mActions([mBtn('Detay', `openDocumentDetail('${mAttr(d.code)}')`, false), mBtn('PDF', `downloadModulePdf('doc','${mAttr(d.code)}')`, false), mBtn('Geçmiş', `showDocumentHistory('${mAttr(d.code)}')`, false)])}
    </div>`);
  }

  function renderMobileImprovementCards() {
    mRender('imp-rows', 'imp-mobile-cards', window.improvementRecords || improvementRecords, 'Eğitim / iyileştirme kaydı yok.', i => `<div class="mobile-record-card">
      <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(i.id || i.type)}</div>${mDecisionBadge(i.status)}</div>
      <div class="mobile-record-title">${mEsc(i.title || 'Başlık yok')}</div>
      <div class="mobile-record-meta">${mMeta('Tip', i.type)}${mMeta('Sorumlu', i.owner)}${mMeta('Termin', i.due)}${mMeta('Etki', i.impact)}</div>
      ${mActions([mBtn('Detay', `openImprovementDetail('${mAttr(i.id)}')`, false), mBtn('PDF', `downloadModulePdf('imp','${mAttr(i.id)}')`, false)])}
    </div>`);
  }

  function renderMobileResponsibilityCards() {
    mRender('resp-rows', 'resp-mobile-cards', window.responsibilityRecords || responsibilityRecords, 'Sorumluluk kaydı yok.', r => `<div class="mobile-record-card">
      <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(r.id)}</div>${mScopeBadge(r.status)}</div>
      <div class="mobile-record-title">${mEsc(r.process || 'Süreç yok')}</div>
      <div class="mobile-record-meta">${mMeta('Sahip', r.owner)}${mMeta('Destek', r.support)}${mMeta('Yetki', r.authority)}${mMeta('Gözden Geçirme', typeof scopeDateLabel === 'function' ? scopeDateLabel(r.reviewDate) : r.reviewDate)}</div>
      ${mActions([mBtn('Detay', `openResponsibilityDetail('${mAttr(r.id)}')`, false)])}
    </div>`);
  }

  function renderMobileSupplierCards() {
    mRender('supplier-rows', 'supplier-mobile-cards', window.supplierRecords || supplierRecords, 'Tedarikçi kaydı yok.', s => `<div class="mobile-record-card">
      <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(s.name)}</div>${mScopeBadge(s.risk)}</div>
      <div class="mobile-record-title">${mEsc(s.id)} · ${mEsc(s.category || 'Kategori yok')}</div>
      <div class="mobile-record-meta">${mMeta('Onay', s.approval)}${mMeta('Belge', s.documentStatus)}${mMeta('Puan', s.score || '—')}${mMeta('Aksiyon', s.actionStatus)}</div>
      ${mActions([mBtn('Detay', `openSupplierDetail('${mAttr(s.id)}')`, false)])}
    </div>`);
  }

  function renderMobileCompetencyCards() {
    mRender('competency-rows', 'competency-mobile-cards', window.competencyRecords || competencyRecords, 'Yetkinlik kaydı yok.', c => `<div class="mobile-record-card">
      <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(c.person)}</div>${mScopeBadge(c.status)}</div>
      <div class="mobile-record-title">${mEsc(c.topic || 'Yetkinlik yok')}</div>
      <div class="mobile-record-meta">${mMeta('Rol', c.role)}${mMeta('Seviye', c.level)}${mMeta('Sonuç', c.result)}${mMeta('Termin', typeof scopeDateLabel === 'function' ? scopeDateLabel(c.due) : c.due)}</div>
      ${mActions([mBtn('Detay', `openCompetencyDetail('${mAttr(c.id)}')`, false)])}
    </div>`);
  }

  function renderMobileAdvancedCards() {
    mRender('advanced-rows', 'advanced-mobile-cards', window.advancedAnalysisRecords || advancedAnalysisRecords, 'FMEA / SPC kaydı yok.', a => `<div class="mobile-record-card">
      <div class="mobile-record-head"><div class="mobile-record-no">${mEsc(a.id)}</div>${mAdvancedBadge(a.priority)}</div>
      <div class="mobile-record-title">${mEsc(a.process || 'Süreç yok')} · ${mEsc(a.failureMode || 'Hata türü yok')}</div>
      <div class="mobile-record-meta">${mMeta('S/O/D', `${a.severity} / ${a.occurrence} / ${a.detection}`)}${mMeta('RPN', a.rpn)}${mMeta('SPC / Cpk', `${a.spcMetric || '—'} / ${a.cpk === '' ? '—' : a.cpk}`)}${mMeta('Mining', a.processMiningStatus)}</div>
      ${mActions([mBtn('Detay', `openAdvancedAnalysisDetail('${mAttr(a.id)}')`, false)])}
    </div>`);
  }

  function wrap(name, after) {
    const original = window[name] || (typeof globalThis !== 'undefined' ? globalThis[name] : null);
    if(typeof original !== 'function') return;
    window[name] = function(){
      const result = original.apply(this, arguments);
      try { after(); } catch(e) { console.warn('Mobile polish failed after', name, e); }
      return result;
    };
    try { globalThis[name] = window[name]; } catch(e) {}
  }

  function renderAllMobileCards() {
    try { renderMobileStokCards(); } catch(e) {}
    try { renderMobileFireCards(); } catch(e) {}
    try { renderMobileKavanozCards(); } catch(e) {}
    try { renderMobileSikayetPanelCards(); } catch(e) {}
    try { renderMobileAuditCards(); } catch(e) {}
    try { renderMobileQCCards(); } catch(e) {}
    try { renderMobileDocumentCards(); } catch(e) {}
    try { renderMobileImprovementCards(); } catch(e) {}
    try { renderMobileResponsibilityCards(); } catch(e) {}
    try { renderMobileSupplierCards(); } catch(e) {}
    try { renderMobileCompetencyCards(); } catch(e) {}
    try { renderMobileAdvancedCards(); } catch(e) {}
  }

  wrap('renderStokTable', renderMobileStokCards);
  wrap('renderFireAnaliz', renderMobileFireCards);
  wrap('renderKavAnaliz', renderMobileKavanozCards);
  wrap('renderSikayetPanel', renderMobileSikayetPanelCards);
  wrap('renderAuditPanel', renderMobileAuditCards);
  wrap('renderQCPanel', renderMobileQCCards);
  wrap('renderDocumentPanel', renderMobileDocumentCards);
  wrap('renderImprovementPanel', renderMobileImprovementCards);
  wrap('renderResponsibilityPanel', renderMobileResponsibilityCards);
  wrap('renderSupplierPanel', renderMobileSupplierCards);
  wrap('renderCompetencyPanel', renderMobileCompetencyCards);
  wrap('renderAdvancedAnalysisPanel', renderMobileAdvancedCards);

  window.renderAllMobileCards = renderAllMobileCards;
  document.addEventListener('DOMContentLoaded', () => setTimeout(renderAllMobileCards, 350));
})();
