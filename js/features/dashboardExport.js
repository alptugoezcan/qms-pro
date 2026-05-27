// QMS Pro — Dashboard KPIs, badges, CSV export and printable DÖF report.

function updateDashboard() {
  normalizeDofList();
  const toplam = dofList.length;
  const acik = dofList.filter(d => !DOF_FINAL_STATUSES.includes(dofStatus(d))).length;
  const kapali = dofList.filter(d => dofStatus(d) === 'Kapandı').length;
  const geciken = dofList.filter(d => dofTerminInfo(d).overdue).length;
  const kritikStok = stoklar.filter(s=>['Kritik','Tükendi'].includes(stokDurum(s).label)).length;
  const topFire = fireler.reduce((a,b)=>a+b.fire,0);

  const setText = (id, value) => { const el = document.getElementById(id); if(el) el.textContent = value; };
  setText('dm-dof', toplam);
  setText('dm-acik', acik);
  setText('dm-kapali', kapali);
  setText('dm-geciken', geciken);
  setText('dm-sik', sikList.length);
  setText('dm-krit', kritikStok);
  setText('dm-fire', Math.round(topFire).toLocaleString() + ' kg');

  const dofListEl = document.getElementById('dash-dof-list');
  if(dofListEl) {
    if(!dofList.length) dofListEl.innerHTML = '<div class="empty-row">Henüz DÖF kaydı yok</div>';
    else dofListEl.innerHTML = dofList.slice().reverse().slice(0,5).map((d) => {
      const originalIndex = dofList.findIndex(x => x.id === d.id);
      const termin = dofTerminInfo(d);
      return `<div class="dof-item" style="cursor:pointer" onclick="openDofDetail(${originalIndex})">
        <div class="dof-no">${escapeHTML(d.no)}</div>
        <div class="dof-info"><div>${escapeHTML(d.urun !== '—' ? d.urun : d.kaynak)}</div><span>${escapeHTML(d.bolum)} · ${escapeHTML(d.tarih || '—')} · ${escapeHTML(termin.label)}</span></div>
        <span class="badge ${dofStatusClass(dofStatus(d))}">${escapeHTML(dofStatus(d))}</span>
      </div>`;
    }).join('');
  }

  const kaynak = {};
  dofList.forEach(d => kaynak[d.kaynak] = (kaynak[d.kaynak]||0)+1);
  const maxV = Math.max(...Object.values(kaynak), 1);
  const barsEl = document.getElementById('dash-kaynak-bars');
  if(barsEl) {
    if(!dofList.length) barsEl.innerHTML = '<div class="empty-row">Veri yok</div>';
    else barsEl.innerHTML = '<div class="bar-wrap">' + Object.entries(kaynak).map(([k,v]) => `
      <div class="bar-row">
        <div class="bar-label">${escapeHTML(k)}</div>
        <div class="bar-bg"><div class="bar-fill" style="width:${Math.round(v/maxV*100)}%"></div></div>
        <div class="bar-val">${v}</div>
      </div>`).join('') + '</div>';
  }

  const kritikEl = document.getElementById('dash-stok-kritik');
  if(kritikEl) {
    const kritikler = stoklar.filter(s => ['Kritik','Düşük','Tükendi'].includes(stokDurum(s).label));
    if(!kritikler.length) kritikEl.innerHTML = '<div class="empty-row">Tüm stoklar normal seviyede ✓</div>';
    else kritikEl.innerHTML = kritikler.map(s => {
      const d = stokDurum(s), kalan = s.giren - s.kullanilan;
      return `<div class="dof-item">
        <div class="dof-no" style="color:var(--text)">${escapeHTML(s.ad)}</div>
        <div class="dof-info"><span>${kalan.toLocaleString()} ${escapeHTML(s.birim)} kaldı · Min: ${Number(s.min).toLocaleString()}</span></div>
        <span class="badge ${d.cls}">${escapeHTML(d.label)}</span>
      </div>`;
    }).join('');
  }

  renderActionTimeline();
}

function renderActionTimeline() {
  const el = document.getElementById('dash-action-timeline');
  if(!el) return;
  normalizeDofList();
  const open = dofList
    .filter(d => !DOF_FINAL_STATUSES.includes(dofStatus(d)))
    .slice()
    .sort((a,b) => String(a.tarih || '').localeCompare(String(b.tarih || '')))
    .slice(0, 6);

  if(!open.length) {
    el.innerHTML = '<div class="empty-row">Açık aksiyon/DÖF kaydı yok ✓</div>';
    return;
  }

  const today = new Date();
  today.setHours(0,0,0,0);
  el.innerHTML = `<div class="action-timeline">${open.map((d) => {
    const status = dofStatus(d);
    const termin = dofTerminInfo(d);
    const due = d.tarih ? new Date(d.tarih + 'T00:00:00') : null;
    const createdRaw = d.createdAt ? new Date(d.createdAt) : today;
    const start = Number.isFinite(createdRaw.getTime()) ? createdRaw : today;
    start.setHours(0,0,0,0);
    let percent = 18;
    if(due && Number.isFinite(due.getTime())) {
      const total = Math.max(1, Math.ceil((due - start) / 86400000));
      const passed = Math.max(0, Math.ceil((today - start) / 86400000));
      percent = Math.min(100, Math.max(10, Math.round((passed / total) * 100)));
    }
    const cls = termin.overdue ? 'danger' : (percent >= 80 ? 'warn' : '');
    const owner = d.sorumlu || d.bolum || 'Sorumlu atanmamış';
    return `<div class="action-timeline-row" onclick="openDofDetail(${dofList.findIndex(x => x.id === d.id)})" style="cursor:pointer">
      <div class="action-timeline-title">
        <strong>${escapeHTML(d.no || 'DÖF')}</strong>
        <span>${escapeHTML(owner)} · ${escapeHTML(d.urun !== '—' ? d.urun : d.kaynak)}</span>
      </div>
      <div class="action-timeline-track" title="${escapeHTML(termin.label)}">
        <div class="action-timeline-bar ${cls}" style="width:${percent}%"></div>
      </div>
      <div class="action-timeline-meta">
        <span class="action-timeline-date">${escapeHTML(d.tarih || 'Termin yok')}</span>
        <span class="badge ${dofStatusClass(status)}">${escapeHTML(status)}</span>
      </div>
    </div>`;
  }).join('')}</div>`;
}

function updateBadges() {
  normalizeDofList();
  const acik = dofList.filter(d => !DOF_FINAL_STATUSES.includes(dofStatus(d))).length;
  const kritik = stoklar.filter(s=>['Kritik','Tükendi'].includes(stokDurum(s).label)).length;
  const setText = (id, value) => { const el = document.getElementById(id); if(el) el.textContent = value; };
  setText('nb-acik', acik);
  setText('nb-sik', sikList.length);
  setText('nb-stok', kritik);
  updateDashboard();
}

function csvSafe(value) {
  const s = String(value ?? '');
  if(/[",\n;]/.test(s)) return `"${s.replace(/"/g,'""')}"`;
  return s;
}
function exportCSV() {
  if(!requirePermission('records:export', 'Kayıt dışa aktarma yetkisi Kalite Uzmanı, Kalite Müdürü, Firma Yöneticisi veya Platform Admin rolündedir. Platform Admin yalnızca dışa aktarma/görüntüleme yapabilir; DÖF kapatma veya değiştirme yapamaz.')) return;
  normalizeDofList();
  if(!dofList.length) { alert('Dışa aktarılacak kayıt yok.'); return; }
  const h = ['DÖF No','Tür','Kaynak','Ürün/Süreç','Bölüm','Termin','Termin Durumu','Durum','Kök Neden','Sorumlu','Onaylayan','Doğrulama','Kanıt Sayısı','Oluşturan','Son Güncelleme'].join(',');
  const rows = dofList.map(d => [d.no,d.tur,d.kaynak,d.urun,d.bolum,d.tarih,dofTerminInfo(d).label,dofStatus(d),d.kokneden,d.sorumlu,d.onay,d.dogrulama,(d.attachments||[]).length,d.createdByName || d.createdBy,formatDateTime(d.updatedAt)].map(csvSafe).join(','));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + [h,...rows].join('\n')], {type:'text/csv;charset=utf-8'}));
  a.download = 'dof_kayitlari_profesyonel.csv'; a.click();
}

function printDofReport(i) {
  if(!requirePermission('pdf:view', 'PDF rapor görüntüleme yetkiniz yok.')) return;
  normalizeDofList();
  const d = dofList[i];
  if(!d) return;
  const status = dofStatus(d);
  const termin = dofTerminInfo(d);
  const closure = dofClosureInfo(d);
  const risk = inferDofRisk(d);
  const nedenler = (Array.isArray(d.nedenler) ? d.nedenler : []).filter(Boolean);
  const attachments = Array.isArray(d.attachments) ? d.attachments : [];
  const audit = Array.isArray(d.auditTrail) ? d.auditTrail.slice().reverse() : [];
  const eff = d.effectiveness || {};
  const createdDate = formatDateTime(d.createdAt);
  const updatedDate = formatDateTime(d.updatedAt);
  const closedDate = closure?.closedAt ? formatDateTime(closure.closedAt) : '—';
  const reportDate = formatDateTime(new Date().toISOString());
  const docNo = 'QMS-FRM-DÖF-001';
  const revNo = '01';
  const releaseDate = '25.05.2026';
  const w = window.open('', '_blank');
  if(!w) { alert('PDF raporu için açılır pencereye izin verin.'); return; }
  const statusClass = status === 'Kapandı' ? 'ok' : (status === 'İptal Edildi' ? 'danger' : 'warn');
  const riskClass = risk.severity === 'Kritik' ? 'danger' : (risk.severity === 'Yüksek' ? 'warn' : 'info');
  const h = (x) => escapeHTML(x ?? '—');
  const nl = (x) => h(x || '—').replace(/\n/g, '<br>');
  const whyHtml = nedenler.length ? `<ol>${nedenler.map(n => `<li>${h(n)}</li>`).join('')}</ol>` : '<div class="empty">Kayıt yok</div>';
  const attachmentHtml = attachments.length ? `<table class="mini-table"><thead><tr><th>Dosya adı</th><th>Tür</th><th>Boyut</th><th>Ekleyen</th><th>Eklenme</th></tr></thead><tbody>${attachments.map(a => `<tr><td>${h(a.name)}</td><td>${h(a.type || 'Bilinmiyor')}</td><td>${h(formatFileSize(a.size))}</td><td>${h(a.uploadedBy || d.createdBy || '—')}</td><td>${h(formatDateTime(a.uploadedAt))}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Ek kanıt bulunmuyor.</div>';
  const auditHtml = audit.length ? `<table class="mini-table audit-table"><thead><tr><th>Tarih</th><th>İşlem</th><th>Not</th><th>Kullanıcı</th></tr></thead><tbody>${audit.map(a => `<tr><td>${h(formatDateTime(a.at))}</td><td>${h(a.action)}</td><td>${h(a.note || '—')}</td><td>${h(a.actor || '—')}<br><span>${h(a.actorEmail || '')}</span></td></tr>`).join('')}</tbody></table>` : '<div class="empty">İşlem geçmişi bulunmuyor.</div>';
  const closureNote = status === 'Kapandı'
    ? `Bu DÖF ${h(closedDate)} tarihinde kapatılmıştır. Termin sonucu: ${h(termin.label)}.`
    : status === 'İptal Edildi'
      ? `Bu DÖF iptal edilmiştir. İptal nedeni: ${h(d.cancelReason || '—')}`
      : `Bu DÖF henüz açık akıştadır. Termin durumu: ${h(termin.label)}.`;
  const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${h(d.no)} DÖF CAPA Raporu</title>
  <style>
    @page { size: A4 portrait; margin: 14mm 13mm 15mm; }
    * { box-sizing: border-box; }
    html, body { min-height: 100%; }
    body { font-family: Arial, Helvetica, sans-serif; color:#111827; background:#f3f4f6; margin:0; line-height:1.35; font-size:11.5px; }
    .print-actions { position:sticky; top:0; z-index:20; background:#111827; color:#fff; padding:10px 16px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 6px 18px rgba(0,0,0,.14); }
    .print-actions button { border:0; border-radius:8px; background:#b9ff3d; color:#111827; font-weight:800; padding:9px 14px; cursor:pointer; }
    .page { width:210mm; max-width:210mm; min-height:297mm; margin:16px auto; background:white; padding:13mm; box-shadow:0 12px 35px rgba(15,23,42,.16); overflow:hidden; }
    .doc-header { display:grid; grid-template-columns: 1.35fr .95fr; gap:12px; border:1.5px solid #111827; }
    .brand { padding:12px; border-right:1.5px solid #111827; }
    .brand h1 { margin:0 0 5px; font-size:21px; letter-spacing:.2px; }
    .brand p { margin:0; color:#4b5563; font-size:11px; }
    .doc-meta { display:grid; grid-template-columns:1fr 1fr; }
    .doc-meta div { padding:7px 8px; border-left:1px solid #d1d5db; border-bottom:1px solid #d1d5db; min-height:34px; }
    .doc-meta div:nth-child(odd) { border-left:0; }
    .label { display:block; color:#6b7280; font-size:8.5px; text-transform:uppercase; letter-spacing:.65px; margin-bottom:3px; }
    .value { font-weight:800; color:#111827; }
    .report-title { display:flex; justify-content:space-between; align-items:flex-start; gap:14px; margin:14px 0 10px; padding-bottom:9px; border-bottom:2px solid #111827; }
    .report-title h2 { margin:0; font-size:17px; }
    .report-title .sub { margin-top:3px; color:#4b5563; }
    .badge { display:inline-flex; align-items:center; border-radius:999px; padding:4px 9px; font-weight:900; font-size:10px; letter-spacing:.25px; border:1px solid #9ca3af; color:#111827; background:#f9fafb; }
    .badge.ok { background:#dcfce7; border-color:#86efac; color:#166534; }
    .badge.warn { background:#fff7ed; border-color:#fdba74; color:#9a3412; }
    .badge.danger { background:#fee2e2; border-color:#fca5a5; color:#991b1b; }
    .badge.info { background:#dbeafe; border-color:#93c5fd; color:#1e3a8a; }
    .grid { display:grid; grid-template-columns:repeat(4, 1fr); border-top:1px solid #d1d5db; border-left:1px solid #d1d5db; margin-bottom:10px; }
    .cell { min-height:48px; padding:8px; border-right:1px solid #d1d5db; border-bottom:1px solid #d1d5db; overflow-wrap:anywhere; }
    .cell.w2 { grid-column:span 2; }
    .cell.w4 { grid-column:span 4; }
    .section { margin-top:10px; break-inside: avoid; page-break-inside: avoid; }
    .section h3 { margin:0; background:#111827; color:#fff; padding:6px 8px; font-size:12px; letter-spacing:.2px; }
    .section-body { border:1px solid #d1d5db; border-top:0; padding:8px; min-height:34px; white-space:normal; overflow-wrap:anywhere; }
    .two-col { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
    .subbox { border:1px solid #e5e7eb; padding:7px; min-height:42px; }
    ol { margin:0; padding-left:18px; }
    li { margin:2px 0; }
    .mini-table { width:100%; border-collapse:collapse; table-layout:fixed; }
    .mini-table th { background:#f3f4f6; color:#374151; text-align:left; font-size:9px; text-transform:uppercase; letter-spacing:.35px; }
    .mini-table th, .mini-table td { border:1px solid #d1d5db; padding:6px; vertical-align:top; overflow-wrap:anywhere; }
    .mini-table td span { color:#6b7280; font-size:10px; }
    .audit-table th:nth-child(1), .audit-table td:nth-child(1) { width:22%; }
    .audit-table th:nth-child(2), .audit-table td:nth-child(2) { width:25%; }
    .empty { color:#6b7280; font-style:normal; }
    .approval { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:12px; break-inside: avoid; page-break-inside: avoid; }
    .signature { border:1px solid #111827; min-height:78px; padding:8px; display:flex; flex-direction:column; justify-content:space-between; }
    .signature .line { border-top:1px solid #9ca3af; padding-top:5px; color:#4b5563; }
    .footer { display:flex; justify-content:space-between; gap:12px; border-top:1px solid #d1d5db; margin-top:12px; padding-top:8px; color:#6b7280; font-size:9.5px; }
    .watermark { position:fixed; right:12mm; bottom:10mm; font-size:8px; color:#9ca3af; }
    @media print {
      body { background:white; font-size:10.8px; }
      .print-actions { display:none !important; }
      .page { width:auto; max-width:none; min-height:auto; margin:0; padding:0; box-shadow:none; }
      .section { break-inside: avoid; page-break-inside: avoid; }
      .watermark { position:fixed; }
      a[href]:after { content:""; }
    }
  </style></head><body>
  <div class="print-actions"><strong>${h(d.no)} DÖF / CAPA Raporu</strong><button onclick="window.print()">PDF olarak kaydet / Yazdır</button></div>
  <main class="page">
    <header class="doc-header">
      <div class="brand">
        <h1>QMS Pro</h1>
        <p>Düzeltici / Önleyici Faaliyet Raporu</p>
        <p>ISO 9001, HACCP ve gıda kalite yönetimi perspektifiyle hazırlanmıştır.</p>
      </div>
      <div class="doc-meta">
        <div><span class="label">Doküman No</span><span class="value">${docNo}</span></div>
        <div><span class="label">Revizyon</span><span class="value">${revNo}</span></div>
        <div><span class="label">Yayın Tarihi</span><span class="value">${releaseDate}</span></div>
        <div><span class="label">Sayfa</span><span class="value">1 / 1</span></div>
        <div><span class="label">Rapor Tarihi</span><span class="value">${h(reportDate)}</span></div>
        <div><span class="label">Kayıt Tipi</span><span class="value">DÖF / CAPA</span></div>
      </div>
    </header>

    <div class="report-title">
      <div>
        <h2>${h(d.no)} — DÖF / CAPA Raporu</h2>
        <div class="sub">Oluşturma: ${h(createdDate)} · Son güncelleme: ${h(updatedDate)}</div>
      </div>
      <span class="badge ${statusClass}">${h(status)}</span>
    </div>

    <section class="grid" aria-label="DÖF kimlik bilgileri">
      <div class="cell"><span class="label">DÖF No</span><span class="value">${h(d.no)}</span></div>
      <div class="cell"><span class="label">Tür</span><span class="value">${h(d.tur)}</span></div>
      <div class="cell"><span class="label">Durum</span><span class="badge ${statusClass}">${h(status)}</span></div>
      <div class="cell"><span class="label">Risk Seviyesi</span><span class="badge ${riskClass}">${h(risk.severity)}</span></div>
      <div class="cell"><span class="label">Termin</span><span class="value">${h(d.tarih || '—')}</span></div>
      <div class="cell"><span class="label">Termin / Kapanış Durumu</span><span class="value">${h(termin.label)}</span></div>
      <div class="cell"><span class="label">Kapanış Tarihi</span><span class="value">${h(closedDate)}</span></div>
      <div class="cell"><span class="label">Kaynak</span><span class="value">${h(d.kaynak)}</span></div>
      <div class="cell w2"><span class="label">Ürün / Süreç</span><span class="value">${h(d.urun)}</span></div>
      <div class="cell"><span class="label">Bölüm</span><span class="value">${h(d.bolum)}</span></div>
      <div class="cell"><span class="label">Uygunsuzluk Kaynağı</span><span class="value">${h(d.upkaynak || '—')}</span></div>
      <div class="cell"><span class="label">Gıda Güvenliği Etkisi</span><span class="value">${h(risk.foodSafety)}</span></div>
      <div class="cell"><span class="label">HACCP Etkisi</span><span class="value">${h(risk.haccp)}</span></div>
      <div class="cell"><span class="label">Sorumlu Kişi</span><span class="value">${h(d.sorumlu || '—')}</span></div>
      <div class="cell"><span class="label">Onaylayan</span><span class="value">${h(d.onay || '—')}</span></div>
    </section>

    <section class="section"><h3>1. Uygunsuzluk Açıklaması</h3><div class="section-body">${nl(d.aciklama)}</div></section>
    <section class="section"><h3>2. Anlık Düzeltme / Containment</h3><div class="section-body">${nl(d.duzeltme)}</div></section>
    <section class="section"><h3>3. 5 Neden Analizi</h3><div class="section-body">${whyHtml}</div></section>

    <section class="section"><h3>4. Kök Neden ve Düzeltici / Önleyici Faaliyet Planı</h3>
      <div class="section-body two-col">
        <div class="subbox"><span class="label">Kök Neden Sınıfı</span><div class="value">${h(d.kokneden || '—')}</div></div>
        <div class="subbox"><span class="label">Doğrulama Durumu</span><div class="value">${h(d.dogrulama || '—')}</div></div>
        <div class="subbox" style="grid-column:1 / -1"><span class="label">Planlanan Aksiyonlar</span><div>${nl(d.aksiyon)}</div></div>
      </div>
    </section>

    <section class="section"><h3>5. Etkinlik Kontrolü</h3>
      <div class="section-body grid" style="margin:0;border-top:1px solid #d1d5db">
        <div class="cell"><span class="label">Kontrol Tarihi</span><span class="value">${h(eff.dueDate || '—')}</span></div>
        <div class="cell"><span class="label">Kontrol Eden</span><span class="value">${h(eff.responsible || '—')}</span></div>
        <div class="cell"><span class="label">Kontrol Kaydı</span><span class="value">${h(eff.checkedAt ? formatDateTime(eff.checkedAt) : '—')}</span></div>
        <div class="cell"><span class="label">Sonuç</span><span class="value">${h(d.dogrulama || 'Beklemede')}</span></div>
        <div class="cell w4"><span class="label">Etkinlik Sonuç Notu</span><div>${nl(eff.result || 'Problem tekrarının izlenmesi ve etkinlik sonucunun kayıt altına alınması gerekir.')}</div></div>
      </div>
    </section>

    <section class="section"><h3>6. Kanıt / Ek Dosyalar</h3><div class="section-body">${attachmentHtml}</div></section>

    <section class="section"><h3>7. Kapanış ve Onay Özeti</h3>
      <div class="section-body two-col">
        <div class="subbox"><span class="label">Kapanış Durumu</span><div class="value">${closureNote}</div></div>
        <div class="subbox"><span class="label">Elektronik Kapanış Bilgisi</span><div>Kapatan: ${h(d.closedBy || '—')}<br>Kapanış: ${h(closedDate)}</div></div>
      </div>
    </section>

    <section class="section"><h3>8. Audit Trail / İşlem Geçmişi</h3><div class="section-body">${auditHtml}</div></section>

    <section class="approval">
      <div class="signature"><div><span class="label">Hazırlayan</span><strong>${h(d.createdByName || d.createdBy || '—')}</strong></div><div class="line">İmza / Tarih</div></div>
      <div class="signature"><div><span class="label">Sorumlu</span><strong>${h(d.sorumlu || '—')}</strong></div><div class="line">İmza / Tarih</div></div>
      <div class="signature"><div><span class="label">Onaylayan</span><strong>${h(d.onay || '—')}</strong></div><div class="line">İmza / Tarih</div></div>
    </section>

    <footer class="footer">
      <span>QMS Pro DÖF/CAPA raporu — kayıtlar audit trail ile izlenir.</span>
      <span>${docNo} · Rev.${revNo}</span>
    </footer>
  </main>
  <div class="watermark">QMS Pro · PDF çıktısı</div>
  </body></html>`;
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => {
    try { w.print(); } catch (err) { console.warn('PDF yazdırma penceresi otomatik açılamadı:', err); }
  }, 450);
}


// ── USER ROLE MANAGEMENT (LOCAL DEMO) ──
