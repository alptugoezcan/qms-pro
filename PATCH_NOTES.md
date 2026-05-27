# QMS Pro Patch Notes

## Düzeltilen başlıklar

1. `js/app.js` artık uyumluluk amaçlı boş/stub dosya.
   - Başlatma mantığı `js/core/appLifecycle.js` ve `js/modules/bootstrap.js` içine alındı.

2. `js/modules/bootstrap.js` güçlendirildi.
   - `DOMContentLoaded` bekleniyor.
   - `init()` yalnızca bir kez çalışıyor.
   - `init()` yoksa console warning veriyor.

3. Script yükleme sırası temizlendi.
   - `js/core/localRoleHelpers.js`, feature dosyalarından önceye alındı.
   - `js/app.js` artık HTML içinde yüklenmiyor.

4. DÖF normalize maliyeti azaltıldı.
   - `normalizeDofList()` tekrar tekrar tüm kayıtları map etmek yerine yalnızca normalize edilmemiş kayıtları işliyor.
   - Kayıtlara dahili `__normalizedVersion` işareti eklendi.

5. `advancedQualityTools.js` içindeki sabit metin daha güvenli hale getirildi.
   - Varsayılan durum metni: `Supabase tarafında yapılacak`

6. PDF butonları kontrol edildi.
   - Audit, QC, Document ve Improvement satır render'larında `downloadModulePdf(...)` çağrıları mevcut.

## Etkilenen dosyalar
- `index.html`
- `js/core/appLifecycle.js`
- `js/modules/bootstrap.js`
- `js/app.js`
- `js/features/dofWorkflow.js`
- `js/modules/advancedQualityTools.js`

## Ek temizlik turu

7. `js/modules/qualityModules.js` sadeleştirildi.
   - Aynı dosyada tekrar eden `saveAuditRecord`, `renderAuditPanel`, `saveQCRecord`, `renderQCPanel`, `saveDocumentRecord`, `renderDocumentPanel`, `saveImprovementRecord`, `renderImprovementPanel`, `renderKpiPanel`, `createDofFromAudit` ve `createDofFromQC` blokları temizlendi.
   - Eski override mantığı yerine tek kanonik fonksiyon seti bırakıldı.
   - Dosya yaklaşık 766 satırdan 540 satıra indirildi.
   - Satır render'larında PDF butonları korundu.
   - Rol/yetki kontrolleri ve detay modal fonksiyonları korundu.

8. Kod kontrolü tekrar yapıldı.
   - Tüm JavaScript dosyaları `node --check` ile syntax kontrolünden geçti.
   - Dosya içi duplicate top-level function declaration kalmadı.

## Portföy final eksikleri

7. `data/demoData.js` demo kapsamı kontrol edildi ve portföy için tamamlandı.
   - `responsibilityRecords`: Sorumluluk matrisi için 3 gerçekçi kayıt.
   - `supplierRecords`: Tedarikçi risk, belge ve aksiyon takibi için 3 gerçekçi kayıt.
   - `competencyRecords`: Yetkinlik/eğitim takibi için 3 gerçekçi kayıt.
   - `advancedAnalysisRecords`: FMEA/RPN, SPC Cpk ve process mining hazırlık durumunu gösteren demo kayıtları.

8. `portfolio_metni.md` yeni modüllere göre güncellendi.
   - Sorumluluk matrisi, tedarikçi risk, yetkinlik matrisi, FMEA/RPN, SPC Cpk, RBAC ve çok firmalı SaaS simülasyonu mülakat/başvuru anlatımına eklendi.

## Mobile responsive final pass

- Telefon görünümü için son override CSS bloğu eklendi.
- Topbar 360–430px ekranlarda tek kolon akışına alındı.
- Sidebar mobilde yatay kaydırılabilir modül menüsüne dönüştürüldü.
- Ana layout mobilde kolon akışına geçirildi; sidebar + main yan yana taşma yapmıyor.
- Tablo alanlarında yatay kaydırma korundu.
- Modal genişlikleri mobilde `100%` ve `calc(100vh - 16px)` sınırına alındı.
- Login ekranı, butonlar, kartlar, gridler ve formlar telefon ekranı için sıkıştırıldı.
- iOS input focus zoom riskini azaltmak için mobil input font-size 16px yapıldı.


## Hamburger mobil menü düzeltmesi
- Telefon görünümünde sidebar sıkışması kaldırıldı.
- Menü hamburger butonuna taşındı.
- Mobilde topbar sadeleştirildi.
- Dashboard metrikleri tek sütuna alınarak okunabilirlik artırıldı.
- Login ekranındaki sıkışan hero/marketing alanı telefonda sadeleştirildi.


## Mobile login-to-panel routing fix
- Telefon görünümünde girişten sonra login ekranının panel üstünde kalmasına neden olan `display: block !important` çakışması düzeltildi.
- `body:not(.app-locked) .login-screen { display:none !important; }` kuralı eklendi.
- `showApp`, `showLogin` ve `showPanel` geçişlerinde scroll pozisyonu sıfırlanıyor.
- Mobilde aktif panel artık sayfanın aşağısında kalmadan üstten başlıyor.


## Mobile compact topbar patch
- Telefon görünümünde Demo Veri / Çıkış butonları üst bardan kaldırıldı.
- Bu aksiyonlar hamburger menü içine taşındı.
- Üst bar sadece logo + hamburger olacak şekilde sadeleştirildi.
- Kayıtlar ekranındaki tablo boş satırları mobilde okunabilir hale getirildi.
- Ana içerik üst boşlukları ve başlık ölçüleri mobil için dengelendi.

## Mobile Usability Final Pass

- Added `viewport-fit=cover` and mobile theme/favicon cleanup for Safari/iPhone display.
- Simplified phone header into a compact `QMS Pro + hamburger` topbar.
- Kept secondary actions such as Demo Data and Logout inside the hamburger drawer on mobile.
- Added safe-area bottom spacing so Safari's bottom toolbar does not cover the last cards/buttons.
- Hid the long quality-scope dashboard card on phones to reduce first-screen clutter.
- Tuned dashboard KPI cards for phone readability.
- Converted the main Records screen (`Tüm Kayıtlar`) from squeezed horizontal tables into mobile record cards.
- Added readable mobile empty states for DÖF and complaint records.
- Kept desktop table view unchanged.

## Final Mobile Polish

- Desktop view was left unchanged.
- Mobile-only card views were added for stock, fire, jar breakage, complaint, audit, QC, document, improvement, responsibility, supplier, competency and FMEA/SPC tables.
- Mobile forms were forced into a single-column layout for readability.
- Mobile modals were converted to full-screen panels for detail-heavy DÖF/module records.
- Mobile action buttons were kept inside the content flow and made full-width for touch use.
- Extra safe-area bottom spacing was added for iOS Safari bottom browser controls.


## Mobile overflow + demo exit fix
- Added Demo Mode close button inside the hamburger drawer.
- Synchronized mobile Demo Data / Demo Mode Close buttons with demo state.
- Hardened mobile form inputs, date fields and 5-Why rows against horizontal overflow.
- Made mobile detail modals full-screen and safer for Safari bottom bar.
