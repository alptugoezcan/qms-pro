// QMS Pro — AI service
// Varsayılan: Demo Akıllı Analiz. İsteğe bağlı gerçek AI: kişisel API key veya backend proxy.

const AI_MODE_KEY = 'qms_ai_mode';
const AI_PROVIDER_KEY = 'qms_ai_provider';
const AI_PROXY_URL_KEY = 'qms_ai_proxy_url';
const AI_LOCAL_KEY = 'qms_ai_local_api_key';
const AI_DEFAULT_PROXY = '/api/ai';
const AI_SESSION_KEY = 'qms_pro_session';

let aiMode = 'demo'; // demo | local | proxy
let aiProvider = 'openai';
let aiProxyUrl = AI_DEFAULT_PROXY;

function getAIUserSuffix() {
  try {
    const session = JSON.parse(localStorage.getItem(AI_SESSION_KEY) || 'null');
    const email = String(session?.email || '').trim().toLowerCase();
    return (email || 'guest').replace(/[^a-z0-9._@-]/g, '_');
  } catch(e) {
    return 'guest';
  }
}

function aiScopedKey(base) {
  return `${base}::${getAIUserSuffix()}`;
}

function getAIStoredValue(base, fallback = '') {
  const scoped = localStorage.getItem(aiScopedKey(base));
  if(scoped !== null) return scoped;
  const legacy = localStorage.getItem(base);
  return legacy !== null ? legacy : fallback;
}

function loadAISettings() {
  aiMode = getAIStoredValue(AI_MODE_KEY, 'demo');
  aiProvider = getAIStoredValue(AI_PROVIDER_KEY, 'openai');
  aiProxyUrl = getAIStoredValue(AI_PROXY_URL_KEY, AI_DEFAULT_PROXY);
}

loadAISettings();

function providerLabel(provider = aiProvider) {
  const labels = { anthropic: 'Claude', openai: 'OpenAI', gemini: 'Gemini' };
  return labels[provider] || provider;
}

function modeLabel(mode = aiMode) {
  const labels = {
    demo: 'Demo Akıllı Analiz',
    local: 'Kendi API Key',
    proxy: 'Backend Proxy'
  };
  return labels[mode] || mode;
}

function normalizeProxyUrl(url) {
  const clean = String(url || '').trim();
  return clean || AI_DEFAULT_PROXY;
}

function getLocalApiKey() {
  return localStorage.getItem(aiScopedKey(AI_LOCAL_KEY)) || '';
}

function hasLocalApiKey() {
  return Boolean(getLocalApiKey());
}

function isAIConfigured() {
  if(aiMode === 'demo') return true;
  if(aiMode === 'local') return hasLocalApiKey();
  if(aiMode === 'proxy') return Boolean(normalizeProxyUrl(aiProxyUrl));
  return false;
}

// ── CONNECTION / API SETTINGS ──
function openApiModal() {
  const modeEl = document.getElementById('ai-mode-select');
  const providerEl = document.getElementById('ai-provider-select');
  const proxyEl = document.getElementById('ai-proxy-url-input');
  const keyEl = document.getElementById('ai-local-key-input');
  const keyHint = document.getElementById('ai-local-key-hint');

  if(modeEl) modeEl.value = aiMode;
  if(providerEl) providerEl.value = aiProvider;
  if(proxyEl) proxyEl.value = normalizeProxyUrl(aiProxyUrl);
  if(keyEl) keyEl.value = '';
  if(keyHint) keyHint.textContent = hasLocalApiKey()
    ? 'Kayıtlı bir API key var. Değiştirmek istersen yeni anahtarı yaz; boş bırakırsan mevcut anahtar korunur.'
    : 'Bu alanı sadece gerçek AI test etmek istediğinde doldur.';

  syncAISettingsUI();
  document.getElementById('api-modal').classList.add('open');
}

function closeApiModal() {
  document.getElementById('api-modal').classList.remove('open');
}

function syncAISettingsUI() {
  const mode = document.getElementById('ai-mode-select')?.value || aiMode;
  const demo = document.getElementById('ai-demo-note');
  const provider = document.getElementById('ai-provider-block');
  const local = document.getElementById('ai-local-block');
  const proxy = document.getElementById('ai-proxy-block');

  if(demo) demo.style.display = mode === 'demo' ? 'block' : 'none';
  if(provider) provider.style.display = mode === 'demo' ? 'none' : 'block';
  if(local) local.style.display = mode === 'local' ? 'block' : 'none';
  if(proxy) proxy.style.display = mode === 'proxy' ? 'block' : 'none';
}

function saveAISettings() {
  const modeEl = document.getElementById('ai-mode-select');
  const providerEl = document.getElementById('ai-provider-select');
  const proxyEl = document.getElementById('ai-proxy-url-input');
  const keyEl = document.getElementById('ai-local-key-input');

  aiMode = modeEl ? modeEl.value : 'demo';
  aiProvider = providerEl ? providerEl.value : 'openai';
  aiProxyUrl = normalizeProxyUrl(proxyEl ? proxyEl.value : AI_DEFAULT_PROXY);

  const typedKey = String(keyEl?.value || '').trim();
  if(typedKey) localStorage.setItem(aiScopedKey(AI_LOCAL_KEY), typedKey);

  localStorage.setItem(aiScopedKey(AI_MODE_KEY), aiMode);
  localStorage.setItem(aiScopedKey(AI_PROVIDER_KEY), aiProvider);
  localStorage.setItem(aiScopedKey(AI_PROXY_URL_KEY), aiProxyUrl);

  // Eski sürümlerde kullanılan anahtar adını temizle.
  localStorage.removeItem('qms_api_key');

  updateApiUI();
  checkAiKey();
  closeApiModal();
  showToast(`Bağlantı modu kaydedildi: ${modeLabel()}`);
}

function clearLocalApiKey() {
  localStorage.removeItem(aiScopedKey(AI_LOCAL_KEY));
  const keyEl = document.getElementById('ai-local-key-input');
  const keyHint = document.getElementById('ai-local-key-hint');
  if(keyEl) keyEl.value = '';
  if(keyHint) keyHint.textContent = 'Kayıtlı API key silindi. Gerçek AI için yeni anahtar girmen gerekir.';
  updateApiUI();
  checkAiKey();
  showToast('Kayıtlı API key silindi.');
}

// Eski onclick/isim uyumluluğu.
function saveApiKey() { saveAISettings(); }

function updateApiUI() {
  const dot = document.getElementById('api-dot');
  const txt = document.getElementById('api-status-text');
  if(!dot || !txt) return;

  dot.classList.toggle('connected', isAIConfigured());

  if(aiMode === 'demo') {
    txt.textContent = 'AI: Demo mod';
  } else if(aiMode === 'local') {
    txt.textContent = hasLocalApiKey()
      ? `AI: ${providerLabel()} · Key var`
      : `AI: ${providerLabel()} · Key eksik`;
  } else if(aiMode === 'proxy') {
    txt.textContent = `AI: ${providerLabel()} · Backend`;
  } else {
    txt.textContent = 'AI ayarı eksik';
  }
}

function checkAiKey() {
  const warn = document.getElementById('ai-key-warn');
  const text = document.getElementById('ai-mode-warning-text');
  if(!warn) return;

  if(aiMode === 'demo') {
    warn.style.display = 'none';
    return;
  }

  if(aiMode === 'local' && !hasLocalApiKey()) {
    if(text) text.textContent = 'Kendi API Key modu seçili ama API key girilmemiş. Bağlantı ayarlarından key gir veya Demo moda dön.';
    warn.style.display = 'block';
    return;
  }

  warn.style.display = 'none';
}

// ── AI CORE ──
async function aiGenerate(prompt, options = {}) {
  const feature = options.feature || 'qms';
  const maxTokens = options.maxTokens || 1000;

  if(aiMode === 'demo') {
    return generateDemoAI(prompt, feature);
  }

  if(aiMode === 'local') {
    const apiKey = getLocalApiKey();
    if(!apiKey) throw new Error('API key girilmemiş. Üst bardaki Bağlantı Ayarları bölümünden API key girin veya Demo moda geçin.');
    return callDirectProvider(aiProvider, apiKey, prompt, maxTokens);
  }

  const endpoint = normalizeProxyUrl(aiProxyUrl);
  if(!endpoint) throw new Error('Backend proxy endpoint ayarlı değil. Üst bardaki Bağlantı Ayarları bölümünü açın.');

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: aiProvider,
      prompt,
      feature,
      maxTokens
    })
  });

  const data = await res.json().catch(() => ({}));
  if(!res.ok) {
    throw new Error(data.error || `AI proxy hatası (${res.status})`);
  }
  if(!data.text) throw new Error('AI proxy boş yanıt döndürdü.');
  return data.text;
}

async function callDirectProvider(provider, apiKey, prompt, maxTokens) {
  if(provider === 'openai') return callDirectOpenAI(apiKey, prompt, maxTokens);
  if(provider === 'gemini') return callDirectGemini(apiKey, prompt, maxTokens);
  if(provider === 'anthropic') return callDirectAnthropic(apiKey, prompt, maxTokens);
  throw new Error('Geçersiz AI sağlayıcı seçildi.');
}

async function callDirectOpenAI(apiKey, prompt, maxTokens) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'Sen gıda kalite yönetimi, DÖF/CAPA, HACCP ve FSSC 22000 konularında yardımcı olan profesyonel bir asistansın. Türkçe, kısa ve uygulanabilir yanıt ver.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: maxTokens,
      temperature: 0.35
    })
  });
  const data = await response.json().catch(() => ({}));
  if(!response.ok) throw new Error(data.error?.message || `OpenAI hatası (${response.status})`);
  return data.choices?.[0]?.message?.content || '';
}

async function callDirectGemini(apiKey, prompt, maxTokens) {
  const model = 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `Sen gıda kalite yönetimi asistanısın. Türkçe ve uygulanabilir yanıt ver.\n\n${prompt}` }] }],
      generationConfig: { maxOutputTokens: maxTokens, temperature: 0.35 }
    })
  });
  const data = await response.json().catch(() => ({}));
  if(!response.ok) throw new Error(data.error?.message || `Gemini hatası (${response.status})`);
  return data.candidates?.[0]?.content?.parts?.map(p => p.text).join('\n') || '';
}

async function callDirectAnthropic(apiKey, prompt, maxTokens) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-3-5-haiku-latest',
      max_tokens: maxTokens,
      temperature: 0.35,
      system: 'Sen gıda kalite yönetimi, DÖF/CAPA, HACCP ve FSSC 22000 konularında yardımcı olan profesyonel bir asistansın. Türkçe, kısa ve uygulanabilir yanıt ver.',
      messages: [{ role: 'user', content: prompt }]
    })
  });
  const data = await response.json().catch(() => ({}));
  if(!response.ok) throw new Error(data.error?.message || `Claude hatası (${response.status})`);
  return data.content?.map(c => c.text || '').join('\n') || '';
}

async function callAI(prompt, outputId, parseFunc) {
  showAILoading(outputId);
  try {
    const text = await aiGenerate(prompt, { feature: outputId, maxTokens: 1000 });
    showAIOutput(outputId, text, null, parseFunc);
  } catch(e) {
    showAIOutput(outputId, null, 'Hata: ' + e.message + (aiMode !== 'demo' ? ' Demo mod istersen üst bardaki Bağlantı Ayarları bölümünden Demo Akıllı Analiz seçebilirsin.' : ''));
  }
}

function showAILoading(id) {
  const el = document.getElementById(id);
  if(el) el.innerHTML = `<div class="ai-box"><div class="ai-thinking"><div class="dots"><span></span><span></span><span></span></div> Analiz yapılıyor...</div></div>`;
}

function showAIOutput(id, text, err, parseFunc) {
  const el = document.getElementById(id);
  if(!el) return;
  if(err) {
    el.innerHTML = `<div class="ai-box"><div style="color:var(--red);font-size:13px">${safeHTML(err)}</div></div>`;
    return;
  }
  if(parseFunc) {
    el.innerHTML = parseFunc(text);
  } else {
    el.innerHTML = `<div class="ai-box"><div class="ai-result">${formatAIText(text)}</div></div>`;
  }
}

function safeHTML(value) {
  if(typeof escapeHTML === 'function') return escapeHTML(value);
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatAIText(text) {
  return safeHTML(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^### (.+)$/gm, '<div class="ai-section">$1</div>')
    .replace(/^## (.+)$/gm, '<div class="ai-section">$1</div>')
    .replace(/\n\n/g, '</p><p style="margin-top:8px">')
    .replace(/\n/g, '<br>');
}

// ── DEMO / RULE-BASED AI ──
function generateDemoAI(prompt, feature) {
  const p = String(prompt || '');
  const lower = p.toLowerCase();
  const issue = extractAfter(p, 'Uygunsuzluk:') || extractAfter(p, 'Durum:') || extractAfter(p, 'Konu:') || 'Kayıtlı kalite uygunsuzluğu';
  const product = extractAfter(p, 'Ürün/Süreç:') || extractAfter(p, 'Sektör:') || 'ilgili üretim süreci';

  if(feature === 'neden-ai-out') return demoFiveWhy(issue);
  if(feature === 'aksiyon-ai-out') return demoActions(issue);
  if(feature === 'sik-ai-out') return demoComplaintReply(p);
  if(feature === 'fire-ai-out') return demoWasteAnalysis(p);
  if(feature === 'supplier-email') return demoSupplierEmail(p);
  if(feature === 'jar-breakage-pattern') return demoJarPattern(p);
  if(feature === 'ai-main-out') return demoMainAnalysis(p, lower, product, issue);

  return demoMainAnalysis(p, lower, product, issue);
}

function extractAfter(text, label) {
  const idx = text.indexOf(label);
  if(idx < 0) return '';
  const rest = text.slice(idx + label.length).split('\n')[0].trim();
  return rest.replace(/^[-: ]+/, '').trim();
}

function demoFiveWhy(issue) {
  const lower = issue.toLowerCase();
  let theme = {
    n1: 'Uygunsuzluk, ilgili proses parametresinin hedef aralığın dışına çıkması nedeniyle oluşmuş görünüyor.',
    n2: 'Parametre sapması zamanında fark edilmemiş veya kayıt altına alınan izleme yeterince sık yapılmamış.',
    n3: 'İzleme sıklığı ve sorumluluk matrisi vardiya akışında net uygulanmamış.',
    n4: 'Operasyon talimatı, sapma durumunda durdurma/eskalasyon adımını yeterince görünür hale getirmemiş.',
    n5: 'Süreç kontrol planı risk seviyesine göre güncellenmemiş.',
    root: 'Süreç izleme ve eskalasyon planının operasyonel riskle tam uyumlu olmaması',
    class: 'Metot'
  };
  if(lower.includes('vakum') || lower.includes('kapak')) theme = {
    n1: 'Vakum/kapak uygunsuzluğu, kapatma parametrelerinin hedef aralıkta stabil tutulamaması nedeniyle oluşmuş görünüyor.',
    n2: 'Kapatma hattında tork, kapak besleme ve vakum kontrolü aynı sıklıkta doğrulanmamış.',
    n3: 'Ekipman ayarı değiştiğinde ilk ürün onayı ve ara kontrol kayıtları yeterince sıkı takip edilmemiş.',
    n4: 'Bakım ve kalite kontrol arasındaki eskalasyon eşiği net uygulanmamış.',
    n5: 'Hat başlangıcı ve vardiya değişimi için standart kontrol listesi risk bazlı güncellenmemiş.',
    root: 'Kapatma hattı kontrol planının vakum/tork riskini yeterince yakalamaması',
    class: 'Metot'
  };
  if(lower.includes('sıcak') || lower.includes('soğuk') || lower.includes('haccp')) theme = {
    n1: 'Sıcaklık sapması, kritik limitin izleme periyodu içinde kontrol dışına çıkması nedeniyle oluşmuş görünüyor.',
    n2: 'Alarm, kayıt veya manuel kontrol sapmayı yeterince erken görünür kılmamış.',
    n3: 'Sıcaklık izleme sistemi ile düzeltici faaliyet akışı arasında gecikme oluşmuş.',
    n4: 'Ekipman performans kontrolü ve kalibrasyon takibi risk seviyesine göre sıklaştırılmamış.',
    n5: 'HACCP planındaki izleme-doğrulama döngüsü pratik saha koşullarına göre revize edilmemiş.',
    root: 'Kritik sıcaklık izleme ve doğrulama sisteminin yetersiz uygulanması',
    class: 'Metot'
  };
  if(lower.includes('hammadde') || lower.includes('tedarik')) theme = {
    n1: 'Hammadde uygunsuzluğu, kabul kriterlerini karşılamayan ürünün tedarik zincirinden gelmesiyle oluşmuş görünüyor.',
    n2: 'Tedarikçi parti kontrolü ve giriş kalite kontrol kriterleri sapmayı üretim öncesinde yeterince sınırlamamış.',
    n3: 'Tedarikçi performans verileri risk bazlı aksiyona çevrilmemiş.',
    n4: 'Kabul şartnamesi, kritik kusur halinde otomatik red/karantina kararını yeterince netleştirmemiş.',
    n5: 'Tedarikçi onay ve izleme sistemi geçmiş uygunsuzluk trendini yeterince dikkate almamış.',
    root: 'Tedarikçi kalite güvence ve giriş kontrol sisteminin risk bazlı güçlendirilmemesi',
    class: 'Malzeme'
  };
  return `NEDEN1: ${theme.n1}\nNEDEN2: ${theme.n2}\nNEDEN3: ${theme.n3}\nNEDEN4: ${theme.n4}\nNEDEN5: ${theme.n5}\nKOK_NEDEN: ${theme.root}\nKOK_SINIF: ${theme.class}`;
}

function demoActions(issue) {
  const lower = issue.toLowerCase();
  if(lower.includes('vakum') || lower.includes('kapak')) {
    return `1. Kalite sorumlusu ve bakım ekibi bugün içinde kapatma hattında tork, kapak besleme ve vakum ayarlarını doğrulamalı; sapmalı parti karantinaya alınmalıdır.\n2. Üretim şefi 48 saat içinde vardiya başlangıcı için ilk ürün onayı ve ara kontrol formunu zorunlu hale getirmelidir.\n3. Kalite güvence ekibi 7 gün içinde kapatma prosesi kontrol planını risk bazlı revize edip operatör eğitimini tamamlamalıdır.`;
  }
  if(lower.includes('sıcak') || lower.includes('soğuk') || lower.includes('haccp')) {
    return `1. Kalite ekibi derhal ilgili parti/alanı bloke etmeli ve sıcaklık kayıtlarını geriye dönük incelemelidir.\n2. Bakım ekibi 24 saat içinde sensör, alarm ve ekipman performans kontrolünü yapmalıdır.\n3. HACCP ekibi 7 gün içinde izleme sıklığını, kritik limit aksiyonlarını ve doğrulama kayıtlarını güncellemelidir.`;
  }
  return `1. Kalite sorumlusu bugün içinde etkilenen ürün/partiyi tanımlayıp geçici karantina kararı vermelidir.\n2. İlgili bölüm sorumlusu 48 saat içinde kök neden doğrulaması yapmalı ve düzeltici faaliyeti başlatmalıdır.\n3. Kalite güvence ekibi 7 gün içinde prosedür, kayıt formu ve eğitim ihtiyacını güncelleyerek etkinlik kontrolü planlamalıdır.`;
}

function demoSupplierEmail(prompt) {
  const material = extractAfter(prompt, 'Malzeme:') || 'kritik seviyeye düşen malzeme';
  return `Konu: ${material} için acil tedarik talebi\n\nMerhaba,\n\nStok takip sistemimizde ${material} için kritik seviye uyarısı oluşmuştur. Üretim sürekliliğinin aksamaması için güncel termin süresi, minimum sipariş miktarı ve teklif bilginizi tarafımıza iletmenizi rica ederiz.\n\nMümkünse en yakın sevkiyat tarihiyle birlikte uygun miktar için proforma/teklif paylaşmanızı bekleriz.\n\nİyi çalışmalar,\nSatınalma ve Kalite Operasyon Ekibi`;
}

function demoJarPattern(prompt) {
  const place = extractAfter(prompt, 'Kırılma noktası:') || 'aynı kırılma noktası';
  return `## Patern Yorumu\n${place} noktasında tekrarlayan kırılma görünmesi, tekil operatör hatasından çok ekipman geçişi, bant hizası, kavanoz temas yüzeyi veya proses parametresi kaynaklı bir probleme işaret eder.\n\n## Teknik Önlemler\n1. Bant geçiş noktası, yıldız çark ve yönlendirme rayları mekanik temas açısından kontrol edilmelidir.\n2. Kavanoz dolum/kapama sonrası ani darbe veya sıkışma noktası için yavaş çekim gözlem yapılmalıdır.\n3. Kırılma lokasyonu vardiya, ürün cinsi ve kavanoz tedarikçisiyle karşılaştırılmalıdır.\n\n## DÖF Kararı\nAynı noktada 3+ tekrar olduğu için DÖF açılması ve bakım-kalite ortak aksiyon planı başlatılması önerilir.`;
}

function demoComplaintReply(prompt) {
  const musteri = extractAfter(prompt, 'Müşteri:') || 'Değerli müşterimiz';
  const konu = extractAfter(prompt, 'Konu:') || 'bildirdiğiniz konu';
  return `Sayın ${musteri},\n\n${konu} ile ilgili bildiriminiz tarafımıza ulaşmıştır. Öncelikle yaşanan durum nedeniyle üzgün olduğumuzu belirtmek isteriz. Gıda güvenliği ve müşteri memnuniyeti süreçlerimiz gereği şikayetiniz kalite ekibimiz tarafından kayıt altına alınmıştır.\n\nİlgili parti, üretim ve sevkiyat kayıtları incelenecek; gerekli görülmesi halinde numune, proses parametreleri ve kontrol formları geriye dönük değerlendirilecektir. İnceleme sonucunda kök neden tespit edilerek düzeltici/önleyici faaliyet planı oluşturulacaktır.\n\nSüreç tamamlandığında size bulgular ve alınan aksiyonlar hakkında bilgi verilecektir. Geri bildiriminiz kalite sistemimizin iyileştirilmesi açısından bizim için değerlidir.\n\nSaygılarımızla,\nKalite Güvence Ekibi`;
}

function demoWasteAnalysis(prompt) {
  const lineD = /D hattı|hat: D|\/ D:/i.test(prompt) || /D hatt/i.test(prompt);
  return `Kayıtlar incelendiğinde firelerin tekil bir olaydan çok tekrar eden proses davranışına işaret ettiği görülüyor.${lineD ? ' Özellikle D hattındaki tekrar eden fire kayıtları ayrı bir iyileştirme konusu olarak ele alınmalı.' : ''}\n\nÖnerilen aksiyonlar:\n1. Hat/ürün bazında fire oranı günlük takip edilmeli ve limit aşımında otomatik DÖF açılmalıdır.\n2. Yüksek fire görülen vardiya, ürün tipi ve ekipman ayarı birlikte karşılaştırılmalıdır.\n3. Operatör kaynaklı değişkenliği azaltmak için standart ayar formu ve kısa saha eğitimi uygulanmalıdır.`;
}

function demoMainAnalysis(prompt, lower, product, issue) {
  if(lower.includes('tedarik') || lower.includes('ret mektubu')) {
    return `Sayın Yetkili,\n\nTarafımıza sevk edilen ürün/parti için yapılan giriş kalite kontrol değerlendirmesinde kabul kriterlerimize uygun olmayan bulgular tespit edilmiştir. Bu nedenle ilgili parti geçici olarak kabul dışı bırakılmış ve kalite kayıt sistemimizde uygunsuzluk kaydı açılmıştır.\n\nTedarikçi firma olarak uygunsuzluğun kök nedenini analiz etmenizi, düzeltici/önleyici faaliyet planınızı tarafımıza iletmenizi ve tekrarını önlemek için alınacak tedbirleri bildirmenizi rica ederiz.\n\nSaygılarımızla,\nKalite Güvence Ekibi`;
  }
  if(lower.includes('haccp')) {
    return `## HACCP Değerlendirmesi\nTehlike tipi: Ürünün niteliğine göre biyolojik, kimyasal veya fiziksel tehlike olasılığı ayrı ayrı doğrulanmalıdır.\n\nKritik kontrol noktası: ${product} için kritik limit, izleme sıklığı ve kayıt sorumlusu netleştirilmelidir.\n\nDüzeltici faaliyet: Etkilenen parti bloke edilmeli, proses kayıtları geriye dönük incelenmeli ve ürün güvenliği kararı kalite yetkilisi tarafından verilmelidir.\n\nÖnleyici faaliyet: İzleme formu, alarm eşiği ve operatör eğitimleri risk seviyesine göre güncellenmelidir.`;
  }
  if(lower.includes('eğitim') || lower.includes('egitim')) {
    return `## Kısa Eğitim İçeriği\nKonu: ${issue}\n\n1. Uygunsuzluk görüldüğünde ürün bekletilmeli ve sorumlu kişiye haber verilmelidir.\n2. Kayıt tutulmadan işlem devam ettirilmemelidir.\n3. Kritik limit aşımı varsa ürün güvenliği kararı verilene kadar sevkiyat yapılmamalıdır.\n4. Her çalışan kendi kontrol noktasındaki sapmaları erken bildirmekten sorumludur.`;
  }
  return `## 5 Neden ve Kök Neden\n${demoFiveWhy(issue)}\n\n## Anlık Düzeltme\nEtkilenen ürün/parti tanımlanmalı, gerekiyorsa karantinaya alınmalı ve kayıtlar geriye dönük incelenmelidir.\n\n## Önleyici Faaliyet\nKontrol planı, izleme sıklığı ve sorumluluk matrisi güncellenmelidir. Operatör eğitimleri kısa saha eğitimi şeklinde tekrarlanmalıdır.\n\n## ISO/FSSC Perspektifi\nBu durum; kayıt kontrolü, izlenebilirlik, uygunsuz ürün kontrolü ve düzeltici faaliyet yönetimi açısından değerlendirilmelidir.`;
}
