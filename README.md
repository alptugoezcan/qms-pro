# QMS Pro — Gıda Kalite Yönetim Sistemi

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-2ea44f?style=for-the-badge)](https://alptugoezcan.github.io/qms-pro/)

Detaylı teknik yapı ve Supabase geçiş hazırlığı için: `ARCHITECTURE.md`

AI destekli, tek sayfada çalışan, çok firmalı gıda kalite operasyon paneli.

DÖF/CAPA · Şikayet Yönetimi · Stok Takibi · Fire Analizi · Kavanoz Kırılma PPM · Sorumluluk Matrisi · Tedarikçi Risk · Yetkinlik Matrisi · FMEA/SPC · Demo AI / API Key / Backend Proxy

---

## Canlı Demo

Demo giriş bilgileri ve roller:

```text
Operatör: operator@qmspro.demo / operator123
Kalite Uzmanı: quality@qmspro.demo / demo123
Kalite Müdürü: manager@qmspro.demo / mudur123
Firma Yöneticisi: company.admin@qmspro.demo / firma123
Platform Admin / Sistem Sahibi: admin@qmspro.demo / admin2026
```

Demo modu sayesinde arayüz, kayıt akışları ve akıllı analiz özellikleri API anahtarı olmadan incelenebilir. Gerçek yapay zeka istenirse üst bardaki Bağlantı ve API Ayarları bölümünden Kendi API Key moduna veya Backend Proxy moduna geçilebilir.

Çok firmalı demo akışı:

```text
Platform Admin: tüm firmaları görür, yeni firma oluşturur, aktif firma seçer; DÖF kapatma/değiştirme gibi firma içi kalite operasyonları yapmaz.
Firma Yöneticisi: sadece kendi firmasındaki kullanıcıları ve rolleri yönetir.
Kalite rolleri: sadece kendi firma çalışma alanındaki kalite kayıtlarını görür.
Yeni firma oluşturan kullanıcı: otomatik Firma Yöneticisi olur.
```

---

## Öne Çıkan Özellikler

| Modül | Açıklama | AI Desteği |
|---|---|---|
| DÖF / CAPA | FR-07 dijital form, 5 Neden analizi | AI ile otomatik doldurma + aksiyon önerisi |
| Şikayet | F/B/K kategorili müşteri kayıtları | Profesyonel yanıt mektubu taslağı |
| Stok | Giriş/çıkış takibi, kritik uyarı | Kritik düşünce tedarikçi e-postası |
| Fire | Hat ve ürün bazlı grafik analizi | %5 aşımında otomatik DÖF önerisi |
| Kavanoz | PPM hesabı, kırılma noktası dağılımı | Tekrarlayan patern tespit uyarısı |
| Sorumluluk Matrisi | Süreç sahibi, destek rol, karar yetkisi ve gözden geçirme takibi | Kural bazlı kapsam/KPI görünümü |
| Tedarikçi Risk | Tedarikçi puanı, risk seviyesi, belge durumu ve aksiyon takibi | Riskli tedarikçileri dashboard’da öne çıkarma |
| Yetkinlik Matrisi | Çalışan eğitim/yetkinlik seviyesi, değerlendirme ve yenileme takibi | Eğitim eksiklerini görünür kılma |
| FMEA / SPC | RPN, Cpk, proses riski ve process mining hazırlık durumu | Gelişmiş analizleri demo düzeyinde göstermek |
| AI Asistan | Serbest kalite danışma paneli | HACCP, ISO 9001, FSSC 22000, eğitim |

---

## Güvenlik Durumu

Frontend login artık boş e-posta ile geçilemez. Kullanıcılar yeni hesap oluşturabilir, şifreleri düz metin yerine SHA-256 hash ile karşılaştırılır, 5 hatalı denemeden sonra 1 dakika kilitlenir ve oturum 4 saat sonra düşer.

Bu sürümde çok firmalı demo mimarisi vardır: Platform Admin birden fazla firma/çalışma alanı oluşturabilir; Firma Yöneticisi yalnızca kendi firmasındaki kullanıcıları ve kalite süreçlerini yönetir. DÖF, şikayet, stok, fire ve kavanoz kayıtları firma çalışma alanına göre ayrı localStorage anahtarında tutulur; farklı firmalar birbirinin demo verisini görmez.

Rol bazlı yetki sistemi eklenmiştir: Operatör DÖF açabilir ve kendi açık kayıtlarını düzenleyebilir; Kalite Uzmanı inceleme, aksiyon ve etkinlik kontrolünü yönetebilir; Kalite Müdürü DÖF kapatabilir/iptal edebilir; Firma Yöneticisi kendi firmasının kullanıcı rollerini ve kalite işlerini yönetir; Platform Admin / Sistem Sahibi uygulama geneli en üst roldür fakat firma içi DÖF kapatma, iptal etme, yeniden açma veya düzenleme işlemlerini yapamaz. Mevcut firmaya katılan yeni hesap Operatör rolüyle başlar; yeni firma oluşturan ilk kullanıcı Firma Yöneticisi olur.

GitHub Pages statik hosting olduğu için bu hesap sistemi local/demo düzeyindedir: kayıtlar kullanıcının kendi cihazındaki tarayıcıda saklanır ve başka cihaza otomatik taşınmaz. Gerçek kurumsal kullanımda kullanıcı doğrulama ve veri saklama Firebase Auth, Supabase Auth veya backend + database tarafına taşınmalıdır.

---

## Supabase'e Bırakılan Canlı Sistem İşleri

Bu zip içinde yapılabilen kısımlar statik demo olarak eklendi: sorumluluk matrisi, tedarikçi risk kayıtları, yetkinlik matrisi, dashboard kapsam kartı ve demo veri seti.

Canlı SaaS aşamasında Supabase tarafında yapılacak ana işler:

```text
Supabase Auth: gerçek kullanıcı hesabı, davet ve şifre yenileme
Supabase Database: DÖF, şikayet, doküman, tedarikçi, yetkinlik ve audit tabloları
RLS: her firma yalnızca kendi kayıtlarını görebilsin
Supabase Storage: PDF/Word/fotoğraf kanıt dosyaları gerçek dosya olarak saklansın
Edge Functions: mail bildirimleri, onboarding daveti ve güvenli AI proxy
Immutable audit log: silinmeyen/değiştirilemeyen işlem geçmişi
```

---

## AI Çalışma Modları

Bu sürümde AI sistemi üç modla çalışır:

```text
Demo Akıllı Analiz      → API key gerekmez, sunucusuz çalışır.
Kendi API Key'im       → Öğrenci demosu/test için gerçek AI kullanır.
Backend Proxy          → Gerçek ürün için önerilen güvenli yapı.
```

Varsayılan mod Demo Akıllı Analizdir. Bu modda sistem gerçek API'ye gitmez; kalite kayıtlarına göre kural tabanlı analiz üretir ve GitHub Pages üzerinde çalışır.

Kendi API Key'im modu öğrencinin veya geliştiricinin gerçek OpenAI / Gemini / Claude denemesi yapması içindir. API key tarayıcıda saklandığı için halka açık gerçek ürün yaklaşımı değildir.

Backend Proxy modu gerçek sistem için önerilir. Bu modda vendor API anahtarları frontend'de tutulmaz. Tarayıcı yalnızca backend proxy endpoint'ine prompt gönderir. Gerçek anahtarlar backend tarafındaki `.env` dosyasında saklanır.

Desteklenen sağlayıcılar:

```text
anthropic → Claude / Anthropic
openai    → OpenAI
gemini    → Gemini
```

Üst bardaki Bağlantı ve API Ayarları bölümünden çalışma modu ve sağlayıcı seçilir. Backend proxy aynı sunucudaysa varsayılan endpoint şu kalabilir:

```text
/api/ai
```

Backend ayrı bir sunucudaysa örnek:

```text
https://senin-backend-adresin.com/api/ai
```

## Lokal Backend ile Çalıştırma

Windows için en kolay yol:

```text
start_backend_windows.bat dosyasına çift tıkla
```

İlk açılışta `.env` dosyasını oluşturur. `server/.env` içine API anahtarını yazıp tekrar çalıştır.

Terminal ile çalıştırmak istersen:

```bash
cd server
cp .env.example .env
npm install
npm start
```

Sonra tarayıcıda aç:

```text
http://localhost:8787
```

`.env` içine sadece kullanacağın sağlayıcının anahtarını yazman yeterli:

```text
ANTHROPIC_API_KEY=...
OPENAI_API_KEY=...
GEMINI_API_KEY=...
```

---

## GitHub Pages Deploy

GitHub Pages sadece frontend yayınlar. AI proxy için ayrıca Render, Railway, Fly.io, Vercel, VPS veya benzeri Node.js destekleyen bir ortam gerekir. Bu zipte Render için `render.yaml` örneği de vardır.

Frontend deploy:

```bash
chmod +x deploy.sh
./deploy.sh
```

Ardından GitHub reposunda:

```text
Settings → Pages → Deploy from branch → main / root → Save
```

---

## Proje Yapısı

```text
qms-pro/
├── index.html              # Ana sayfa, login ve uygulama
├── css/
│   └── style.css           # Dark theme, layout, animasyonlar
├── js/
│   ├── app.js              # Küçük başlangıç hook dosyası
│   ├── core/               # State, lifecycle, auth, reset
│   ├── features/           # DÖF, dashboard, stok/fire/şikayet, AI aksiyonları
│   └── modules/            # Platform admin, kalite modülleri, KPI, governance, PDF, scope modülleri
├── services/
│   └── aiService.js        # Demo AI, kullanıcı API key modu, backend proxy ve AI output formatlama
├── server/
│   ├── server.js           # Node.js AI proxy backend
│   ├── package.json
│   └── .env.example
├── components/
│   └── ui.js
├── data/
│   └── demoData.js
├── assets/
│   └── README.md
├── deploy.sh
├── start_backend_windows.bat
├── render.yaml
├── portfolio_metni.md
└── README.md
```

---

## Teknoloji Stack

| Katman | Teknoloji |
|---|---|
| Frontend | Vanilla HTML/CSS/JS |
| Grafikler | Chart.js |
| AI Proxy | Node.js + Express |
| AI Sağlayıcılar | Claude / OpenAI / Gemini |
| Storage | Firma/çalışma alanı bazlı localStorage demo katmanı |
| Frontend Deploy | GitHub Pages |
| Backend Deploy | Render / Railway / Vercel / VPS |

---

## Portföy Notları

Bu proje gıda kalite güvence süreçlerini dijital sistem mantığıyla birleştirmek için geliştirilmiştir. DÖF, HACCP, ISO 9001 ve FSSC 22000 perspektifinde kayıt, analiz, patern tespiti ve aksiyon önerisi akışlarını gösterir.

Öne çıkan kararlar:

- Fire oranı %5'i geçince sistem otomatik DÖF önerisi üretir.
- Aynı kavanoz kırılma noktasında 3+ kayıt oluşunca patern uyarısı verir.
- Stok kritik seviyeye düşünce tedarikçi e-postası oluşturur.
- Varsayılan demo AI modu sunucusuz çalışır.
- İstenirse kişisel API key ile gerçek AI test edilebilir.
- Gerçek ürün için API anahtarları backend ortam değişkenlerinde kalır.

---

## Lisans

MIT — özgürce kullanabilir, fork edebilir, geliştirebilirsiniz.


## Kod Mimarisi

Bu sürümde tek dosyaya yığılan ek kalite sistemi katmanları ayrıştırılmıştır.

- `js/app.js`: Küçük başlangıç hook dosyası.
- `js/core/`: State, lifecycle, auth ve reset yardımcıları.
- `js/features/`: DÖF workflow, dashboard/export, AI aksiyonları, stok/fire/şikayet modülleri.
- `js/modules/platformAdmin.js`: Çok firmalı yapı, Platform Admin, Firma Yöneticisi, kurulum bekleyen firmalar.
- `js/modules/qualityScopeModules.js`: Sorumluluk matrisi, tedarikçi risk ve yetkinlik matrisi.
- `js/modules/advancedQualityTools.js`: FMEA RPN, SPC Cpk ve process mining hazırlık kayıtları.
- `js/modules/qualityModules.js`: İç tetkik, kalite kontrol, doküman yönetimi ve eğitim/iyileştirme modüllerinin ana kayıt akışları.
- `js/modules/platformRequests.js`: Dış firma kurulum başvuru formu.
- `js/modules/kpiAnalytics.js`: KPI filtreleri, trend grafikleri, Pareto ve performans metrikleri.
- `js/modules/qualityGovernance.js`: Yeni modüllerde detay, durum güncelleme, kanıt/ek ve işlem geçmişi.
- `js/modules/pdfGenerator.js`: Tek tıkla PDF indirme katmanı.
- `js/modules/bootstrap.js`: Tüm modüller yüklendikten sonra uygulamayı başlatır.

## AI Proxy Deploy (Render.com)

GitHub Pages yalnızca frontend yayınlar. Gerçek AI proxy kullanmak için `server/` klasörü Render, Railway veya Vercel gibi bir servis üzerinde çalıştırılmalıdır.

Render için temel akış:

1. Render.com üzerinde New Web Service oluştur.
2. GitHub reposunu bağla.
3. Root Directory olarak `qms_pro/server` veya repo yapına göre `server` seç.
4. Environment Variables alanına gerekli API anahtarlarını ekle.
5. Frontend içinde Bağlantı ve API Ayarları bölümünden backend endpointini yaz.

Öğrenci/demo kullanımında varsayılan Demo Akıllı Analiz modu backend gerektirmez.


## Rol ve Yetki Matrisi

| Rol | Kapsam | Yapabilir | Yapamaz |
|---|---|---|---|
| Platform Admin | Platform geneli | Firma oluşturur, Firma Yöneticisi atar, kurulum taleplerini onaylar/kapatır, firma silebilir | Firma içi DÖF/şikayet/stok/fire/cam kırılma/demo kayıtlarını göremez |
| Firma Yöneticisi | Kendi firması | Kendi firmasındaki kullanıcıları ve firma içi rolleri yönetir | Başka firmaları ve Platform Admin ayarlarını yönetemez |
| Kalite Müdürü | Kendi firması | DÖF kapatma, iptal, yeniden açma, doküman onay/revizyon süreçleri | Platform/firma hesabı yönetimi yapamaz |
| Kalite Uzmanı | Kendi firması | İç tetkik, kalite kontrol, kök neden, aksiyon ve etkinlik kontrolü süreçlerini yürütür | Platform yönetimi yapamaz |
| Operatör | Kendi firması | DÖF açar, kendi açık DÖF kaydını düzenler, kanıt ekler | DÖF kapatamaz, kalite modüllerini yönetemez |

## Çok Firmalı SaaS Simülasyonu

Bu proje canlı Supabase altyapısına geçmeden önce çok firmalı SaaS mantığını localStorage üzerinde simüle eder.

- Her firma ayrı çalışma alanı gibi davranır.
- Firma kullanıcıları yalnızca kendi firma alanındaki kalite kayıtlarını görür.
- Platform Admin, gizlilik gereği firma içi kalite kayıtlarını görmez.
- Firma kurulum başvurusu dış formdan alınır ve admin panelindeki Kurulum Bekleyen alanına düşer.
- Admin başvurudan kurum hesabı açabilir ve ilk kullanıcıyı Firma Yöneticisi olarak atar.

## KPI Test Notları

KPI paneli demo veriyle test edilirken Mayıs-Haziran 2026 tarih aralığı kullanılabilir.

Kontrol edilebilecek akışlar:

1. Demo veri yükle.
2. KPI paneline gir.
3. Tarih aralığını Mayıs-Haziran 2026 yap.
4. Bölüm filtresiyle Kalite / Üretim / Depo ayrımını test et.
5. Trend grafiği, Pareto, ortalama kapanış günü, geciken aksiyon oranı ve tekrarlayan uygunsuzluk oranını kontrol et.

## QC Otomatik Karar Testi

Kalite Kontrol Formları için örnek test:

```text
Ürün/Lot: Test Lot
Parametre: pH
Sonuç: 4.2
Birim: pH
Alt Limit: 3.2
Üst Limit: 3.8
```

Beklenen sonuç: Sistem karar alanını otomatik olarak `Uygunsuz` önerir. Bu kayıttan DÖF oluşturma butonu aktif görünür.

## Statik Panel Notu

`panel-ai`, `panel-improvement`, `panel-kpi`, `panel-qc`, `panel-audit`, `panel-docs` HTML içinde statik panel olarak bulunur. Platform Admin için ayrıca `platform-privacy-home` ve fallback olarak `panel-platform` eklenmiştir. `showPanel()` artık panel bulunamadığında uygulamayı kırmadan uyarı verir.

## Firma Yöneticisi Giriş Maili Taslak Akışı

Platform Admin yeni bir firma oluştururken artık iki ayrı e-posta mantığı kullanılır:

- QMS Pro giriş e-postası: Sisteme giriş için kullanılan platform hesabıdır.
- Kişisel e-posta: Şifre ve giriş bilgilerinin manuel gönderileceği alıcı adresidir.

Bu demo sürümde gerçek mail gönderimi yapılmaz. Sistem, firma oluşturulduğunda giriş bilgilerini içeren bir mail taslağı hazırlar ve Platform Admin bu taslağı kopyalayıp kişisel e-postaya manuel gönderebilir. Oluşturulan Firma Yöneticisi ilk girişinde geçici şifreyi değiştirmeden panele devam edemez.
