require('dotenv').config();

const path = require('path');
const express = require('express');

const app = express();
const PORT = Number(process.env.PORT || 8787);
const ROOT_DIR = path.resolve(__dirname, '..');

const PROVIDERS = {
  anthropic: {
    envKey: 'ANTHROPIC_API_KEY',
    modelEnv: 'ANTHROPIC_MODEL',
    defaultModel: 'claude-sonnet-4-20250514'
  },
  openai: {
    envKey: 'OPENAI_API_KEY',
    modelEnv: 'OPENAI_MODEL',
    defaultModel: 'gpt-4o-mini'
  },
  gemini: {
    envKey: 'GEMINI_API_KEY',
    modelEnv: 'GEMINI_MODEL',
    defaultModel: 'gemini-1.5-flash'
  }
};

const rateWindowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 10 * 60 * 1000);
const rateLimitMax = Number(process.env.RATE_LIMIT_MAX || 40);
const rateMap = new Map();

function setSecurityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
}

function cors(req, res, next) {
  const configured = (process.env.ALLOWED_ORIGIN || '').split(',').map(v => v.trim()).filter(Boolean);
  const origin = req.headers.origin;
  if(configured.length === 0) {
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  } else if(origin && configured.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS,GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if(req.method === 'OPTIONS') return res.status(204).end();
  next();
}

function rateLimit(req, res, next) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const item = rateMap.get(ip) || { count: 0, resetAt: now + rateWindowMs };
  if(now > item.resetAt) {
    item.count = 0;
    item.resetAt = now + rateWindowMs;
  }
  item.count += 1;
  rateMap.set(ip, item);
  if(item.count > rateLimitMax) {
    return res.status(429).json({ error: 'Çok fazla AI isteği gönderildi. Biraz sonra tekrar deneyin.' });
  }
  next();
}

app.use(setSecurityHeaders);
app.use(cors);
app.use(express.json({ limit: '80kb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, providers: Object.keys(PROVIDERS) });
});

app.post('/api/ai', rateLimit, async (req, res) => {
  try {
    const provider = String(req.body.provider || 'anthropic').toLowerCase();
    const config = PROVIDERS[provider];
    if(!config) return res.status(400).json({ error: 'Geçersiz AI sağlayıcı. anthropic, openai veya gemini kullanın.' });

    const prompt = String(req.body.prompt || '').trim();
    if(!prompt) return res.status(400).json({ error: 'Prompt boş olamaz.' });
    if(prompt.length > 12000) return res.status(413).json({ error: 'Prompt çok uzun. 12.000 karakter sınırını aştı.' });

    const apiKey = process.env[config.envKey];
    if(!apiKey) return res.status(500).json({ error: `${config.envKey} backend ortam değişkeni eksik.` });

    const maxTokens = Math.min(Math.max(Number(req.body.maxTokens || 1000), 100), 2000);
    const model = process.env[config.modelEnv] || config.defaultModel;
    const text = await callProvider(provider, apiKey, model, prompt, maxTokens);

    res.json({ ok: true, provider, model, text });
  } catch (error) {
    res.status(500).json({ error: error.message || 'AI proxy hatası.' });
  }
});

async function callProvider(provider, apiKey, model, prompt, maxTokens) {
  if(provider === 'anthropic') return callAnthropic(apiKey, model, prompt, maxTokens);
  if(provider === 'openai') return callOpenAI(apiKey, model, prompt, maxTokens);
  if(provider === 'gemini') return callGemini(apiKey, model, prompt, maxTokens);
  throw new Error('Desteklenmeyen sağlayıcı.');
}

async function callAnthropic(apiKey, model, prompt, maxTokens) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  const data = await response.json().catch(() => ({}));
  if(!response.ok) throw new Error(data.error?.message || `Anthropic hatası (${response.status})`);
  return (data.content || []).map(block => block.text || '').join('').trim();
}

async function callOpenAI(apiKey, model, prompt, maxTokens) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: [{ role: 'user', content: prompt }]
    })
  });
  const data = await response.json().catch(() => ({}));
  if(!response.ok) throw new Error(data.error?.message || `OpenAI hatası (${response.status})`);
  return (data.choices?.[0]?.message?.content || '').trim();
}

async function callGemini(apiKey, model, prompt, maxTokens) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: maxTokens }
    })
  });
  const data = await response.json().catch(() => ({}));
  if(!response.ok) throw new Error(data.error?.message || `Gemini hatası (${response.status})`);
  return (data.candidates?.[0]?.content?.parts || []).map(part => part.text || '').join('').trim();
}

// Aynı Node sunucusu frontend dosyalarını da servis edebilir.
app.use(express.static(ROOT_DIR));
app.get('*', (req, res) => res.sendFile(path.join(ROOT_DIR, 'index.html')));

app.listen(PORT, () => {
  console.log(`QMS Pro AI proxy running: http://localhost:${PORT}`);
});
