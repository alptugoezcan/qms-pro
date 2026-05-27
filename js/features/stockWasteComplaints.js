// QMS Pro — Complaint, stock, waste and jar-breakage feature logic.

function saveSikayet() {
  const musteri = document.getElementById('s-musteri').value.trim();
  const konu = document.getElementById('s-konu').value.trim();
  if(!musteri || !konu) { showAlert('sik-alert','Müşteri ve konu zorunludur.','warn'); return; }
  sikList.push({
    no: sikList.length + 1,
    musteri, konu,
    kategori: document.getElementById('s-kategori').value,
    miktar: document.getElementById('s-miktar').value || '0',
    ay: document.getElementById('s-ay').value,
    mem: document.getElementById('s-mem').value,
    dof: document.getElementById('s-dof').value,
    detay: document.getElementById('s-detay').value
  });
  showAlert('sik-alert','Şikayet kaydedildi.','ok');
  ['s-musteri','s-konu','s-miktar','s-detay'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('sik-ai-out').innerHTML = '';
  renderSikayetPanel();
  updateBadges();
  saveState();
}

// ── STOK ──
function stokDurum(s) {
  const kalan = s.giren - s.kullanilan;
  if(kalan <= 0) return {label:'Tükendi', cls:'b-red', pct:0, color:'#ff5252'};
  if(s.min > 0 && kalan < s.min) return {label:'Kritik', cls:'b-red', pct:Math.min(100,Math.round(kalan/s.min*100)), color:'#ff5252'};
  if(s.min > 0 && kalan < s.min * 1.5) return {label:'Düşük', cls:'b-orange', pct:Math.min(100,Math.round(kalan/(s.min*2)*100)), color:'#ff9c3a'};
  return {label:'Normal', cls:'b-green', pct:Math.min(100, s.min>0?Math.round(kalan/(s.min*3)*100):75), color:'#3dddb4'};
}

function saveStok() {
  const ad = document.getElementById('sg-ad').value.trim();
  if(!ad) { showAlert('stok-alert','Ürün adı zorunludur.','warn'); return; }
  stoklar.push({
    ad,
    ozellik: document.getElementById('sg-ozellik').value,
    giren: parseFloat(document.getElementById('sg-giren').value) || 0,
    kullanilan: parseFloat(document.getElementById('sg-kullanilan').value) || 0,
    birim: document.getElementById('sg-birim').value,
    min: parseFloat(document.getElementById('sg-min').value) || 0
  });
  showAlert('stok-alert', `"${ad}" eklendi.`, 'ok');
  ['sg-ad','sg-ozellik','sg-giren','sg-kullanilan','sg-min'].forEach(id => document.getElementById(id).value = '');
  refreshStokSelect();
  renderStokTable();
  updateBadges();
  saveState();
  // ── Otomatik tedarikçi e-postası: yeni ürün kritik seviyedeyse ──
  const yeniStok = stoklar[stoklar.length - 1];
  const yeniDurum = stokDurum(yeniStok);
  if(yeniDurum.label === 'Kritik' || yeniDurum.label === 'Tükendi') {
    autoTedarikEmail(yeniStok, yeniDurum.label);
  }
}

async function autoTedarikEmail(stok, durum) {
  const kalan = stok.giren - stok.kullanilan;
  const alertEl = document.getElementById('stok-alert');
  alertEl.className = 'alert alert-warn';
  alertEl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px;flex-shrink:0"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/></svg>
    <strong>${stok.ad}</strong> ${durum} (${kalan.toLocaleString()} ${stok.birim} kaldı).
    <button class="btn btn-ghost btn-sm" style="margin-left:8px" onclick="showTedarikModal('${stok.ad}',${kalan},'${stok.birim}',${stok.min})">Tedarikçi E-postası Oluştur →</button>`;
  alertEl.style.display = 'flex';
}

async function showTedarikModal(ad, kalan, birim, min) {
  const existing = document.getElementById('tedarik-modal');
  if(existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay open';
  overlay.id = 'tedarik-modal';
  overlay.innerHTML = `<div class="modal">
    <div class="modal-title" style="margin-bottom:6px">Tedarikçi Sipariş E-postası</div>
    <div class="modal-sub">${ad} · Kalan: ${kalan.toLocaleString()} ${birim} · Min: ${min.toLocaleString()} ${birim}</div>
    <div id="tedarik-ai-out"><div class="ai-box"><div class="ai-thinking"><div class="dots"><span></span><span></span><span></span></div> E-posta taslağı hazırlanıyor...</div></div></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
      <button class="btn btn-ghost" onclick="document.getElementById('tedarik-modal').remove()">Kapat</button>
      <button class="btn btn-accent btn-sm" onclick="copyTedarik()">Kopyala</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);
  try {
    const prompt = `Bir gıda fabrikasının satınalma departmanı adına tedarikçiye profesyonel bir sipariş e-postası yaz.
Malzeme: ${ad} | Mevcut stok: ${kalan} ${birim} | Minimum seviye: ${min} ${birim}
Türkçe, resmi, kısa. Konu satırıyla birlikte yaz.`;
    const text = await aiGenerate(prompt, { feature: 'supplier-email', maxTokens: 1000 });
    document.getElementById('tedarik-ai-out').innerHTML = `<div class="ai-box"><pre id="tedarik-text" style="font-family:var(--font-body);font-size:13px;color:var(--text2);white-space:pre-wrap;line-height:1.7">${formatAIText(text)}</pre></div>`;
  } catch(e) {
    document.getElementById('tedarik-ai-out').innerHTML = `<div class="ai-box"><div style="color:var(--red);font-size:13px">Hata: ${typeof safeHTML === 'function' ? safeHTML(e.message) : e.message}</div></div>`;
  }
}

function copyTedarik() {
  const el = document.getElementById('tedarik-text');
  if(el) navigator.clipboard.writeText(el.textContent).then(() => alert('Kopyalandı!'));
}

function updateStok() {
  const idx = document.getElementById('sg-urun-sec').value;
  const miktar = parseFloat(document.getElementById('sg-miktar').value) || 0;
  const islem = document.getElementById('sg-islem').value;
  if(idx === '' || !miktar) { showAlert('stok-alert','Ürün ve miktar seçin.','warn'); return; }
  if(islem === 'giris') stoklar[idx].giren += miktar;
  else stoklar[idx].kullanilan += miktar;
  showAlert('stok-alert', `${stoklar[idx].ad} güncellendi.`, 'ok');
  document.getElementById('sg-miktar').value = '';
  renderStokTable();
  updateBadges();
  saveState();
}

function refreshStokSelect() {
  const sel = document.getElementById('sg-urun-sec');
  sel.innerHTML = '<option value="">— Seçin —</option>' + stoklar.map((s,i) => `<option value="${i}">${s.ad}</option>`).join('');
}

function renderStokTable() {
  const rows = document.getElementById('stok-rows');
  if(!rows) return;
  if(!stoklar.length) { rows.innerHTML = '<tr><td colspan="7" class="empty-row">Kayıt yok</td></tr>'; return; }
  rows.innerHTML = stoklar.map(s => {
    const d = stokDurum(s), kalan = s.giren - s.kullanilan;
    return `<tr>
      <td><strong>${s.ad}</strong>${s.ozellik ? `<br><span style="font-size:11px;color:var(--text3)">${s.ozellik}</span>` : ''}</td>
      <td>${s.giren.toLocaleString()}</td>
      <td>${s.kullanilan.toLocaleString()}</td>
      <td><div>${kalan.toLocaleString()} ${s.birim}</div><div class="stok-bar"><div class="stok-fill" style="width:${d.pct}%;background:${d.color}"></div></div></td>
      <td>${s.birim}</td>
      <td style="color:var(--text3)">${s.min > 0 ? s.min.toLocaleString() : '—'}</td>
      <td><span class="badge ${d.cls}">${d.label}</span></td>
    </tr>`;
  }).join('');

  // update metrics
  const durumlr = stoklar.map(s => stokDurum(s).label);
  document.getElementById('sm-toplam').textContent = stoklar.length;
  document.getElementById('sm-kritik').textContent = durumlr.filter(d => d === 'Kritik' || d === 'Tükendi').length;
  document.getElementById('sm-dusuk').textContent = durumlr.filter(d => d === 'Düşük').length;
  document.getElementById('sm-normal').textContent = durumlr.filter(d => d === 'Normal').length;
}

// ── FIRE ──
function saveFire() {
  const urun = document.getElementById('fr-urun').value.trim();
  const fire = parseFloat(document.getElementById('fr-fire').value) || 0;
  if(!urun || !fire) { showAlert('fire-alert','Ürün ve fire miktarı zorunludur.','warn'); return; }
  fireler.push({
    urun, fire,
    hat: document.getElementById('fr-hat').value,
    islem: parseFloat(document.getElementById('fr-islem').value) || 0,
    operator: document.getElementById('fr-operator').value || '—',
    tarih: document.getElementById('fr-tarih').value,
    aciklama: document.getElementById('fr-aciklama').value
  });
  showAlert('fire-alert','Fire kaydedildi.','ok');
  ['fr-urun','fr-fire','fr-islem','fr-operator','fr-aciklama'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('fr-tarih').value = new Date().toISOString().split('T')[0];
  renderFireAnaliz();
  updateBadges();
  saveState();
  // ── Otomatik DÖF uyarısı: fire oranı %5 geçerse ──
  const yeniKayit = fireler[fireler.length - 1];
  if(yeniKayit.islem > 0) {
    const oran = yeniKayit.fire / yeniKayit.islem * 100;
    if(oran >= 5) autoFireDOF(yeniKayit, oran);
  }
}

async function autoFireDOF(kayit, oran) {
  const div = document.getElementById('fire-ai-out');
  div.innerHTML = `<div class="ai-box" style="border-color:rgba(255,82,82,.3)">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
      <svg viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2" style="width:16px;height:16px;flex-shrink:0"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      <span style="color:var(--red);font-family:var(--font-mono);font-size:11px;text-transform:uppercase;letter-spacing:1px">Otomatik Uyarı — Fire oranı %${oran.toFixed(1)} (eşik: %5)</span>
    </div>
    <div style="color:var(--text2);font-size:13px;margin-bottom:12px"><strong style="color:var(--text)">${kayit.urun} / ${kayit.hat}</strong> için fire oranı kritik seviyede. DÖF açılması önerilir.</div>
    <div class="ai-thinking"><div class="dots"><span></span><span></span><span></span></div> <span style="font-size:12px">AI DÖF önerisi hazırlanıyor...</span></div>
  </div>`;

  if(!isAIConfigured()) {
    div.innerHTML = `<div class="ai-box" style="border-color:rgba(255,82,82,.3)">
      <div style="color:var(--red);font-size:13px">⚠ Fire oranı %${oran.toFixed(1)} — DÖF açılması önerilir. AI proxy ayarlayarak otomatik öneri alabilirsiniz.</div>
      <div style="margin-top:10px"><button class="btn btn-ghost btn-sm" onclick="showPanel('dof',null)">DÖF Formuna Git →</button></div>
    </div>`;
    return;
  }

  try {
    const prompt = `Gıda kalite mühendisi olarak şu fire kaydı için kısa bir DÖF özeti hazırla:
Ürün: ${kayit.urun} | Hat: ${kayit.hat} | Fire: ${kayit.fire}kg | İşlenen: ${kayit.islem}kg | Oran: %${oran.toFixed(1)}
Şunları ver: 1 cümle kök neden tahmini, 2 acil aksiyon, DÖF önceliği (Yüksek/Orta). Türkçe, kısa.`;
    const text = await aiGenerate(prompt, { feature: 'auto-fire-dof', maxTokens: 1000 });
    div.innerHTML = `<div class="ai-box" style="border-color:rgba(255,82,82,.3)">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--red)" stroke-width="2" style="width:16px;height:16px;flex-shrink:0"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>
        <span style="color:var(--red);font-family:var(--font-mono);font-size:11px;text-transform:uppercase;letter-spacing:1px">Otomatik DÖF Önerisi — %${oran.toFixed(1)} fire oranı</span>
      </div>
      <div class="ai-result">${formatAIText(text)}</div>
      <div style="margin-top:12px"><button class="btn btn-accent btn-sm" onclick="prefillDOFFromFire('${kayit.urun}','${kayit.hat}',${oran.toFixed(1)})">DÖF Formunu Ön Doldur →</button></div>
    </div>`;
  } catch(e) {
    div.innerHTML = `<div class="ai-box"><div style="color:var(--red);font-size:13px">Hata: ${typeof safeHTML === 'function' ? safeHTML(e.message) : e.message}</div></div>`;
  }
}

function prefillDOFFromFire(urun, hat, oran) {
  document.getElementById('f-urun').value = urun;
  document.getElementById('f-aciklama').value = `${urun} ürününde ${hat} hattında fire oranı %${oran} olarak tespit edildi. Kabul edilebilir sınır (%5) aşıldı.`;
  document.getElementById('f-kaynak').value = 'İç Tetkik';
  document.getElementById('f-upkaynak').value = 'Son Ürün';
  showPanel('dof', null);
  document.querySelectorAll('.nav-item').forEach(n => {
    if(n.getAttribute('onclick') && n.getAttribute('onclick').includes("'dof'")) { n.classList.add('active'); }
    else n.classList.remove('active');
  });
}

function renderFireAnaliz() {
  const toplam = fireler.length;
  const topFire = fireler.reduce((a,b) => a+b.fire, 0);
  const oranlar = fireler.filter(f => f.islem > 0).map(f => f.fire/f.islem*100);
  const ortOran = oranlar.length ? oranlar.reduce((a,b) => a+b, 0) / oranlar.length : 0;
  const enFazla = fireler.length ? fireler.reduce((a,b) => a.fire > b.fire ? a : b) : null;

  document.getElementById('fm-toplam').textContent = toplam;
  document.getElementById('fm-fire').textContent = Math.round(topFire).toLocaleString() + ' kg';
  document.getElementById('fm-oran').textContent = '%' + ortOran.toFixed(1);
  document.getElementById('fm-en-fazla').textContent = enFazla ? enFazla.urun : '—';

  const fireRows = document.getElementById('fire-rows');
  if(!fireler.length) { fireRows.innerHTML = '<tr><td colspan="7" class="empty-row">Henüz kayıt yok</td></tr>'; }
  else fireRows.innerHTML = fireler.slice().reverse().map(f => {
    const oran = f.islem > 0 ? (f.fire/f.islem*100).toFixed(1) : null;
    const oranNum = parseFloat(oran);
    const cls = !oran ? '' : oranNum > 5 ? 'b-red' : oranNum > 2 ? 'b-orange' : 'b-green';
    return `<tr><td><strong>${f.urun}</strong></td><td>${f.hat}</td><td>${Math.round(f.fire).toLocaleString()}</td>
      <td>${Math.round(f.islem).toLocaleString()}</td>
      <td>${oran ? `<span class="badge ${cls}">%${oran}</span>` : '—'}</td>
      <td style="color:var(--text3)">${f.operator}</td><td style="color:var(--text3)">${f.tarih}</td></tr>`;
  }).join('');

  // charts
  const hatMap = {};
  fireler.forEach(f => hatMap[f.hat] = (hatMap[f.hat]||0) + f.fire);
  const hatLabels = Object.keys(hatMap);
  const hatData = hatLabels.map(k => Math.round(hatMap[k]));

  const urunMap = {};
  fireler.forEach(f => urunMap[f.urun] = (urunMap[f.urun]||0) + f.fire);
  const urunLabels = Object.keys(urunMap).slice(0,8);
  const urunData = urunLabels.map(k => Math.round(urunMap[k]));

  const colors = ['#c8f04d','#3dddb4','#4da6ff','#ff9c3a','#ff5252','#a78bfa','#f472b6','#fbbf24'];

  if(charts.fireHat) charts.fireHat.destroy();
  if(hatLabels.length) {
    charts.fireHat = new Chart(document.getElementById('fireHatChart'), {
      type:'bar',
      data:{labels:hatLabels,datasets:[{data:hatData,backgroundColor:colors.slice(0,hatLabels.length),borderWidth:0,borderRadius:4}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},
        scales:{x:{ticks:{color:'#5a5a58'},grid:{color:'rgba(255,255,255,0.04)'}},
          y:{ticks:{color:'#5a5a58'},grid:{color:'rgba(255,255,255,0.04)'}}}}
    });
  }

  if(charts.fireUrun) charts.fireUrun.destroy();
  if(urunLabels.length) {
    charts.fireUrun = new Chart(document.getElementById('fireUrunChart'), {
      type:'doughnut',
      data:{labels:urunLabels,datasets:[{data:urunData,backgroundColor:colors.slice(0,urunLabels.length),borderWidth:2,borderColor:'#161719'}]},
      options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},
        cutout:'65%'}
    });
  }
}

// ── KAVANOZ ──
function saveKavanoz() {
  const urun = document.getElementById('kv-urun').value.trim();
  const kirilan = parseInt(document.getElementById('kv-kirilan').value) || 0;
  if(!urun || !kirilan) { showAlert('kav-alert','Ürün ve kırılan miktar zorunludur.','warn'); return; }
  kavlar.push({
    urun, kirilan,
    cins: document.getElementById('kv-cins').value,
    islem: parseInt(document.getElementById('kv-islem').value) || 0,
    yer: document.getElementById('kv-yer').value,
    tarih: document.getElementById('kv-tarih').value
  });
  showAlert('kav-alert','Kavanoz kırılma kaydı eklendi.','ok');
  ['kv-urun','kv-islem','kv-kirilan'].forEach(id => document.getElementById(id).value = '');
  renderKavAnaliz();
  updateBadges();
  saveState();
  // ── Patern tespiti: aynı noktada 3+ kırılma ──
  const yeniYer = kavlar[kavlar.length - 1].yer;
  const ayniYer = kavlar.filter(k => k.yer === yeniYer);
  if(ayniYer.length >= 3) autoKavPatern(yeniYer, ayniYer);
}

async function autoKavPatern(yer, kayitlar) {
  const topKirilan = kayitlar.reduce((a,b) => a+b.kirilan, 0);
  const alertEl = document.getElementById('kav-alert');
  alertEl.className = 'alert alert-warn';
  alertEl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px;flex-shrink:0"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>
    <strong>Tekrarlayan Kırılma:</strong> "${yer}" — ${kayitlar.length} kayıt / ${topKirilan} adet.
    <button class="btn btn-ghost btn-sm" style="margin-left:8px" onclick="showKavPaternAI('${yer.replace(/'/g,"\\'")}',${kayitlar.length},${topKirilan})">AI Analizi →</button>`;
  alertEl.style.display = 'flex';
}

async function showKavPaternAI(yer, kayitSayisi, topKirilan) {
  const existing = document.getElementById('kav-patern-modal');
  if(existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay open';
  overlay.id = 'kav-patern-modal';
  overlay.innerHTML = `<div class="modal">
    <div class="modal-title" style="margin-bottom:6px">Kavanoz Kırılma Patern Analizi</div>
    <div class="modal-sub">"${yer}" · ${kayitSayisi} kayıt · Toplam ${topKirilan} adet kırılma</div>
    <div id="kav-patern-out"><div class="ai-box"><div class="ai-thinking"><div class="dots"><span></span><span></span><span></span></div> Patern analiz ediliyor...</div></div></div>
    <div style="display:flex;justify-content:flex-end;margin-top:16px">
      <button class="btn btn-ghost" onclick="document.getElementById('kav-patern-modal').remove()">Kapat</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);
  try {
    const prompt = `Gıda fabrikasında tekrarlayan kavanoz kırılma patern analizi:

Kırılma noktası: ${yer}
Tekrar sayısı: ${kayitSayisi}
Toplam kırılan: ${topKirilan} adet

Olası sebepler, teknik önlemler, DÖF açılmalı mı? Türkçe, kısa ve pratik.`;
    const text = await aiGenerate(prompt, { feature: 'jar-breakage-pattern', maxTokens: 1000 });
    document.getElementById('kav-patern-out').innerHTML = `<div class="ai-box"><div class="ai-result">${formatAIText(text)}</div></div>`;
  } catch(e) {
    document.getElementById('kav-patern-out').innerHTML = `<div class="ai-box"><div style="color:var(--red);font-size:13px">Hata: ${typeof safeHTML === 'function' ? safeHTML(e.message) : e.message}</div></div>`;
  }
}

function renderKavAnaliz() {
  const rows = document.getElementById('kav-rows');
  if(!kavlar.length) { rows.innerHTML = '<tr><td colspan="6" class="empty-row">Kayıt yok</td></tr>'; }
  else rows.innerHTML = kavlar.slice().reverse().map(k => {
    const ppm = k.islem > 0 ? Math.round(k.kirilan/k.islem*1000000) : null;
    const cls = !ppm ? '' : ppm > 500 ? 'b-red' : ppm > 200 ? 'b-orange' : 'b-green';
    return `<tr><td><strong>${k.urun}</strong></td><td style="color:var(--text3)">${k.cins}</td>
      <td>${k.islem.toLocaleString()}</td><td>${k.kirilan}</td>
      <td>${ppm !== null ? `<span class="badge ${cls}">${ppm}</span>` : '—'}</td>
      <td style="font-size:12px;color:var(--text3)">${k.yer}</td></tr>`;
  }).join('');

  const yerMap = {};
  kavlar.forEach(k => yerMap[k.yer] = (yerMap[k.yer]||0) + k.kirilan);
  const labels = Object.keys(yerMap).map(l => l.length > 28 ? l.slice(0,28)+'…' : l);
  const data = Object.values(yerMap);
  const colors = ['#c8f04d','#3dddb4','#4da6ff','#ff9c3a','#ff5252','#a78bfa','#f472b6','#fbbf24','#34d399'];

  if(charts.kavYer) charts.kavYer.destroy();
  if(labels.length) {
    charts.kavYer = new Chart(document.getElementById('kavYerChart'), {
      type:'bar',
      data:{labels,datasets:[{data,backgroundColor:colors.slice(0,labels.length),borderWidth:0,borderRadius:4}]},
      options:{indexAxis:'y',responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},
        scales:{x:{ticks:{color:'#5a5a58'},grid:{color:'rgba(255,255,255,0.04)'}},
          y:{ticks:{color:'#9a9a96',font:{size:11}},grid:{display:false}}}}
    });
  }
}

// ── ŞİKAYET LİSTESİ & DETAY ──
function sikayetRowsHTML() {
  if(!sikList.length) return '<tr><td colspan="9" class="empty-row">Şikayet kaydı yok</td></tr>';
  return sikList.map((s, i) => `<tr>
    <td style="color:var(--text3)">${escapeHTML(s.no)}</td>
    <td><strong>${escapeHTML(s.musteri)}</strong></td>
    <td><span class="badge b-orange">${escapeHTML(s.kategori)}</span></td>
    <td>${escapeHTML(s.konu)}</td>
    <td style="color:var(--text3)">${escapeHTML(s.miktar)} ton</td>
    <td style="color:var(--text3)">${escapeHTML(s.ay)}</td>
    <td><span class="badge ${s.mem==='Sağlandı'?'b-green':'b-orange'}">${escapeHTML(s.mem)}</span></td>
    <td><span class="badge ${s.dof==='Evet'?'b-accent':'b-red'}">${escapeHTML(s.dof)}</span></td>
    <td><button class="btn btn-ghost btn-sm" onclick="viewSikayet(${i})">Detay</button></td>
  </tr>`).join('');
}

function renderSikayetPanel() {
  const rows = document.getElementById('sik-panel-rows');
  if(rows) rows.innerHTML = sikayetRowsHTML();
}

function viewSikayet(i) {
  const s = sikList[i];
  if(!s) return;
  const existing = document.getElementById('sikayet-detail-modal');
  if(existing) existing.remove();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay open';
  overlay.id = 'sikayet-detail-modal';
  overlay.innerHTML = `<div class="modal">
    <div class="modal-title" style="margin-bottom:6px">Şikayet #${escapeHTML(s.no)} Detayı</div>
    <div class="modal-sub">${escapeHTML(s.musteri)} · ${escapeHTML(s.ay)} · Kategori ${escapeHTML(s.kategori)}</div>
    <div class="detail-grid">
      <div><span>Konu</span><strong>${escapeHTML(s.konu)}</strong></div>
      <div><span>Etkilenen miktar</span><strong>${escapeHTML(s.miktar)} ton</strong></div>
      <div><span>Memnuniyet</span><strong>${escapeHTML(s.mem)}</strong></div>
      <div><span>DÖF</span><strong>${escapeHTML(s.dof)}</strong></div>
    </div>
    <div class="ai-box" style="margin-top:14px">
      <div class="ai-section">Şikayet Açıklaması</div>
      <div class="ai-result">${escapeHTML(s.detay || 'Detay girilmemiş.')}</div>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">
      <button class="btn btn-ghost" onclick="document.getElementById('sikayet-detail-modal').remove()">Kapat</button>
      <button class="btn btn-accent" onclick="prefillDOFFromSikayet(${i})">DÖF Formuna Aktar</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);
}

function prefillDOFFromSikayet(i) {
  const s = sikList[i];
  if(!s) return;
  const modal = document.getElementById('sikayet-detail-modal');
  if(modal) modal.remove();
  document.getElementById('f-kaynak').value = 'Müşteri Şikayetleri';
  document.getElementById('f-upkaynak').value = 'Son Ürün';
  document.getElementById('f-bolum').value = 'Kalite';
  document.getElementById('f-urun').value = s.konu || '';
  document.getElementById('f-aciklama').value = `${s.musteri} müşterisinden ${s.ay} ayında gelen şikayet: ${s.konu}. Etkilenen miktar: ${s.miktar} ton. Detay: ${s.detay || 'Belirtilmedi.'}`;
  showPanel('dof', null);
}

// ── KAYITLAR ──


// ── DASHBOARD ──


// ── EXPORT ──

function exportFireCSV() {
  if(!fireler.length) { alert('Fire kaydı yok.'); return; }
  const h = 'Ürün,Hat,Fire(kg),İşlenen(kg),Oran(%),Operatör,Tarih';
  const rows = fireler.map(f => [f.urun,f.hat,f.fire,f.islem,f.islem>0?(f.fire/f.islem*100).toFixed(1):'',f.operator,f.tarih].join(','));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + [h,...rows].join('\n')], {type:'text/csv;charset=utf-8'}));
  a.download = 'fire_kayitlari.csv'; a.click();
}
