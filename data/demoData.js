// QMS Pro — Default and demo data
// Demo records make the dashboard look complete during portfolio reviews.
function defaultStoklar() {
  return [
    {
      ad:'Karton Koli',
      ozellik:'Standart koli',
      giren:15000,
      kullanilan:6500,
      birim:'adet',
      min:2000
    }
  ];
}
function loadDemoData(showMessage = true) {
  const session = (typeof getSession === 'function') ? getSession() : null;
  const role = (typeof normalizeRole === 'function') ? normalizeRole(session?.role) : (session?.role || '');
  if(!session) {
    alert('Demo veriyi yüklemek için önce giriş yapmalısınız.');
    return false;
  }
  if(role === 'platform_admin' || (typeof isPlatformAdmin === 'function' && isPlatformAdmin())) {
    alert('Platform Admin firma verilerini veya demo kalite kayıtlarını görüntüleyemez/yükleyemez. Gizlilik için demo veri yalnızca firma içi kullanıcı rollerinde açılır.');
    return false;
  }
  demoMode = true;
  dofCounter = 9;
  dofList = [
    {
      no:'DÖF-001',
      tur:'Düzeltici',
      kaynak:'Müşteri Şikayetleri',
      upkaynak:'Son Ürün',
      bolum:'Kalite',
      urun:'Konserve Bamya 720 ml',
      tarih:'2026-05-29',
      sorumlu:'Kalite Uzmanı',
      onay:'Kalite Müdürü',
      aciklama:'Müşteri tarafından kapakta sızdırma ve vakum düşüklüğü bildirildi. Etkilenen parti: BAM-2605-A.',
      duzeltme:'İlgili parti karantinaya alındı ve numune kontrolü başlatıldı.',
      nedenler:[
        'Kapak kapama torku değişken seyretti',
        'Kapama başlığı vardiya başında doğrulanmadı',
        'Bakım kontrol listesinde tork kontrol adımı eksikti',
        'Operatör ayar değişimini kayıt altına almadı',
        'Hat başlangıç onayı standartlaştırılmadı'
      ],
      kokneden:'Metot',
      aksiyon:'Kapama tork kontrol planı revize edilecek; operatörlere hat başlangıç eğitimi verilecek; bakım kontrol listesine doğrulama adımı eklenecek.',
      dogrulama:'Beklemede',
      durum:'Açık',
      tarihOlustur:'2026-05-22'
    },
    {
      no:'DÖF-002',
      tur:'Önleyici',
      kaynak:'İç Tetkik',
      upkaynak:'Sistem',
      bolum:'Üretim',
      urun:'Soğuk Dolum Hattı',
      tarih:'2026-06-03',
      sorumlu:'Üretim Şefi',
      onay:'KYT',
      aciklama:'Etiket kontrol kayıtlarında vardiya bazlı eksik imza tespit edildi. Toplam 14 vardiyada boşluk mevcut.',
      duzeltme:'Eksik formlar vardiya sorumluları ile tamamlandı.',
      nedenler:[
        'Formlar vardiya sonunda toplandı',
        'Sorumluluk matrisi güncel değildi',
        'Yeni operatör eğitiminde form akışı net anlatılmadı',
        'Denetim sıklığı yetersizdi',
        'Dokümantasyon kontrol noktası net değildi'
      ],
      kokneden:'İnsan',
      aksiyon:'Eğitim matrisi güncellenecek; vardiya sonu doküman kontrol checklisti uygulanacak.',
      dogrulama:'Doğrulandı — Etkili',
      durum:'Kapandı',
      tarihOlustur:'2026-05-18',
      closedAt:'2026-05-27T15:30:00.000Z',
      updatedAt:'2026-05-27T15:30:00.000Z',
      effectiveness:{
        dueDate:'2026-06-06',
        responsible:'KYT',
        result:'Son 10 vardiya etiket kontrol kayıtları incelendi; eksik imza tekrarı görülmedi.',
        checkedAt:'2026-05-27T15:30:00.000Z'
      },
      attachments:[
        {
          name:'Etiket_Kontrol_Formlari_DOF002.pdf',
          type:'application/pdf',
          size:248000,
          uploadedAt:'2026-05-19T10:15:00.000Z',
          uploadedBy:'quality@qmspro.demo'
        },
        {
          name:'Egitim_Katilim_Listesi_DOF002.xlsx',
          type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          size:64200,
          uploadedAt:'2026-05-21T11:20:00.000Z',
          uploadedBy:'quality@qmspro.demo'
        }
      ]
    },
    {
      no:'DÖF-003',
      tur:'Düzeltici',
      kaynak:'Saha Denetimi',
      upkaynak:'Ekipman-Altyapı',
      bolum:'Bakım',
      urun:'Pastörizasyon çıkış bandı',
      tarih:'2026-06-01',
      sorumlu:'Bakım Teknikeri',
      onay:'Üretim Müdürü',
      aciklama:'Pastörizasyon çıkış bandında kavanoz devrilmesine bağlı kırılma riski gözlendi. Saatte ortalama 4-5 kavanoz etkileniyor.',
      duzeltme:'Hat hızı düşürüldü ve ürün geçişi geçici olarak manuel izlendi.',
      nedenler:[
        'Kılavuz ray açıklığı ürün cinsine göre ayarlanmadı',
        'Ürün değişiminde ayar doğrulaması yapılmadı',
        'Standart ayar parametresi görünür değildi',
        'Bakım/üretim geçiş kontrolü zayıftı',
        'Ürün değişim prosedürü yeterince detaylı değildi'
      ],
      kokneden:'Ekipman',
      aksiyon:'Kılavuz ray ayar standardı oluşturulacak; ürün cinsine göre görsel ayar kartı hatta asılacak.',
      dogrulama:'Beklemede',
      durum:'Açık',
      tarihOlustur:'2026-05-24'
    },
    {
      no:'DÖF-004',
      tur:'Düzeltici',
      kaynak:'Belgelendirme Tetkiki',
      upkaynak:'Hammadde',
      bolum:'Satınalma',
      urun:'Domates Ham Madde',
      tarih:'2026-06-05',
      sorumlu:'Satınalma Uzmanı',
      onay:'Kalite Müdürü',
      aciklama:'Tedarikçiden gelen domates partisinde (LOT: TOM-260501) Brix değeri spesifikasyon altında, renk indeksi standart dışı bulundu.',
      duzeltme:'Parti geri çevrildi, alternatif tedarikçiden acil sipariş açıldı.',
      nedenler:[
        'Tedarikçi CoA değerleri kabul edildi, giriş kontrolü yapılmadı',
        'Giriş kalite kontrol prosedürü Brix ölçümünü zorunlu kılmıyordu',
        'Tedarikçi değerlendirme skorunda bu parametre yer almıyordu',
        'KKN giriş noktası dökümantasyonu eksikti',
        'HACCP planı hammadde kabul kriterleri güncel değildi'
      ],
      kokneden:'Metot',
      aksiyon:'Giriş KKN prosedürü revize edilecek; Brix ve renk ölçümü zorunlu hale getirilecek; tedarikçi değerlendirme formu güncellenecek.',
      dogrulama:'Beklemede',
      durum:'Açık',
      tarihOlustur:'2026-05-27'
    },
    {
      no:'DÖF-005',
      tur:'Önleyici',
      kaynak:'Çalışan',
      upkaynak:'Çalışan',
      bolum:'Üretim',
      urun:'Genel Üretim Alanı',
      tarih:'2026-06-08',
      sorumlu:'İnsan Kaynakları',
      onay:'Üst Yönetim',
      aciklama:'Yeni işe başlayan 3 operatörün GMP (İyi Üretim Uygulamaları) eğitimini almadan üretime dahil olduğu tespit edildi.',
      duzeltme:'İlgili operatörler geçici olarak eğitimli personel gözetiminde çalıştırıldı.',
      nedenler:[
        'İşe alım süreci ile kalite eğitim süreci koordineli değildi',
        'Eğitim tamamlanmadan üretime alınmama kuralı yazılı prosedürde yoktu',
        'İK ile Kalite arasında bildirim akışı tanımlı değildi',
        'Eğitim takip formu giriş yetkilendirmesine bağlı değildi',
        'Yönetim sistemi eğitim modülü pasif durumdaydı'
      ],
      kokneden:'İnsan',
      aksiyon:'Eğitim tamamlanmadan hat yetkilendirmesi verilmeyecek; İK-Kalite bildirim akışı prosedüre eklenecek; eğitim takip sistemi aktif hale getirilecek.',
      dogrulama:'Beklemede',
      durum:'Açık',
      tarihOlustur:'2026-05-30'
    },
    {
      no:'DÖF-006',
      tur:'Düzeltici',
      kaynak:'Müşteri Tetkiki',
      upkaynak:'Son Ürün',
      bolum:'Kalite',
      urun:'Kornişon Turşu 370cc',
      tarih:'2026-06-10',
      sorumlu:'Kalite Kontrol Uzmanı',
      onay:'Kalite Müdürü',
      aciklama:'Müşteri tetkikinde son ürün net ağırlık değerlerinde ±8 g sapma gözlemlendi. ISO 9001 ölçüm yönetimi gerekliliklerine uyumsuzluk.',
      duzeltme:'Gramaj ayarı yapıldı, etkilenen vardiya ürünleri ayrıldı.',
      nedenler:[
        'Dolum başlığı kalibrasyon periyodu aşıldı',
        'Kalibrasyon takip çizelgesi ekipmana göre güncel değildi',
        'Operatör gramaj sapmasını raporlamamıştı',
        'Hat içi ağırlık kontrolü sıklığı yetersizdi',
        'Ölçüm yönetimi prosedürü revize edilmemişti'
      ],
      kokneden:'Ölçüm',
      aksiyon:'Tüm dolum başlıkları kalibre edilecek; kalibrasyon takvimi ekipmana özel düzenlenecek; hat içi kontrol sıklığı artırılacak.',
      dogrulama:'Doğrulandı — Etkili',
      durum:'Kapandı',
      tarihOlustur:'2026-05-15',
      closedAt:'2026-05-24T16:10:00.000Z',
      updatedAt:'2026-05-24T16:10:00.000Z',
      effectiveness:{
        dueDate:'2026-05-24',
        responsible:'Kalite Kontrol Uzmanı',
        result:'3 vardiya boyunca net ağırlık kayıtları izlenmiş, ±8 g sapma tekrarlamamıştır. Kalibrasyon sonrası değerler kabul limitleri içindedir.',
        checkedAt:'2026-05-24T16:10:00.000Z'
      },
      attachments:[
        {
          name:'Kalibrasyon_Formu_DOF006.pdf',
          type:'application/pdf',
          size:312000,
          uploadedAt:'2026-05-16T09:30:00.000Z',
          uploadedBy:'quality@qmspro.demo'
        },
        {
          name:'Net_Agirlik_Kontrol_Cizelgesi_DOF006.xlsx',
          type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          size:78500,
          uploadedAt:'2026-05-22T14:05:00.000Z',
          uploadedBy:'quality@qmspro.demo'
        },
        {
          name:'Dolum_Basligi_Ayar_Fotografi_DOF006.jpg',
          type:'image/jpeg',
          size:420000,
          uploadedAt:'2026-05-16T10:00:00.000Z',
          uploadedBy:'quality@qmspro.demo'
        }
      ]
    },
    {
      no:'DÖF-007',
      tur:'Önleyici',
      kaynak:'İç Tetkik',
      upkaynak:'Ortam',
      bolum:'Üretim',
      urun:'Soğuk Depo',
      tarih:'2026-06-12',
      sorumlu:'Depo Sorumlusu',
      onay:'Kalite Müdürü',
      aciklama:'Soğuk depo sıcaklık kayıtlarında 3 gün boyunca +6°C üzeri değer gözlemlendi. HACCP kritik limiti aşımı.',
      duzeltme:'Soğutma ünitesi acil servis çağrıldı; ürünler diğer depoya taşındı.',
      nedenler:[
        'Soğutma kompresörü bakımı planlandığı halde ertelendi',
        'Sıcaklık alarm sistemi devre dışıydı',
        'Gece vardiyasında sıcaklık takibi yapılmıyordu',
        'Yedek soğutma ünitesi hazır bulundurulmuyordu',
        'Ekipman bakım planı soğuk depoyu kapsamamıştı'
      ],
      kokneden:'Ekipman',
      aksiyon:'Soğuk depo bakım planı revize edilecek; sıcaklık alarm sistemi aktif hale getirilecek; gece vardiyası izleme protokolü oluşturulacak.',
      dogrulama:'Beklemede',
      durum:'Açık',
      tarihOlustur:'2026-06-01'
    },
    {
      no:'DÖF-008',
      tur:'Düzeltici',
      kaynak:'Tedarikçi',
      upkaynak:'Yardımcı Malzeme',
      bolum:'Satınalma',
      urun:'Ambalaj Etiketi',
      tarih:'2026-06-15',
      sorumlu:'Satınalma',
      onay:'KYT',
      aciklama:'Tedarikçiden gelen etiket partisinde (%LOT: ETK-2606) baskı rengi tutarsızlığı ve son kullanma tarihi alanında okunaksızlık tespit edildi.',
      duzeltme:'Parti iade edildi, mevcut stoktan geçici üretim sürdürüldü.',
      nedenler:[
        'Tedarikçi baskı kalite kontrolü yetersizdi',
        'Malzeme kabulünde baskı kalitesi kontrol parametresi yoktu',
        'Tedarikçi onay süreci baskı numunesi gerektirmiyordu',
        'Alternatif tedarikçi değerlendirmesi yapılmamıştı',
        'Ambalaj malzeme spesifikasyonu güncel değildi'
      ],
      kokneden:'Malzeme',
      aksiyon:'Tedarikçi onay protokolüne baskı numunesi onayı eklenecek; malzeme kabul formu güncellenecek; 2. tedarikçi yeterlendirmesi başlatılacak.',
      dogrulama:'Beklemede',
      durum:'Açık',
      tarihOlustur:'2026-06-05'
    }
  ];
  sikList = [
    {
      no:1,
      musteri:'Ege Retail A.Ş.',
      kategori:'F',
      konu:'Kapakta sızdırma',
      miktar:'1.2',
      ay:'Mayıs',
      mem:'Değerlendiriliyor',
      dof:'Evet',
      detay:'Raf kontrolünde 6 adet üründe vakum düşüklüğü bildirilmiştir.'
    },
    {
      no:2,
      musteri:'Marmara Gıda Dağıtım',
      kategori:'D',
      konu:'Etiket baskı silikliği',
      miktar:'0.4',
      ay:'Mayıs',
      mem:'Sağlandı',
      dof:'Hayır',
      detay:'İkinci ambalaj üzerinde lot okunabilirliği düşük bulunmuştur.'
    },
    {
      no:3,
      musteri:'Metro Toptan A.Ş.',
      kategori:'F',
      konu:'Cam parçacığı şüphesi',
      miktar:'0.8',
      ay:'Haziran',
      mem:'Sağlanamadı',
      dof:'Evet',
      detay:'1 adet tüketici, üründe cam kırığı olduğunu bildirdi. Kalan stok karantinaya alındı.'
    },
    {
      no:4,
      musteri:'Lidl TR',
      kategori:'K',
      konu:'pH değeri sapması',
      miktar:'2.1',
      ay:'Haziran',
      mem:'Değerlendiriliyor',
      dof:'Evet',
      detay:'Turşu partisinde pH 3.8 yerine 4.2 ölçüldü. Raf stabilitesi sorgulanıyor.'
    },
    {
      no:5,
      musteri:'Migros Ticaret A.Ş.',
      kategori:'D',
      konu:'Gramaj eksiği',
      miktar:'0.6',
      ay:'Mayıs',
      mem:'Sağlandı',
      dof:'Hayır',
      detay:'Net ağırlık 370g olması gereken üründe 358-362g arasında değerler raporlanmış.'
    }
  ];
  stoklar = [
    {
      ad:'Karton Koli',
      ozellik:'12x720 ml',
      giren:15000,
      kullanilan:6500,
      birim:'adet',
      min:2000
    },
    {
      ad:'Metal Kapak',
      ozellik:'Twist-off 82 mm',
      giren:32000,
      kullanilan:30250,
      birim:'adet',
      min:3500
    },
    {
      ad:'Cam Kavanoz',
      ozellik:'720 ml',
      giren:28000,
      kullanilan:17600,
      birim:'adet',
      min:4000
    },
    {
      ad:'Salamura Tuz',
      ozellik:'Rafine',
      giren:900,
      kullanilan:720,
      birim:'kg',
      min:250
    },
    {
      ad:'Etiket Rulosu',
      ozellik:'Bamya 720 ml',
      giren:12000,
      kullanilan:11400,
      birim:'adet',
      min:1500
    },
    {
      ad:'Sitrik Asit',
      ozellik:'Gıda kalitesi',
      giren:500,
      kullanilan:420,
      birim:'kg',
      min:100
    },
    {
      ad:'Şeker',
      ozellik:'Kristal',
      giren:1200,
      kullanilan:980,
      birim:'kg',
      min:300
    },
    {
      ad:'PET Şişe',
      ozellik:'500ml',
      giren:8000,
      kullanilan:7800,
      birim:'adet',
      min:1000
    },
    {
      ad:'Streç Film',
      ozellik:'Palet sarma',
      giren:180,
      kullanilan:160,
      birim:'rulo',
      min:20
    },
    {
      ad:'Koruyucu Eldiven',
      ozellik:'L-XL karışık',
      giren:600,
      kullanilan:590,
      birim:'çift',
      min:100
    }
  ];
  fireler = [
    {
      urun:'Konserve Bamya',
      hat:'A Hattı',
      fire:185,
      islem:4200,
      operator:'Vardiya 1',
      tarih:'2026-05-20',
      aciklama:'Ayıklama sonrası kalite dışı ürün ayrıldı.'
    },
    {
      urun:'Közlenmiş Biber',
      hat:'B Hattı',
      fire:310,
      islem:5200,
      operator:'Vardiya 2',
      tarih:'2026-05-21',
      aciklama:'Kabuk soyma verimi düşük seyretti.'
    },
    {
      urun:'Turşu Karışık',
      hat:'A Hattı',
      fire:90,
      islem:3600,
      operator:'Vardiya 1',
      tarih:'2026-05-22',
      aciklama:'Boyut dışı hammadde ayrımı.'
    },
    {
      urun:'Konserve Mısır',
      hat:'C Hattı',
      fire:260,
      islem:4300,
      operator:'Vardiya 3',
      tarih:'2026-05-23',
      aciklama:'Dolum başlangıcında gramaj sapması.'
    },
    {
      urun:'Kornişon Turşu',
      hat:'B Hattı',
      fire:145,
      islem:6800,
      operator:'Vardiya 2',
      tarih:'2026-05-24',
      aciklama:'Boyut elenme kayıpları.'
    },
    {
      urun:'Sun Dried Domates',
      hat:'D Hattı',
      fire:420,
      islem:3100,
      operator:'Vardiya 1',
      tarih:'2026-05-25',
      aciklama:'Kurutma sonrası fire oranı yüksek — nem içeriği standart üstü.'
    },
    {
      urun:'Konserve Fasulye',
      hat:'A Hattı',
      fire:195,
      islem:5500,
      operator:'Vardiya 2',
      tarih:'2026-05-26',
      aciklama:'Haşlama öncesi ayıklama kaybı.'
    },
    {
      urun:'Közlenmiş Biber',
      hat:'C Hattı',
      fire:380,
      islem:4900,
      operator:'Vardiya 3',
      tarih:'2026-05-27',
      aciklama:'Kabuk soyma verimsizliği tekrarlandı — C hattı sorun kaynağı şüphesi.'
    },
    {
      urun:'Turşu Karışık',
      hat:'B Hattı',
      fire:110,
      islem:4100,
      operator:'Vardiya 1',
      tarih:'2026-05-28',
      aciklama:'Salamura hazırlık kayıpları.'
    },
    {
      urun:'Sun Dried Domates',
      hat:'D Hattı',
      fire:390,
      islem:2900,
      operator:'Vardiya 2',
      tarih:'2026-05-29',
      aciklama:'D hattı kurutma süresi sapması devam ediyor.'
    },
    {
      urun:'Konserve Bamya',
      hat:'A Hattı',
      fire:210,
      islem:4600,
      operator:'Vardiya 3',
      tarih:'2026-05-30',
      aciklama:'Boyut standardı dışı ürün.'
    },
    {
      urun:'Kornişon Turşu',
      hat:'C Hattı',
      fire:290,
      islem:5100,
      operator:'Vardiya 2',
      tarih:'2026-06-01',
      aciklama:'C hattı boyut eleme kaybı yüksek.'
    }
  ];
  kavlar = [
    {
      urun:'Konserve Bamya',
      cins:'720cc',
      islem:18000,
      kirilan:8,
      yer:'Pastörizeye giden banttan',
      tarih:'2026-05-20'
    },
    {
      urun:'Közlenmiş Biber',
      cins:'370cc',
      islem:22000,
      kirilan:5,
      yer:'Dolum masasından düştü',
      tarih:'2026-05-21'
    },
    {
      urun:'Konserve Bamya',
      cins:'720cc',
      islem:16000,
      kirilan:6,
      yer:'Pastörizeye giden banttan',
      tarih:'2026-05-22'
    },
    {
      urun:'Turşu Karışık',
      cins:'1000cc',
      islem:12000,
      kirilan:4,
      yer:'Üç yollu banttan düştü',
      tarih:'2026-05-23'
    },
    {
      urun:'Kornişon Turşu',
      cins:'370cc',
      islem:19000,
      kirilan:11,
      yer:'Kapamaya verilen paletten',
      tarih:'2026-05-24'
    },
    {
      urun:'Sun Dried Domates',
      cins:'314cc Köşeli',
      islem:9500,
      kirilan:3,
      yer:'Dolum masasından düştü',
      tarih:'2026-05-25'
    },
    {
      urun:'Konserve Bamya',
      cins:'720cc',
      islem:17500,
      kirilan:9,
      yer:'Pastörizeye giden banttan',
      tarih:'2026-05-26'
    },
    {
      urun:'Konserve Fasulye',
      cins:'500cc',
      islem:14000,
      kirilan:6,
      yer:'Salamuraya giden banttan',
      tarih:'2026-05-27'
    },
    {
      urun:'Közlenmiş Biber',
      cins:'370cc',
      islem:20500,
      kirilan:7,
      yer:'Dolum masasından düştü',
      tarih:'2026-05-28'
    },
    {
      urun:'Kornişon Turşu',
      cins:'370cc',
      islem:18500,
      kirilan:14,
      yer:'Kapamaya verilen paletten',
      tarih:'2026-05-29'
    },
    {
      urun:'Turşu Karışık',
      cins:'1000cc',
      islem:11000,
      kirilan:5,
      yer:'Üç yollu banttan düştü',
      tarih:'2026-05-30'
    },
    {
      urun:'Konserve Bamya',
      cins:'720cc',
      islem:19000,
      kirilan:7,
      yer:'Pastörizeye giden banttan',
      tarih:'2026-06-01'
    }
  ];
  auditRecords = [
    {
      id:'AUD-001',
      date:'2026-05-18',
      type:'İç Tetkik',
      department:'Üretim',
      auditor:'Kalite Uzmanı',
      clause:'ISO 9001 8.5',
      finding:'Minör Uygunsuzluk',
      note:'Dolum başlangıç kontrol formunda iki vardiyada imza eksikliği tespit edildi.',
      status:'DÖF Bekliyor',
      dof:'DÖF açılmalı'
    },
    {
      id:'AUD-002',
      date:'2026-05-20',
      type:'Görsel Denetim',
      department:'Depo',
      auditor:'Kalite Müdürü',
      clause:'FSSC PRP - Depolama',
      finding:'Gözlem',
      note:'Palet etiketlerinin okunabilirliği bazı alanlarda düşük.',
      status:'İzlemede',
      dof:'DÖF gerekmez'
    },
    {
      id:'AUD-003',
      date:'2026-05-24',
      type:'Uygunluk Kontrolü',
      department:'Kalite',
      auditor:'KYT',
      clause:'ISO 9001 7.5',
      finding:'İyileştirme Fırsatı',
      note:'Doküman gözden geçirme tarihleri dashboard üzerinden takip edilebilir hale getirilmeli.',
      status:'Açık',
      dof:'CIP açıldı'
    }
  ];
  qcRecords = [
    {
      id:'QC-001',
      date:'2026-05-20',
      type:'Son Ürün Kontrol',
      product:'Kornişon Turşu LOT-KT2605',
      parameter:'pH',
      result:'3.62',
      unit:'pH',
      lowerLimit:'3.20',
      upperLimit:'3.80',
      specText:'3.20 - 3.80 pH',
      sampleSize:'n=5',
      equipment:'Kalibre pH metre',
      decision:'Uygun',
      note:'Spesifikasyon içinde.',
      inspector:'Kalite Uzmanı'
    },
    {
      id:'QC-002',
      date:'2026-05-21',
      type:'Proses Kontrol',
      product:'Konserve Bamya LOT-BAM2605',
      parameter:'Vakum',
      result:'-0.18',
      unit:'bar',
      lowerLimit:'-0.45',
      upperLimit:'-0.25',
      specText:'-0.45 - -0.25 bar',
      sampleSize:'n=10',
      equipment:'Vakum ölçer',
      decision:'Tekrar Kontrol',
      note:'Kapama torku ile birlikte izlenmeli.',
      inspector:'Kalite Kontrol'
    },
    {
      id:'QC-003',
      date:'2026-05-22',
      type:'Giriş Kalite Kontrol',
      product:'Metal Kapak LOT-MK2605',
      parameter:'Görsel kontrol',
      result:'Baskı sapması',
      unit:'adet',
      lowerLimit:'',
      upperLimit:'0',
      specText:'0 adet kritik kusur',
      sampleSize:'n=125',
      equipment:'Görsel kontrol masası',
      decision:'Uygunsuz',
      note:'Tedarikçi iadesi önerildi.',
      inspector:'Satınalma + Kalite'
    }
  ];
  documentRecords = [
    {
      code:'QMS-SOP-001',
      title:'DÖF / CAPA Prosedürü',
      type:'SOP',
      rev:'01',
      owner:'KYT',
      status:'Yürürlükte',
      review:'2026-09-01',
      preparedBy:'Kalite Uzmanı',
      checkedBy:'KYT',
      approvedBy:'Kalite Müdürü',
      issuedAt:'2026-01-10',
      revisedAt:'2026-05-10',
      revisionReason:'Etkinlik kontrolü adımı detaylandırıldı.',
      fileRef:'QMS-SOP-001_rev01.pdf',
      history:[
        {
          at:'2026-05-10T09:00:00.000Z',
          rev:'01',
          status:'Yürürlükte',
          actor:'Kalite Müdürü',
          preparedBy:'Kalite Uzmanı',
          checkedBy:'KYT',
          approvedBy:'Kalite Müdürü',
          reason:'Etkinlik kontrolü adımı detaylandırıldı.'
        },
        {
          at:'2026-01-10T09:00:00.000Z',
          rev:'00',
          status:'Yürürlükte',
          actor:'KYT',
          preparedBy:'KYT',
          checkedBy:'Kalite Müdürü',
          approvedBy:'Genel Müdür',
          reason:'İlk yayın.'
        }
      ]
    },
    {
      code:'QMS-FRM-014',
      title:'Kapak Kapama Kontrol Formu',
      type:'Form',
      rev:'00',
      owner:'Kalite Müdürü',
      status:'Revizyon Bekliyor',
      review:'2026-06-15',
      preparedBy:'Kalite Kontrol',
      checkedBy:'Kalite Uzmanı',
      approvedBy:'Beklemede',
      issuedAt:'2026-02-01',
      revisedAt:'2026-02-01',
      revisionReason:'Tork ve vakum doğrulama alanları eklenecek.',
      fileRef:'QMS-FRM-014_rev00.xlsx',
      history:[
        {
          at:'2026-02-01T09:00:00.000Z',
          rev:'00',
          status:'Revizyon Bekliyor',
          actor:'Kalite Kontrol',
          preparedBy:'Kalite Kontrol',
          checkedBy:'Kalite Uzmanı',
          approvedBy:'Beklemede',
          reason:'Tork ve vakum doğrulama alanları eklenecek.'
        }
      ]
    },
    {
      code:'QMS-TLM-008',
      title:'Cam Kırılma Müdahale Talimatı',
      type:'Talimat',
      rev:'02',
      owner:'Üretim + Kalite',
      status:'Yürürlükte',
      review:'2026-12-01',
      preparedBy:'Üretim Şefi',
      checkedBy:'KYT',
      approvedBy:'Kalite Müdürü',
      issuedAt:'2025-09-01',
      revisedAt:'2026-04-18',
      revisionReason:'Pastörizasyon hattı cam izolasyon adımı eklendi.',
      fileRef:'QMS-TLM-008_rev02.pdf',
      history:[
        {
          at:'2026-04-18T09:00:00.000Z',
          rev:'02',
          status:'Yürürlükte',
          actor:'Kalite Müdürü',
          preparedBy:'Üretim Şefi',
          checkedBy:'KYT',
          approvedBy:'Kalite Müdürü',
          reason:'Pastörizasyon hattı cam izolasyon adımı eklendi.'
        }
      ]
    }
  ];
  improvementRecords = [
    {
      id:'IMP-001',
      type:'Eğitim',
      title:'Cam kırılma farkındalık eğitimi',
      owner:'Kalite Uzmanı',
      due:'2026-06-10',
      status:'Planlandı',
      impact:'Cam kırılma olaylarını azaltma',
      note:'Dolum ve pastörizasyon hattı operatörleri için.'
    },
    {
      id:'IMP-002',
      type:'İyileştirme Projesi',
      title:'D hattı kurutma fire azaltma',
      owner:'Üretim + Bakım',
      due:'2026-06-20',
      status:'Devam Ediyor',
      impact:'Fire oranı düşürme',
      note:'Sun dried domates hattındaki nem ve süre sapmaları izlenecek.'
    },
    {
      id:'IMP-003',
      type:'Süreç Haritalama',
      title:'Şikayetten DÖF açma akışı',
      owner:'KYT',
      due:'2026-06-18',
      status:'Planlandı',
      impact:'Yanıt süresini kısaltma',
      note:'Müşteri şikayeti → değerlendirme → DÖF akışı görselleştirilecek.'
    }
  ];

  // Demo kalite modülleri boş görünmesin diye ek güvence kayıtları.
  // Bu bölüm özellikle KPI panelindeki İç Tetkik / KK / Eğitim kartlarını dolu gösterir.
  if(!Array.isArray(auditRecords) || auditRecords.length < 3) {
    auditRecords = [
      ...(Array.isArray(auditRecords) ? auditRecords : []),
      {
        id:'AUD-003',
        date:'2026-05-24',
        type:'Uygunluk Kontrolü',
        department:'Kalite',
        auditor:'KYT',
        clause:'FSSC 22000 PRP 10.3',
        finding:'İyileştirme Fırsatı',
        note:'Cam kırılma olaylarında vardiya bazlı görsel doğrulama sıklığı artırılabilir.',
        status:'İzlemede',
        dof:'DÖF gerekmez',
        owner:'Kalite Müdürü',
        dueDate:'2026-06-12',
        history:[
          {at:'2026-05-24T10:00:00.000Z', action:'Bulgu açıldı', actor:'KYT', note:'İyileştirme fırsatı olarak kaydedildi.'}
        ]
      }
    ];
  }
  if(!Array.isArray(qcRecords) || qcRecords.length < 3) {
    qcRecords = [
      ...(Array.isArray(qcRecords) ? qcRecords : []),
      {
        id:'QC-003',
        date:'2026-05-25',
        type:'Giriş Kalite Kontrol',
        product:'Cam Kavanoz 370cc LOT-CAM2605',
        parameter:'Görsel kusur oranı',
        result:'1.8',
        unit:'%',
        lowerLimit:'0',
        upperLimit:'1.0',
        specText:'0 - 1.0 %',
        sampleSize:'n=125',
        equipment:'Görsel kontrol masası',
        decision:'Uygunsuz',
        note:'Kabul limitinin üzerinde çizik/kılcal çatlak tespit edildi.',
        inspector:'Kalite Kontrol',
        status:'DÖF Açılmalı',
        owner:'Kalite Uzmanı',
        dueDate:'2026-06-03',
        history:[
          {at:'2026-05-25T13:20:00.000Z', action:'KK kaydı açıldı', actor:'Kalite Kontrol', note:'Tedarikçi lotu için uygunsuzluk kaydedildi.'}
        ]
      }
    ];
  }
  if(!Array.isArray(improvementRecords) || improvementRecords.length < 4) {
    improvementRecords = [
      ...(Array.isArray(improvementRecords) ? improvementRecords : []),
      {
        id:'IMP-004',
        type:'Çapraz Fonksiyonlu Ekip',
        title:'Kapak vakum sapması hızlı aksiyon ekibi',
        owner:'Kalite + Bakım + Üretim',
        due:'2026-06-14',
        dueDate:'2026-06-14',
        status:'Devam Ediyor',
        impact:'Vakum kaynaklı şikayetleri azaltma',
        note:'Kalite, bakım ve üretim temsilcileri haftalık aksiyon takibi yapacak.',
        history:[
          {at:'2026-05-26T09:00:00.000Z', action:'Ekip oluşturuldu', actor:'Kalite Müdürü', note:'Çapraz fonksiyonlu ekip başlatıldı.'}
        ]
      }
    ];
  }

  // Yönetim sistemi kapsam kayıtları: görseldeki kalite liderliği, tedarikçi ve yetkinlik alanlarını demo içinde gösterir.
  responsibilityRecords = [
    {
      id:'RACI-001',
      process:'DÖF/CAPA kapanış onayı',
      owner:'Kalite Müdürü',
      support:'Kalite Uzmanı + Üretim Şefi',
      authority:'Onaylar',
      reviewDate:'2026-06-20',
      status:'Aktif',
      note:'Kapatma öncesi etkinlik kontrol kanıtı ve aksiyon tamamlanma durumu doğrulanır.',
      createdAt:'2026-05-20T09:00:00.000Z',
      createdBy:'Firma Yöneticisi Demo'
    },
    {
      id:'RACI-002',
      process:'Doküman revizyon ve yayın süreci',
      owner:'KYT',
      support:'İlgili departman sorumluları',
      authority:'İnceler',
      reviewDate:'2026-06-05',
      status:'Gözden Geçirme Gerekli',
      note:'Revizyon bekleyen prosedürler aylık yönetim toplantısında ele alınır.',
      createdAt:'2026-05-21T09:30:00.000Z',
      createdBy:'Kalite Müdürü Demo'
    },
    {
      id:'RACI-003',
      process:'Tedarikçi uygunsuzluk takibi',
      owner:'Satınalma Uzmanı',
      support:'Kalite Kontrol',
      authority:'Uygular',
      reviewDate:'2026-06-12',
      status:'Aktif',
      note:'Eksik belge veya uygunsuz lotlarda tedarikçi aksiyonu açılır.',
      createdAt:'2026-05-23T10:00:00.000Z',
      createdBy:'Kalite Uzmanı Demo'
    }
  ];

  supplierRecords = [
    {
      id:'SUP-001',
      name:'Ege Cam Ambalaj',
      category:'Ambalaj',
      risk:'Yüksek',
      approval:'Şartlı Onaylı',
      documentStatus:'Eksik Belge',
      evalDate:'2026-05-25',
      score:72,
      owner:'Satınalma + Kalite',
      actionStatus:'Aksiyon Açık',
      action:'370cc kavanoz lotunda görsel kusur oranı limit üstü. Güncel CoA ve düzeltici faaliyet raporu istenecek.',
      createdAt:'2026-05-25T13:30:00.000Z',
      createdBy:'Kalite Kontrol'
    },
    {
      id:'SUP-002',
      name:'Fresh Tomato Farming',
      category:'Hammadde',
      risk:'Orta',
      approval:'Onaylı',
      documentStatus:'Süresi Yaklaşıyor',
      evalDate:'2026-05-18',
      score:84,
      owner:'Satınalma',
      actionStatus:'Takipte',
      action:'Pestisit analiz sertifikası yenileme tarihi takip edilecek.',
      createdAt:'2026-05-18T11:20:00.000Z',
      createdBy:'Satınalma Uzmanı'
    },
    {
      id:'SUP-003',
      name:'Akdeniz Lojistik',
      category:'Lojistik',
      risk:'Düşük',
      approval:'Onaylı',
      documentStatus:'Tam',
      evalDate:'2026-05-15',
      score:91,
      owner:'Lojistik + Kalite',
      actionStatus:'Aksiyon Yok',
      action:'Soğuk zincir kayıtları aylık olarak kontrol edilir.',
      createdAt:'2026-05-15T08:45:00.000Z',
      createdBy:'Kalite Müdürü'
    }
  ];

  competencyRecords = [
    {
      id:'CMP-001',
      person:'Ayşe Operatör',
      role:'Üretim Operatörü',
      topic:'GMP ve hijyen uygulamaları',
      level:'Yetkin',
      result:'Uygun',
      date:'2026-05-20',
      due:'2026-11-20',
      evaluator:'Kalite Uzmanı',
      status:'Geçerli',
      note:'Uygulamalı hat kontrolünde uygun bulundu.',
      createdAt:'2026-05-20T12:00:00.000Z',
      createdBy:'Kalite Uzmanı Demo'
    },
    {
      id:'CMP-002',
      person:'Mehmet Vardiya',
      role:'Vardiya Sorumlusu',
      topic:'Cam kırılma prosedürü',
      level:'Gözetimli',
      result:'Tekrar Eğitim Gerekli',
      date:'2026-05-22',
      due:'2026-06-02',
      evaluator:'KYT',
      status:'Eksik',
      note:'Kırılma sonrası alan izolasyonu adımlarında eksik uygulama görüldü.',
      createdAt:'2026-05-22T14:00:00.000Z',
      createdBy:'KYT'
    },
    {
      id:'CMP-003',
      person:'Deniz KK',
      role:'Kalite Kontrol Uzmanı',
      topic:'pH metre kalibrasyonu ve sonuç değerlendirme',
      level:'Eğitici',
      result:'Uygun',
      date:'2026-05-24',
      due:'2026-12-24',
      evaluator:'Kalite Müdürü',
      status:'Geçerli',
      note:'Yeni çalışanlara pratik eğitim verebilir.',
      createdAt:'2026-05-24T10:00:00.000Z',
      createdBy:'Kalite Müdürü Demo'
    }
  ];



  advancedAnalysisRecords = [
    {
      id:'FMEA-SPC-001',
      process:'Kapak kapama hattı',
      failureMode:'Vakum düşüklüğü',
      severity:8,
      occurrence:5,
      detection:4,
      rpn:160,
      spcMetric:'Vakum değeri',
      cpk:1.12,
      processMiningStatus:'Event log taslağı hazır',
      owner:'Kalite + Bakım',
      action:'Kapak tork kontrol frekansı artırılacak; düşük vakum DÖF kayıtları proses adımlarıyla eşleştirilecek.',
      priority:'Kritik',
      date:'2026-05-25',
      createdAt:'2026-05-25T15:10:00.000Z',
      createdBy:'Kalite Müdürü Demo'
    },
    {
      id:'FMEA-SPC-002',
      process:'Domates pulpu giriş kontrolü',
      failureMode:'Brix spesifikasyon dışı',
      severity:7,
      occurrence:4,
      detection:3,
      rpn:84,
      spcMetric:'Brix',
      cpk:1.38,
      processMiningStatus:'Demo analiz',
      owner:'Kalite Kontrol',
      action:'Tedarikçi lot bazlı trend izlenecek; sapma tekrarlanırsa tedarikçi aksiyonu açılacak.',
      priority:'Orta',
      date:'2026-05-23',
      createdAt:'2026-05-23T11:40:00.000Z',
      createdBy:'Kalite Kontrol'
    },
    {
      id:'FMEA-SPC-003',
      process:'Etiketleme prosesi',
      failureMode:'Etiket kayması ve okunaksız SKT alanı',
      severity:6,
      occurrence:6,
      detection:4,
      rpn:144,
      spcMetric:'Etiket pozisyon sapması',
      cpk:1.24,
      processMiningStatus:'Supabase tarafında yapılacak',
      owner:'Üretim + Kalite',
      action:'Görsel kontrol noktası ve makine ayar kayıtları process mining event log yapısına taşınacak.',
      priority:'Yüksek',
      date:'2026-05-22',
      createdAt:'2026-05-22T16:20:00.000Z',
      createdBy:'Kalite Uzmanı Demo'
    }
  ];

  if(typeof saveState === 'function') saveState();

  const safeRun = (fnName) => {
    try {
      if(typeof window[fnName] === 'function') window[fnName]();
    } catch(err) {
      console.warn('Demo veri yüklendi, fakat render adımı atlandı:', fnName, err);
    }
  };

  safeRun('refreshStokSelect');
  safeRun('renderStokTable');
  safeRun('renderFireAnaliz');
  safeRun('renderKavAnaliz');
  safeRun('renderKayitlar');
  safeRun('renderSikayetPanel');
  safeRun('renderAuditPanel');
  safeRun('renderQCPanel');
  safeRun('renderDocumentPanel');
  safeRun('renderResponsibilityPanel');
  safeRun('renderSupplierPanel');
  safeRun('renderCompetencyPanel');
  safeRun('renderAdvancedAnalysisPanel');
  safeRun('renderKpiPanel');
  safeRun('renderImprovementPanel');
  safeRun('updateQualityScopeDashboard');
  safeRun('updateQualityScopeBadges');
  safeRun('updateDashboard');
  safeRun('updateBadges');
  safeRun('updateSessionUI');

  try {
    if(typeof closeRoleAdminModal === 'function') closeRoleAdminModal();
    if(typeof showPanel === 'function') showPanel('dashboard', null);
  } catch(err) {}

  if(showMessage && typeof showToast === 'function') showToast('Demo veriler bu firma çalışma alanına yüklendi.');
  return true;
}

function enableDemoMode(showMessage = true) {
  return loadDemoData(showMessage);
}
