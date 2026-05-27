
// QMS Pro — KPI analytics module
// Adds date/department filters, trend chart, closure time, overdue ratio and recurrence indicators.

(function(){
  function esc(v){
    try { return typeof escapeHTML === 'function' ? escapeHTML(v) : String(v ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
    catch(e){ return String(v ?? ''); }
  }
  function arr(name){
    try { return Array.isArray(eval(name)) ? eval(name) : []; } catch(e) { return []; }
  }
  function dateValue(obj){
    const raw = obj?.date || obj?.tarih || obj?.createdAt || obj?.tarihOlustur || obj?.requestedAt || obj?.updatedAt;
    if(!raw) return '';
    const d = new Date(raw);
    if(!Number.isNaN(d.getTime())) return d.toISOString().slice(0,10);
    return String(raw).slice(0,10);
  }
  function inRange(obj, from, to){
    const d = dateValue(obj);
    if(!d) return true;
    if(from && d < from) return false;
    if(to && d > to) return false;
    return true;
  }
  function deptOf(obj){
    return obj?.bolum || obj?.department || obj?.dept || 'Belirtilmedi';
  }
  function currentFilters(){
    return {
      from: document.getElementById('kpi-date-from')?.value || '',
      to: document.getElementById('kpi-date-to')?.value || '',
      dept: document.getElementById('kpi-dept-filter')?.value || '',
      view: document.getElementById('kpi-view-filter')?.value || 'all'
    };
  }
  function applyDept(list, dept){
    if(!dept) return list;
    return list.filter(x => deptOf(x) === dept || x.bolum === dept || x.department === dept);
  }
  function monthKey(obj){
    const d = dateValue(obj);
    return d ? d.slice(0,7) : 'Tarihsiz';
  }
  function statusOfDof(d){
    try { return typeof dofStatus === 'function' ? dofStatus(d) : (d.status || d.durum || 'Açık'); }
    catch(e){ return d.status || d.durum || 'Açık'; }
  }
  function daysBetween(a,b){
    const da = new Date(String(a).slice(0,10) + 'T00:00:00');
    const db = new Date(String(b).slice(0,10) + 'T00:00:00');
    if(Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return null;
    return Math.round((db - da) / 86400000);
  }
  function populateDeptFilter(dofs, audits){
    const select = document.getElementById('kpi-dept-filter');
    if(!select) return;
    const current = select.value;
    const values = Array.from(new Set([...dofs.map(deptOf), ...audits.map(deptOf)].filter(Boolean))).sort();
    select.innerHTML = `<option value="">Tüm Bölümler</option>` + values.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
    if(values.includes(current)) select.value = current;
  }
  function renderBarList(el, entries, emptyText){
    if(!el) return;
    if(!entries.length) {
      el.innerHTML = `<div class="empty-row">${esc(emptyText || 'Veri yok')}</div>`;
      return;
    }
    const max = Math.max(...entries.map(x=>x[1]), 1);
    el.innerHTML = '<div class="bar-wrap">' + entries.map(([k,v]) => `<div class="bar-row"><div class="bar-label">${esc(k)}</div><div class="bar-bg"><div class="bar-fill" style="width:${Math.max(8, Math.round(v/max*100))}%"></div></div><div class="bar-val">${v}</div></div>`).join('') + '</div>';
  }
  function renderTrendChart(months, dofCounts, complaintCounts, qcCounts){
    const canvas = document.getElementById('kpi-trend-chart');
    if(!canvas || typeof Chart === 'undefined') return;
    try { if(window.__qmsKpiTrendChart) window.__qmsKpiTrendChart.destroy(); } catch(e) {}
    window.__qmsKpiTrendChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels: months,
        datasets: [
          { label: 'DÖF', data: dofCounts, tension: .35 },
          { label: 'Şikayet', data: complaintCounts, tension: .35 },
          { label: 'KK Uygunsuz', data: qcCounts, tension: .35 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#c9d4e4' } } },
        scales: {
          x: { ticks: { color: '#93a4b8' }, grid: { color: 'rgba(255,255,255,.06)' } },
          y: { beginAtZero: true, ticks: { color: '#93a4b8', precision: 0 }, grid: { color: 'rgba(255,255,255,.06)' } }
        }
      }
    });
  }

  window.renderKpiPanel = function(){
    const m = document.getElementById('kpi-metrics');
    if(!m) return;

    const filters = currentFilters();
    let dofs = arr('dofList').filter(x => inRange(x, filters.from, filters.to));
    let complaints = arr('sikList').filter(x => inRange(x, filters.from, filters.to));
    let qc = arr('qcRecords').filter(x => inRange(x, filters.from, filters.to));
    let audits = arr('auditRecords').filter(x => inRange(x, filters.from, filters.to));
    let docs = arr('documentRecords');
    let imps = arr('improvementRecords').filter(x => inRange(x, filters.from, filters.to));

    populateDeptFilter(dofs, audits);
    dofs = applyDept(dofs, filters.dept);
    audits = applyDept(audits, filters.dept);

    const openDof = dofs.filter(d => !['Kapandı','İptal Edildi'].includes(statusOfDof(d))).length;
    const qcBad = qc.filter(q => ['Uygunsuz','Tekrar Kontrol'].includes(q.decision)).length;
    const auditOpen = audits.filter(a => !['Kapandı','DÖF Kapandı','Tamamlandı'].includes(a.status)).length;
    const docsReview = docs.filter(d => d.status === 'Revizyon Bekliyor').length;
    const impOpen = imps.filter(i => !['Tamamlandı','Kapandı'].includes(i.status)).length;

    const closed = dofs.filter(d => ['Kapandı'].includes(statusOfDof(d)));
    const closureDays = closed.map(d => daysBetween(d.createdAt || d.tarih || d.tarihOlustur, d.closedAt || d.kapanis || d.updatedAt || d.termin)).filter(v => typeof v === 'number' && v >= 0);
    const avgClosure = closureDays.length ? Math.round(closureDays.reduce((a,b)=>a+b,0) / closureDays.length) : 0;

    const today = new Date().toISOString().slice(0,10);
    const dueDofs = dofs.filter(d => !['Kapandı','İptal Edildi'].includes(statusOfDof(d)) && (d.termin || d.due_date || d.dueDate));
    const overdue = dueDofs.filter(d => String(d.termin || d.due_date || d.dueDate).slice(0,10) < today).length;
    const overdueRate = dueDofs.length ? Math.round(overdue / dueDofs.length * 100) : 0;

    const rootCauseBuckets = {};
    dofs.forEach(d => {
      const key = (d.kokneden || d.rootCause || d.kaynak || 'Belirtilmedi').toString().slice(0, 46);
      rootCauseBuckets[key] = (rootCauseBuckets[key] || 0) + 1;
    });
    const repeatCount = Object.values(rootCauseBuckets).filter(v => v > 1).reduce((a,b)=>a+b,0);
    const repeatRate = dofs.length ? Math.round(repeatCount / dofs.length * 100) : 0;

    m.innerHTML = `
      <div class="metric"><div class="metric-val">${openDof}</div><div class="metric-label">Açık DÖF</div></div>
      <div class="metric"><div class="metric-val" style="color:var(--orange)">${complaints.length}</div><div class="metric-label">Şikayet</div></div>
      <div class="metric"><div class="metric-val" style="color:var(--red)">${qcBad}</div><div class="metric-label">KK Uygunsuz</div></div>
      <div class="metric"><div class="metric-val">${auditOpen}</div><div class="metric-label">Açık Tetkik</div></div>
      <div class="metric"><div class="metric-val">${avgClosure}</div><div class="metric-label">Ort. Kapanış Günü</div></div>
      <div class="metric"><div class="metric-val" style="color:var(--red)">${overdueRate}%</div><div class="metric-label">Geciken Aksiyon</div></div>
      <div class="metric"><div class="metric-val">${repeatRate}%</div><div class="metric-label">Tekrarlayan Uygunsuzluk</div></div>
      <div class="metric"><div class="metric-val" style="color:var(--teal)">${impOpen}</div><div class="metric-label">Açık CIP/Eğitim</div></div>`;

    const src = {};
    dofs.forEach(d => src[d.kaynak || 'Diğer'] = (src[d.kaynak || 'Diğer'] || 0) + 1);
    renderBarList(document.getElementById('kpi-pareto'), Object.entries(src).sort((a,b)=>b[1]-a[1]), 'DÖF verisi yok');

    const dept = {};
    [...dofs, ...audits].forEach(x => dept[deptOf(x)] = (dept[deptOf(x)] || 0) + 1);
    renderBarList(document.getElementById('kpi-dept-breakdown'), Object.entries(dept).sort((a,b)=>b[1]-a[1]), 'Bölüm bazlı veri yok');

    const months = Array.from(new Set([...dofs, ...complaints, ...qc].map(monthKey))).filter(Boolean).sort().slice(-8);
    const countByMonth = (list, predicate = () => true) => months.map(mon => list.filter(x => monthKey(x) === mon && predicate(x)).length);
    renderTrendChart(months, countByMonth(dofs), countByMonth(complaints), countByMonth(qc, q => ['Uygunsuz','Tekrar Kontrol'].includes(q.decision)));

    const actions = document.getElementById('kpi-actions');
    if(actions) {
      const list = [];
      if(qcBad) list.push(`${qcBad} KK kaydı uygunsuz/tekrar kontrol istiyor.`);
      if(auditOpen) list.push(`${auditOpen} tetkik bulgusu açık durumda.`);
      if(docsReview) list.push(`${docsReview} doküman revizyon bekliyor.`);
      if(overdue) list.push(`${overdue} DÖF/aksiyon termin gecikmesinde.`);
      if(repeatRate >= 20) list.push(`Tekrarlayan uygunsuzluk oranı %${repeatRate}; Pareto/kök neden incelemesi önerilir.`);
      if(impOpen) list.push(`${impOpen} eğitim/iyileştirme aksiyonu açık.`);
      actions.innerHTML = list.length ? list.map(x=>`<div class="dof-item"><div class="dof-no">Aksiyon</div><div class="dof-info"><div>${esc(x)}</div><span>Kalite yönetim takibi önerilir</span></div></div>`).join('') : '<div class="empty-row">Kritik aksiyon görünmüyor ✓</div>';
    }

    const sum = document.getElementById('kpi-summary');
    if(sum) {
      sum.innerHTML = `Seçili filtrede ${dofs.length} DÖF, ${complaints.length} şikayet, ${qc.length} KK kaydı, ${audits.length} tetkik bulgusu ve ${imps.length} eğitim/iyileştirme kaydı izlendi. Ortalama DÖF kapanış süresi ${avgClosure || '—'} gün; geciken aksiyon oranı %${overdueRate}; tekrarlayan uygunsuzluk oranı %${repeatRate}.`;
    }
  };

  setTimeout(() => {
    try { if(typeof renderKpiPanel === 'function') renderKpiPanel(); } catch(e) {}
  }, 120);
})();
