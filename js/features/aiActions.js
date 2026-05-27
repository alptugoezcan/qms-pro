// QMS Pro — AI-assisted quality workflow actions.

async function aiNeden() {
  const aciklama = document.getElementById('f-aciklama').value.trim();
  const urun = document.getElementById('f-urun').value.trim();
  if(!aciklama) { alert('Önce uygunsuzluk açıklaması girin.'); return; }
  const prompt = `Sen bir gıda kalite mühendisisin. ISO 9001 ve FSSC 22000 standartları çerçevesinde aşağıdaki uygunsuzluk için 5 Neden analizi yap.

Ürün/Süreç: ${urun || 'belirtilmedi'}
Uygunsuzluk: ${aciklama}

SADECE şu formatta yanıt ver, başka hiçbir şey yazma:
NEDEN1: ...
NEDEN2: ...
NEDEN3: ...
NEDEN4: ...
NEDEN5: ...
KOK_NEDEN: ...
KOK_SINIF: (Ekipman/Malzeme/Ortam/Ölçüm/Metot/İnsan)`;

  await callAI(prompt, 'neden-ai-out', (text) => {
    const lines = text.split('\n').filter(l => l.trim());
    const nedenler = [];
    let kok = '', sinif = '';
    lines.forEach(l => {
      const m = l.match(/^NEDEN(\d):\s*(.+)/);
      if(m) nedenler[parseInt(m[1])-1] = m[2].trim();
      const mk = l.match(/^KOK_NEDEN:\s*(.+)/);
      if(mk) kok = mk[1].trim();
      const ms = l.match(/^KOK_SINIF:\s*(.+)/);
      if(ms) sinif = ms[1].trim();
    });
    // fill inputs
    document.querySelectorAll('.neden-input').forEach((inp, i) => {
      if(nedenler[i]) inp.value = nedenler[i];
    });
    // set kök neden sınıfı
    if(sinif) {
      const sel = document.getElementById('f-kokneden');
      [...sel.options].forEach(o => { if(o.value === sinif || o.text === sinif) sel.value = o.value; });
    }
    return `<div class="ai-box"><div style="font-family:var(--font-mono);font-size:10px;color:var(--accent);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">AI analizi tamamlandı — formlar dolduruldu</div><div style="font-size:12px;color:var(--text2)">Kök neden: <strong style="color:var(--text)">${kok}</strong> · Sınıf: <span class="badge b-accent">${sinif}</span></div></div>`;
  });
}

// ── AI: AKSİYON ──
async function aiAksiyon() {
  const aciklama = document.getElementById('f-aciklama').value.trim();
  const nedenler = [...document.querySelectorAll('.neden-input')].map(i => i.value).filter(Boolean).join(' → ');
  if(!aciklama) { alert('Önce uygunsuzluk açıklaması girin.'); return; }
  const prompt = `Gıda kalite mühendisi olarak aşağıdaki uygunsuzluk için 3 somut düzeltici/önleyici faaliyet öner. ISO 9001 ve HACCP prensiplerine uygun olsun. Her öneriyi 5W2H mantığıyla kurgula: Kim, Ne, Nerede, Ne zaman, Neden, Nasıl, Ne kadar/kaynak.

Uygunsuzluk: ${aciklama}
Kök neden zinciri: ${nedenler || 'belirtilmedi'}

Kısa, uygulanabilir maddeler halinde yaz. Her madde şu bilgileri içersin: KİM, NE YAPACAK, NEREDE, NE ZAMANA KADAR, NASIL, BAŞARI KRİTERİ.`;

  await callAI(prompt, 'aksiyon-ai-out', (text) => {
    document.getElementById('f-aksiyon').value = text.replace(/\*\*/g, '');
    return `<div class="ai-box"><div style="font-family:var(--font-mono);font-size:10px;color:var(--accent);text-transform:uppercase;letter-spacing:1px">AI aksiyonları forma eklendi</div></div>`;
  });
}

// ── AI: ŞİKAYET YANITI ──
async function aiSikayet() {
  const musteri = document.getElementById('s-musteri').value.trim();
  const konu = document.getElementById('s-konu').value.trim();
  const detay = document.getElementById('s-detay').value.trim();
  const kategori = document.getElementById('s-kategori').value;
  if(!musteri || !konu) { alert('Müşteri adı ve şikayet konusu gerekli.'); return; }
  const prompt = `Bir gıda şirketinin kalite müdürü olarak, aşağıdaki müşteri şikayetine profesyonel bir yanıt mektubu yaz. Türkçe olsun. Özür, sorunun ciddiye alındığını belirt, yapılacakları açıkla.

Müşteri: ${musteri}
Şikayet kategorisi: ${kategori}
Konu: ${konu}
Detay: ${detay || 'belirtilmedi'}

Kısa ama profesyonel tut (4-5 paragraf).`;

  await callAI(prompt, 'sik-ai-out');
}

// ── AI: FIRE ANALİZ ──
async function aiFireAnaliz() {
  if(!fireler.length) { alert('Önce fire kaydı girin.'); return; }
  const ozet = fireler.map(f => `${f.urun} / ${f.hat}: ${f.fire}kg fire, ${f.islem}kg işlendi`).join('\n');
  const topFire = fireler.reduce((a,b) => a+b.fire, 0);
  const prompt = `Gıda kalite mühendisi olarak aşağıdaki fire kayıtlarını analiz et. Hangi hat veya ürün sorunlu, ne yapılmalı?

Fire Kayıtları:
${ozet}

Toplam fire: ${Math.round(topFire)} kg
Kayıt sayısı: ${fireler.length}

Kısa bir analiz ve 3 somut öneri ver. Türkçe yaz.`;

  await callAI(prompt, 'fire-ai-out');
}

// ── AI: ANA ASISTAN ──
async function runMainAI() {
  const input = document.getElementById('ai-main-input').value.trim();
  const sektor = document.getElementById('ai-sektor').value.trim();
  const tip = document.getElementById('ai-tip').value;
  if(!input) { alert('Lütfen açıklama girin.'); return; }

  const prompts = {
    full: `Sen deneyimli bir gıda kalite mühendisisin. ISO 9001, FSSC 22000 ve HACCP uzmanısın.

Sektör: ${sektor || 'gıda üretimi'}
Uygunsuzluk/Durum: ${input}

Şunları yap:
1. 5 Neden Analizi (her neden ayrı satır)
2. Kök neden tespiti ve sınıflandırması
3. Anlık düzeltme faaliyetleri (2-3 madde)
4. 5W2H formatında aksiyon planı: Kim, ne, nerede, ne zaman, neden, nasıl, başarı kriteri/kaynak
5. ISO/FSSC perspektifinden risk değerlendirmesi

Türkçe, anlaşılır ve uygulanabilir bir format kullan.`,

    haccp: `HACCP uzmanı olarak aşağıdaki durumu değerlendir:

Sektör: ${sektor || 'gıda'}
Durum: ${input}

Şunları yap:
1. Tehlike analizi (Biyolojik/Kimyasal/Fiziksel)
2. KKN (Kritik Kontrol Noktası) tespiti
3. Kritik limitler ve izleme yöntemi
4. Düzeltici faaliyet planı

Türkçe yaz.`,

    iso: `ISO 9001 ve FSSC 22000 standardı açısından değerlendir:

Sektör: ${sektor || 'gıda'}
Durum: ${input}

Hangi maddeye aykırılık var, nasıl uyum sağlanır? Türkçe, pratik tavsiyeler ver.`,

    tedarik: `Bir gıda şirketinin kalite müdürü olarak, tedarikçiye gönderilecek profesyonel bir uygunsuzluk bildirimi ve ret mektubu yaz.

Durum: ${input}
Sektör: ${sektor || 'gıda'}

Türkçe, resmi ama yapıcı bir ton kullan.`,

    egitim: `Gıda kalite departmanı için aşağıdaki konu hakkında kısa bir toolbox / bilinçlendirme eğitimi içeriği hazırla:

Konu: ${input}
Sektör: ${sektor || 'gıda üretimi'}

Hedef kitle: üretim çalışanları. Basit, anlaşılır, maddeler halinde. Türkçe.`
  };

  await callAI(prompts[tip] || prompts.full, 'ai-main-out');
}

// ── DÖF ──
