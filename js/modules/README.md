# QMS Pro JS Module Map

`app.js` artık yalnızca ana uygulama çekirdeği ve eski ekranların temel fonksiyonlarını taşır. Daha sonra eklenen büyük katmanlar ayrı dosyalara ayrıldı:

- `qualityModules.js`: İç tetkik, KK, doküman, KPI ve eğitim/iyileştirme gibi eski genişletme kodları app.js içinden ayrıldı.
- `platformRequests.js`: Dış firma kurulum başvuru formu ve admin bekleyen kurulum akışı.
- `kpiAnalytics.js`: Tarih/bölüm filtreli KPI, trend grafik, Pareto ve performans metrikleri.
- `qualityGovernance.js`: Yeni kalite modüllerinde durum, kanıt ve işlem geçmişi yönetimi.
- `pdfGenerator.js`: Tarayıcı yazdırma yerine tek tıkla PDF indirme katmanı.
- `bootstrap.js`: Tüm modüller yüklendikten sonra `init()` fonksiyonunu çalıştırır.

Supabase geçişi en sonda yapılacak; bu yapı localStorage demo mimarisini bozmadan refactor hazırlığı sağlar.

- platformAdmin.js: Platform Admin, firma/yetki, kurulum talepleri ve çok firmalı demo katmanı.
