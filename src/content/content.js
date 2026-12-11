// Sitedeki tüm kişisel içerik buradan düzenlenir.
// Metinler { tr: '...', en: '...' } biçimindedir; iki dili de doldur.
// Şema: profile, projects (tags[]: teknoloji/özel adlar düz dizgi, Türkçe etiketler { tr, en }), skills, experience, activities, education, certificates, contact, hometown, erasmus (başlık + metin; Gdańsk kartpostalı).
// education[].logo: okul logosu yolu (isteğe bağlı, Eğitim sekmesinde gösterilir). skills[].kind: özel grup türü (örn. 'languages').
// Yetenek seviyeleri 1-5 arasıdır: 1 temel/öğreniyorum, 2 gelişiyor, 3 rahat kullanıyorum, 4 iyi, 5 çok iyi.
// Projeler burada herhangi bir sırada durabilir; ekranda önce pinned: true olanlar, sonra tarihe göre
// (yeniden eskiye) sıralanır (bkz. src/content/projects.js). date: 'YYYY-AA-GG'.
// profile.seeking: klasik görünümün girişinde "ne arıyorum" satırı (CV çıktısına basılmaz).
// profile.cvSummary: yalnızca CV çıktısındaki (baskı) özet paragrafı; sitede bio kullanılır.
// experience[].cvBullets (isteğe bağlı): CV çıktısında note yerine basılan maddeler [{ tr, en }, ...].
// education[].cvPeriod (isteğe bağlı): CV çıktısında period yerine basılan tarih.
// profile.seekingWhen (isteğe bağlı): yalnızca doluysa satırın sonuna eklenir, örn. { tr: '2027 yazı', en: 'summer 2027' }.

export default {
  profile: {
    name: 'İsmail Sami Başaraner',
    title: { tr: 'İstatistik Lisans Öğrencisi', en: 'Undergraduate Statistics Student' },
    tagline: {
      tr: 'Veriyle çalışmayı öğrenen bir istatistik öğrencisiyim; veri düzenleme, analiz ve görselleştirme üzerine kendimi geliştiriyorum.',
      en: 'I’m a Statistics student learning to work with data and building my skills in data cleaning, analysis and visualisation.',
    },
    seeking: { tr: 'Veri analizi alanında staj arıyorum', en: 'Looking for a data analysis internship' },
    // seekingWhen: { tr: '2027 yazı', en: 'summer 2027' }, // tarih belli olunca açılır
    bio: {
      tr: [
        "Merhaba, ben İsmail. Yıldız Teknik Üniversitesi’nde İstatistik okuyorum ve veri analizine ilgi duyuyorum. SGK Bursa İl Müdürlüğü’ndeki stajımda veri düzenleme, analiz ve görselleştirme üzerine çalıştım; kendi projemde de İstanbul raylı sistemlerinin 2025 yolcu verisini Python ile inceledim.",
        "Eğitim hayatım boyunca kendimi geliştirebileceğim fırsatları değerlendirmeye çalıştım. Lisede arkadaşlarımla bir İHA takımı kurduk, üniversitede kulüp yönetiminde ve sponsorluk görüşmelerinde yer aldım. 2026 bahar dönemini ise Erasmus+ programıyla Gdańsk Teknik Üniversitesi’nde geçirdim.",
        "Ekip çalışmalarına uyum sağlayan ve yeni şeyler öğrenmeye açık biriyim. R ve SQL konusunda henüz öğrenme aşamasındayım; projeler üzerinde çalışırken bilgilerimi geliştirmeye devam ediyorum.",
      ],
      en: [
        "Hi, I’m İsmail. I study Statistics at Yıldız Technical University and am interested in data analysis. During my internship at SGK Bursa, I cleaned, analysed and visualised data, and in a project of my own I used Python to explore Istanbul’s 2025 rail ridership.",
        "Throughout my studies, I’ve looked for opportunities to learn through experience. In high school, my friends and I founded a UAV team, and at university I joined a club’s executive board and took part in sponsorship discussions. I spent the spring 2026 semester at Gdańsk University of Technology through Erasmus+.",
        "I work well with others and am open to learning new things. I’m still learning R and SQL, and I continue to build my knowledge through practical projects.",
      ],
    },
    cvSummary: {
      tr: 'Eğitim hayatım boyunca kendimi geliştirebileceğim fırsatları değerlendirmeye önem verdim. İstatistik eğitimimi sürdürürken Erasmus deneyimi sayesinde farklı kültürlerle çalışma ve iletişim becerilerimi geliştirdim. Ekip çalışmasına uyum sağlayan, öğrenmeye açık ve sürekli gelişimi hedefleyen bir yapıya sahibim.',
      en: 'Throughout my education I have made a point of taking opportunities to develop myself. While studying Statistics, my Erasmus experience helped me improve at working and communicating across cultures. I adapt well to teamwork, I am open to learning and I aim to keep improving.',
    },
    location: { tr: 'İstanbul, Türkiye', en: 'Istanbul, Türkiye' },
    cvUrl: { tr: './cv-tr.pdf', en: './cv-en.pdf' },
    photo: './assets/ui/photo.webp', // gerçek fotoğraf (klasik görünüm)
    portrait: './assets/ui/portrait.webp', // pixel portre (oyun içi)
    highlights: [
      { tr: 'SGK Bursa İl Müdürlüğü’nde veri analizi stajı', en: 'Data analysis internship at the SGK Bursa Provincial Directorate' },
      { tr: 'İstanbul raylı sistemlerinin 2025 yolcu verisi üzerine açık kaynak analiz', en: 'Open-source analysis of Istanbul’s 2025 rail ridership data' },
      { tr: 'Deptron ile ilk senemizde TEKNOFEST finalinde derece', en: 'Placed in the TEKNOFEST finals with Deptron in our first year' },
      { tr: 'Erasmus+ ile Gdańsk Teknik Üniversitesi’nde bir dönem', en: 'One term at Gdańsk University of Technology through Erasmus+' },
      { tr: 'MİNT Kulübü’nde sponsorluk koordinatörlüğü ve yönetim kurulu üyeliği', en: 'Sponsorship coordinator and executive board member at MİNT Club' },
      { tr: 'Sertifikalı İHA pilotu', en: 'Certified UAV pilot' },
    ],
    // Klasik görünümdeki "sayılarla" kutuları
    stats: [
      { value: { tr: '1,06 milyar', en: '1.06 billion' }, label: { tr: 'raylı sistem girişini analiz ettim', en: 'rail entries analysed' } },
      { value: { tr: '1 yıl', en: '1 year' }, label: { tr: 'kulüpte sponsorluk koordinatörlüğü', en: 'as club sponsorship coordinator' } },
      { value: '2', label: { tr: 'TEKNOFEST takımı', en: 'TEKNOFEST teams' } },
      { value: { tr: '1 dönem', en: '1 term' }, label: { tr: 'Erasmus+ · Gdańsk', en: 'Erasmus+ · Gdańsk' } },
    ],
  },

  projects: [
    {
      id: 'mahallenin-genci',
      icon: 'home',
      date: '2026-11-29',
      title: { tr: 'Mahallenin Genci', en: 'Mahallenin Genci' },
      // CV çıktısı (classic.js: buildCv) için başlık ve tek cümlelik açıklama; sitede title ve summary kullanılır
      cvTitle: { tr: 'Mahallenin Genci · Fountain Hackathon 2026 Birinciliği', en: 'Mahallenin Genci · Fountain Hackathon 2026, 1st place' },
      cvSummary: {
        tr: 'Duygu ile birlikte Fountain Hackathon 2026’da birincilik kazandığımız, yalnız yaşayan büyükleri günlük dış işleri için mahalledeki doğrulanmış üniversitelilerle buluşturan prototip.',
        en: 'A prototype Duygu and I built at Fountain Hackathon 2026, where it won first place, connecting older people who live alone with verified students from their neighbourhood for everyday errands.',
      },
      summary: {
        tr: 'Mahallenin Genci, Duygu ile birlikte Fountain Hackathon 2026 için geliştirdiğimiz ve birinci olduğumuz projemiz. Yalnız yaşayan büyüklerin günlük dış işlerini aynı mahalledeki doğrulanmış üniversitelilerle buluşturan tıklanabilir bir prototip: yaşlı kullanıcı ilaç, pazar ya da ağır poşet gibi ihtiyaçlarını sesle veya tek dokunuşla istiyor, mahalle genci yakındaki işleri tek yürüyüş turunda üstleniyor, uzaktaki aile ise süreci canlı haritada izleyip fişi görüyor. Kapıda gelen kişi ve kod doğrulanıyor, açık adres ve reçete teslimatta gencin ekranından siliniyor.',
        en: 'Mahallenin Genci is the project Duygu and I built for Fountain Hackathon 2026, where it won first place. It is a clickable prototype that connects older people who live alone with verified university students from their neighbourhood for everyday errands: older users ask for help with things like medicine, market shopping or heavy bags by voice or with a single tap, students take on nearby errands in one walking round, and family members living elsewhere follow along on a live map and see the receipt. The visitor and a door code are checked at the door, and the full address and prescription are removed from the student’s screen on delivery.',
      },
      tags: ['Fountain Hackathon · 1.', 'React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Zustand', 'Leaflet', 'Firebase'],
      cover: './assets/projects/mahallenin-genci.webp',
      gallery: [
        { src: './assets/projects/mahallenin-genci/kapak.webp', caption: { tr: 'Uygulamanın genel görünümü', en: 'Overview of the app' } },
        { src: './assets/projects/mahallenin-genci/akis.webp', caption: { tr: 'İstekten kapıya tek akış: sesle istek, mahalle turu, kapıda doğrulama ve teslim', en: 'One flow from request to door: voice request, neighbourhood round, check at the door and delivery' } },
        { src: './assets/projects/mahallenin-genci/aile.webp', caption: { tr: 'Aile ve mahalle: canlı takip, fiş, gencin kazancı ve destekçi esnaf', en: 'Family and neighbourhood: live tracking, receipt, student earnings and supporting shops' } },
        { src: './assets/projects/mahallenin-genci/guven.webp', caption: { tr: 'Güven: rol seçimi, genç doğrulaması, güven seviyeleri ve hediye görev', en: 'Trust: choosing a role, student verification, trust levels and gifted errands' } },
        { src: './assets/projects/mahallenin-genci/demo.webp', caption: { tr: 'Üç rolü yan yana gösteren demo ekranı', en: 'Demo screen showing all three roles side by side' } },
      ],
      links: { source: 'https://github.com/IsmailSamiB/Mahallenin-Genci' },
    },
    {
      id: 'sabah',
      icon: 'calendar',
      date: '2026-11-25',
      title: { tr: 'Sabah — Akıllı Sabah Rutini', en: 'Sabah — Smart Morning Routine' },
      summary: {
        tr: 'Sabah, zamanında uyanmayı ve okula zamanında yola çıkmayı kolaylaştıran kişisel bir Android uygulaması. Telefonun ilk kullanımından uyanıldığını anlıyor ve yalnızca uyanılmadıysa alarm çalıyor; ardından hava, yol, dersler ve takvimi dikey kaydırılan tek bir sabah turunda gösteriyor. Yol tarifinde İstanbul’un metro tarifeleri ve canlı Metrobüs verisi kullanılıyor; hesap ya da sunucu yok, ayarlar telefonda tutuluyor.',
        en: 'Sabah is a personal Android app that makes it easier to wake up and leave for campus on time. It detects waking up from the first real use of the phone and only sounds an alarm if that hasn’t happened, then shows the weather, route, classes and calendar in a single vertically scrolling morning tour. Directions use Istanbul’s metro timetables and live Metrobüs data; there is no account or server, and settings stay on the phone.',
      },
      tags: ['Android', 'Capacitor', 'React', 'TypeScript', 'Kotlin', 'Tailwind CSS'],
      cover: './assets/projects/sabah.webp',
      gallery: [
        { src: './assets/projects/sabah/kapak.webp', caption: { tr: 'Uygulamanın genel görünümü', en: 'Overview of the app' } },
        { src: './assets/projects/sabah/sabah.webp', caption: { tr: 'Sabah turu: günaydın, hava, evden çıkış ve takvim', en: 'Morning tour: greeting, weather, leaving home and calendar' } },
        { src: './assets/projects/sabah/aksam.webp', caption: { tr: 'Gün boyu: dönüş rotası, alışkanlıklar, yarının alarmı ve akşam kapanışı', en: 'Through the day: route home, habits, tomorrow’s alarm and the evening wrap-up' } },
        { src: './assets/projects/sabah/ayarlar.webp', caption: { tr: 'Rutin ve tercihler: bugün ekranı, haftalık rutin, kayıtlı yerler ve kaynaklar', en: 'Routine and preferences: today screen, weekly routine, saved places and sources' } },
      ],
      links: {},
    },
    {
      id: 'pixel-oda',
      cv: false, // tek sayfaya sığması için CV çıktısına girmez (sitede kalır)
      icon: 'home',
      date: '2026-10-03',
      title: { tr: 'Pixel Oda (bu site)', en: 'Pixel Room (this site)' },
      summary: {
        tr: 'Bu site, oyunlaştırılmış portfolyom: odamda dolaşıp eşyalarla etkileşerek projelerime, deneyimime ve iletişim bilgilerime ulaşılabiliyor. Acelesi olanlar için aynı içerik klasik görünümde.',
        en: 'This site is my gamified portfolio: walk around my room and interact with objects to reach my projects, experience and contact details. The same content lives in the classic view for anyone in a hurry.',
      },
      tags: ['JavaScript', 'Phaser 3', 'Vite', 'WebAudio'],
      cover: './assets/room/room.webp',
      links: { source: 'https://github.com/IsmailSamiB/portfolyo' },
    },
    {
      id: 'ders-asistani',
      icon: 'book',
      date: '2026-10-02',
      title: { tr: 'Ders Asistanı', en: 'Study Assistant' },
      cvCompact: true, // CV çıktısında açıklamasız tek satır (sitede tam metin kalır)
      summary: {
        tr: 'Ders Asistanı, PDF, fotoğraf veya metin biçimindeki ders notlarını konu anlatımına ve çalışma materyallerine dönüştüren bir Android uygulaması. Konu testleri, bilgi kartları, günlük tekrarlar, yanlışlar defteri, sınav geri sayımı ve çalışma serisiyle öğrenme sürecini destekliyor. Veriler herhangi bir sunucuya gönderilmiyor, telefonda tutuluyor.',
        en: 'Study Assistant is an Android app that turns lecture notes in PDF, photo or text format into explanations and study materials. It supports studying with topic tests, flashcards, daily reviews, a mistake log, an exam countdown and study streaks. All data stays on the phone rather than being stored on a server.',
      },
      tags: ['React Native', 'Expo', 'TypeScript', 'SQLite'],
      cover: './assets/projects/ders-asistani.webp',
      gallery: [
        { src: './assets/projects/ders-asistani/kapak.webp', caption: { tr: 'Uygulamanın genel görünümü', en: 'Overview of the app' } },
        { src: './assets/projects/ders-asistani/akis.webp', caption: { tr: 'Nottan sınava tek akış: günlük plan, slayt anlatım, mini sorular, test ve sonuç', en: 'One flow from notes to exam: daily plan, slide lessons, mini questions, test and result' } },
        { src: './assets/projects/ders-asistani/tekrar.webp', caption: { tr: 'Tekrar: yanlışlar, bilgi kartları, istatistik ve dersler', en: 'Review: mistakes, flashcards, statistics and courses' } },
        { src: './assets/projects/ders-asistani/tema.webp', caption: { tr: 'Açık ve koyu tema', en: 'Light and dark theme' } },
      ],
      links: {},
    },
    {
      id: 'rayli-sistemler',
      icon: 'train',
      pinned: true, // listede ve CV çıktısında ilk sırada (tarihten bağımsız)
      date: '2026-09-26',
      title: { tr: 'İstanbul Raylı Sistemler 2025 Analizi', en: 'Istanbul Rail Systems 2025 Analysis' },
      summary: {
        tr: 'Bu projede İBB açık verileriyle İstanbul’un raylı sistemlerinin 2025 yılındaki kullanımını analiz ettim. Hangi hatların daha yoğun olduğunu, yolcu sayılarının yıl içinde nasıl değiştiğini, olağan dışı günleri ve hatlar arasındaki yolcu profili farklılıklarını inceledim.',
        en: 'In this project, I analysed how Istanbul’s rail systems were used in 2025, drawing on open data from Istanbul Metropolitan Municipality. I looked at which lines were busiest, how passenger numbers changed over the year, which days stood out as unusual and how passenger profiles varied between lines.',
      },
      findings: [
        { tr: 'İlk altı hat yolcunun %73’ünü taşıyor.', en: 'The top six lines carry 73% of riders.' },
        { tr: 'Sefer başına yolcuda M5 birinci: 809 yolcu.', en: 'M5 leads on riders per trip: 809.' },
        { tr: 'Medyan ve MAD’e dayalı yöntem, bilinen 18 olağan dışı günün 12’sini yakaladı.', en: 'A median/MAD-based method caught 12 of 18 known unusual days.' },
        { tr: '60 yaş üstü yolcu oranı ile hafta sonu kullanımı arasında ρ = 0,62.', en: 'ρ = 0.62 between the share of riders aged 60+ and weekend use.' },
      ],
      tags: ['Python', 'pandas', 'Jupyter', { tr: 'Veri görselleştirme', en: 'Data visualisation' }],
      stats: [
        { value: { tr: '1,06 milyar', en: '1.06 billion' }, label: { tr: 'giriş', en: 'entries' } },
        { value: '23', label: { tr: 'hat', en: 'lines' } },
        { value: '293', label: { tr: 'istasyon', en: 'stations' } },
        { value: { tr: '678.010', en: '678,010' }, label: { tr: 'satır veri', en: 'rows of data' } },
      ],
      cover: './assets/projects/rayli/hat_bazli_yolcu.webp',
      gallery: [
        { src: './assets/projects/rayli/hat_bazli_yolcu.webp', caption: { tr: 'Hat bazında yıllık yolcu', en: 'Annual riders by line' } },
        { src: './assets/projects/rayli/sefer_basina_yolcu.webp', caption: { tr: 'Sefer başına yolcu', en: 'Riders per trip' } },
        { src: './assets/projects/rayli/anomali_gunluk.webp', caption: { tr: 'Olağan dışı günler', en: 'Unusual days' } },
        { src: './assets/projects/rayli/kampus_gezi_hatlari.webp', caption: { tr: 'Kampüs hatları ve gezi hattı', en: 'Campus lines and the leisure line' } },
        { src: './assets/projects/rayli/en_yogun_istasyonlar.webp', caption: { tr: 'En yoğun 10 istasyon', en: 'Ten busiest stations' } },
      ],
      links: {
        source: 'https://github.com/IsmailSamiB/istanbul-rayli-sistemler',
        extra: [
          {
            label: { tr: 'Etkileşimli harita', en: 'Interactive map' },
            url: 'https://ismailsamib.github.io/istanbul-rayli-sistemler/harita/istasyon_kullanim_haritasi.html',
            note: { tr: 'Harita yapay zekâ desteğiyle hazırlandı.', en: 'The map was built with AI assistance.' },
          },
          {
            label: { tr: 'Kod Hattı öğreticisi', en: 'Kod Hattı tutorial' },
            url: 'https://ismailsamib.github.io/istanbul-rayli-sistemler/ogretici/',
          },
        ],
      },
    },
    {
      id: 'rota',
      icon: 'calendar',
      date: '2026-09-09',
      title: { tr: 'Rota — Alışkanlık Takibi', en: 'Rota — Habit Tracker' },
      summary: {
        tr: 'Rota, alışkanlıklarını düzenli takip etmene ve zaman içindeki ilerlemeni görmene yardımcı olan bir Android uygulaması. Alışkanlıklarını belirli günlere veya haftalık tekrar hedeflerine göre planlayabilir, günlük birden fazla tamamlanmayı kaydedebilir ve serilerini takip edebilirsin. Isı haritası ve analiz ekranlarına ek olarak Gemini destekli haftalık değerlendirmeler ve alışkanlık önerileri, hatırlatıcılar, widget ve veri yedekleme özellikleri sunuyor.',
        en: 'Rota is an Android app that helps users build a routine and track their progress over time. Habits can be scheduled for selected days or a set number of times per week, with support for multiple daily completions and streak tracking. Alongside heatmaps and analytics, it offers Gemini-powered weekly reviews and habit suggestions, reminders, a home-screen widget, and data backup and restore.',
      },
      tags: ['Android', 'Kotlin', 'Jetpack Compose', 'Material 3', 'Room', 'Glance Widget', 'Gemini API'],
      cover: './assets/projects/rota.webp',
      // portrait: true -> dikey telefon ekranı (galeri dikey kutu ve yüksekliğe sığan büyütme kullanır)
      gallery: [
        { src: './assets/projects/rota/kapak.webp', caption: { tr: 'Uygulamanın genel görünümü', en: 'Overview of the app' } },
        { src: './assets/projects/rota/takip.webp', caption: { tr: 'Günlük takipten kalıcı alışkanlığa: bugün ekranı, esnek hedefler, ısı haritası, gün detayı', en: 'From daily tracking to lasting habits: today screen, flexible goals, heatmap, day detail' } },
        { src: './assets/projects/rota/icgoru.webp', caption: { tr: 'Veriden içgörüye: koç, zaman çizelgesi, haftalık kıyas, alışkanlık detayı', en: 'From data to insight: coach, timeline, weekly comparison, habit detail' } },
      ],
      links: {},
    },
    {
      id: 'deptron',
      icon: 'trophy',
      date: '2025-09-01',
      title: { tr: 'Deptron — TEKNOFEST', en: 'Deptron — TEKNOFEST' },
      cvSummary: {
        tr: 'Yıldız Teknik Üniversitesi’nde otonom depo robotu üzerine çalışan takımın kuruluşunda yer aldım ve organizasyon ekibinde çalıştım; ilk yılımızda TEKNOFEST finalinde derece kazandık.',
        en: 'I helped establish this Yıldız Technical University team working on an autonomous warehouse robot and worked on its organising team; we earned a placement in the TEKNOFEST finals in our first year.',
      },
      summary: {
        tr: 'Deptron, Yıldız Teknik Üniversitesi’nde otonom depo robotu üzerine çalışan bir takım. Takımın kuruluşunda yer aldım ve Mart–Eylül 2025 arasında organizasyon ekibinde çalıştım; ilk yılımızda TEKNOFEST finalinde derece kazandık.',
        en: 'Deptron is a team at Yıldız Technical University working on an autonomous warehouse robot. I helped establish the team and worked on its organising team from March to September 2025; we earned a placement in the TEKNOFEST finals in our first year.',
      },
      tags: ['TEKNOFEST', { tr: 'Organizasyon', en: 'Organising' }, { tr: 'Takım', en: 'Team' }, { tr: 'Otonom robot', en: 'Autonomous robot' }],
      cover: './assets/projects/deptron.webp',
      coverCenter: true,
      links: {},
    },
    {
      id: 'iha',
      cv: false, // tek sayfaya sığması için CV çıktısına girmez (sitede kalır)
      icon: 'drone',
      date: '2023-08-01',
      title: { tr: 'İHA Takımı', en: 'UAV Team' },
      summary: {
        tr: "Şükrü Şankaya Anadolu Lisesi’nde sınıf arkadaşlarımla kurduğumuz İHA takımı AITT ile TEKNOFEST’e katılma hakkı kazandık. Takımın sertifikalı İHA pilotuydum; elektrik işlerinden de sorumluydum.",
        en: "At Şükrü Şankaya Anatolian High School, my classmates and I founded a UAV team, AITT, and qualified to compete at TEKNOFEST. I was the team’s certified UAV pilot and also handled its electrical work.",
      },
      tags: [{ tr: 'İHA', en: 'UAV' }, 'TEKNOFEST', { tr: 'Sponsorluk', en: 'Sponsorship' }],
      cover: './assets/projects/iha.webp',
      coverCenter: true,
      links: {},
    },
  ],

  skills: [
    {
      group: { tr: 'Veri ve analiz', en: 'Data & analysis' },
      items: [
        { name: 'Python', level: 3 },
        { name: 'Microsoft Excel', level: 4 },
        { name: 'R', level: 1 },
        { name: 'SQL', level: 1 },
        { name: 'SPSS', level: 1 },
      ],
    },
    {
      group: { tr: 'Araçlar', en: 'Tools' },
      items: [
        { name: 'Microsoft Office (Word, PowerPoint)', level: 4 },
        { name: { tr: 'Entegra (e-ticaret)', en: 'Entegra (e-commerce)' }, level: 3 },
        { name: { tr: 'Yapay zekâ araçları (ChatGPT, Claude, Gemini)', en: 'AI tools (ChatGPT, Claude, Gemini)' }, level: 4 },
      ],
    },
    {
      group: { tr: 'Çalışma biçimi', en: 'Ways of working' },
      items: [
        { name: { tr: 'Takım çalışması', en: 'Teamwork' }, level: 5 },
        { name: { tr: 'Organizasyon yönetimi', en: 'Organising & coordination' }, level: 4 },
        { name: { tr: 'İletişim', en: 'Communication' }, level: 4 },
      ],
    },
    {
      group: { tr: 'Diller', en: 'Languages' },
      kind: 'languages',
      items: [
        { name: { tr: 'Türkçe (ana dil)', en: 'Turkish (native)' }, level: 5 },
        { name: { tr: 'İngilizce (B2)', en: 'English (B2)' }, level: 4 },
        { name: { tr: 'İspanyolca (A1)', en: 'Spanish (A1)' }, level: 1 },
      ],
    },
  ],

  // İş ve staj (yeniden eskiye)
  // Bir kayıt isteğe bağlı roles[] taşıyabilir (aynı kurumda birden çok görev; title = kurum adı, roles yeniden eskiye).
  experience: [
    {
      period: { tr: 'Ağu 2026 – Eyl 2026', en: 'Aug 2026 – Sep 2026' },
      title: { tr: 'Veri Analizi Stajyeri', en: 'Data Analysis Intern' },
      org: { tr: 'SGK Bursa İl Müdürlüğü', en: 'SGK Bursa Provincial Directorate' },
      note: {
        tr: 'Veri toplama, düzenleme, analiz ve görselleştirme; veri aktarımı ve küçük çaplı otomasyon. Ağırlıklı olarak Excel ve Python, temel düzeyde R ve SQL.',
        en: 'Data collection, cleaning, analysis and visualisation; data transfer and small automation tasks. Mostly Excel and Python, with R and SQL at a basic level.',
      },
      cvBullets: [
        { tr: 'Veri toplama, düzenleme, analiz ve görselleştirme çalışmalarında görev aldım.', en: 'Worked on data collection, cleaning, analysis and visualisation.' },
        { tr: 'R, Python, SQL ve Excel kullanarak verileri derledim, kontrol ettim ve sunuma uygun hâle getirdim.', en: 'Compiled, checked and prepared data for presentation using R, Python, SQL and Excel.' },
        { tr: 'Veri aktarımı ve küçük çaplı otomasyon çalışmalarında yer aldım.', en: 'Took part in data transfer and small-scale automation work.' },
      ],
    },
    {
      period: { tr: 'Tem 2025 – Eyl 2025', en: 'Jul 2025 – Sep 2025' },
      title: { tr: 'E-Ticaret Operasyon Destek', en: 'E-commerce Operations Support' },
      org: 'Tobacium',
      cvCompact: true, // CV çıktısında açıklamasız tek satır
      note: {
        tr: 'Çeşitli e-ticaret platformlarında satış operasyonlarına destek; Excel ve Office araçlarıyla operasyon takibi.',
        en: 'Supported sales operations on several e-commerce platforms; tracked operations with Excel and Office tools.',
      },
    },
    {
      period: { tr: '2023 – 2025 · yarı zamanlı', en: '2023 – 2025 · part-time' },
      title: { tr: 'Etkinlik ve Operasyon Destek', en: 'Event & Operations Support' },
      org: { tr: 'Çeşitli işletmeler', en: 'Various venues' },
      cvCompact: true,
      note: {
        tr: 'Garsonluk, runnerlık, bulaşıkçılık, bilet okuma. Yoğun tempoya uyum ve insan ilişkileri konusunda çok şey öğretti.',
        en: 'Waiting tables, working as a runner, dishwashing, ticket scanning. Taught me a lot about working under pressure and with people.',
      },
    },
  ],

  // Kulüp ve gönüllülük (CV’deki "Aktiviteler ve Projeler"). Deptron ve İHA takımı (AITT) yalnızca Projeler’de durur
  // (iki yerde görünmesin; görev, tarih ve okul bilgisi proje özetinde).
  activities: [
    {
      period: { tr: 'Eki 2024 – devam', en: 'Oct 2024 – present' },
      title: { tr: 'MİNT Kulübü', en: 'MİNT Club' },
      org: { tr: 'Öğrenci kulübü · 4 görev', en: 'Student club · 4 roles' },
      roles: [
        {
          period: { tr: 'Haz 2026 – devam', en: 'Jun 2026 – present' },
          title: { tr: 'Ekip Üyesi', en: 'Team Member' },
        },
        {
          period: { tr: 'Haz 2025 – Haz 2026', en: 'Jun 2025 – Jun 2026' },
          title: { tr: 'Sponsorluk Koordinatörü · Yönetim Kurulu Üyesi', en: 'Sponsorship Coordinator · Executive Board Member' },
          note: {
            tr: 'Farklı sektörlerden firmalarla sponsorluk toplantıları ve iş birlikleri.',
            en: 'Sponsorship meetings and partnerships with companies from several sectors.',
          },
        },
        {
          period: { tr: 'Mar 2025 – Haz 2025', en: 'Mar 2025 – Jun 2025' },
          title: { tr: 'Sponsorluk Koordinatör Yardımcısı', en: 'Assistant Sponsorship Coordinator' },
        },
        {
          period: { tr: 'Eki 2024 – Mar 2025', en: 'Oct 2024 – Mar 2025' },
          title: { tr: 'Sponsorluk Birimi', en: 'Sponsorship Team Member' },
        },
      ],
    },
    {
      period: { tr: 'Eki 2019 – Ara 2021', en: 'Oct 2019 – Dec 2021' },
      title: { tr: 'Gönüllü', en: 'Volunteer' },
      org: 'SosyalBen',
      note: {
        tr: 'Bir yıllık gönüllülük eğitiminin ardından 8-10 yaş grubuna yönelik saha faaliyetleri.',
        en: 'Field activities for children aged 8–10 after a year of volunteer training.',
      },
    },
  ],

  education: [
    {
      period: { tr: 'Eki 2023 – devam', en: 'Oct 2023 – present' },
      title: { tr: 'İstatistik, Lisans', en: 'BSc in Statistics' },
      org: { tr: 'Yıldız Teknik Üniversitesi', en: 'Yıldız Technical University' },
      logo: './assets/logos/ytu.png',
      note: {
        tr: 'İstatistik lisans öğrencisi.',
        en: 'Undergraduate student in Statistics.',
      },
    },
    {
      period: { tr: '2026 Bahar', en: 'Spring 2026' },
      cvPeriod: { tr: '2025-2026 Bahar Dönemi', en: 'Spring semester, 2025–2026' },
      title: { tr: 'Erasmus+ · Management', en: 'Erasmus+ · Management' },
      org: { tr: 'Gdańsk Teknik Üniversitesi', en: 'Gdańsk University of Technology' },
      logo: './assets/logos/gdansk.png',
      note: {
        tr: 'Farklı kültürlerle çalışma ve iletişim becerilerimi geliştirdiğim bir dönem.',
        en: 'A term in which I improved at working and communicating across cultures.',
      },
    },
  ],

  certificates: [
    { tr: 'Meta × YTÜ Startup House – AI 101 Eğitim Serisi (2026)', en: 'Meta × YTU Startup House – AI 101 Training Series (2026)' },
    { tr: 'Entegra Kullanım Sertifikası', en: 'Entegra User Certificate' },
    { tr: 'Garanti BBVA Genç Yeni Nesil Kariyer Okulu – Teknoloji Serisi', en: 'Garanti BBVA Young New Generation Career School – Technology Series' },
    { tr: 'İHA Pilotu Sertifikası', en: 'UAV Pilot Certificate' },
  ],

  contact: {
    email: 'basaraner1629@gmail.com',
    links: [
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/ismail-sami-ba%C5%9Faraner-a7b616173' },
      { label: 'GitHub', url: 'https://github.com/IsmailSamiB' },
    ],
    note: {
      tr: 'Staj, yarı zamanlı iş ve iş birliği fırsatlarına açığım. E-postayla ulaşabilirsin.',
      en: 'I am open to internships, part-time roles and collaborations. Email is the best way to reach me.',
    },
  },

  hometown: {
    title: { tr: 'Memleketim Bursa', en: 'My hometown, Bursa' },
    text: {
      tr: "Uludağ’ın eteklerinde, yeşiliyle ünlü şehir. Buradan bakınca aklım hep orada.",
      en: 'The green city at the foot of Mount Uludağ. Looking out from here, my mind is always there.',
    },
  },

  erasmus: {
    title: { tr: 'Gdańsk’tan sevgiler', en: 'Greetings from Gdańsk' },
    text: {
      tr: '2026 baharını Erasmus+ ile Gdańsk Teknik Üniversitesi’nde geçirdim. Farklı insanları ve farklı kültürleri ilk elden tanıma fırsatı buldum. Hiç tanımadığım bir ülkede dört ay boyunca bir düzen kurmaya çalışmak benim için özel bir deneyimdi.',
      en: 'I spent spring 2026 at Gdańsk University of Technology through Erasmus+. I got to know different people and cultures first-hand. Trying to build a routine for four months in a country I had never been to was a special experience for me.',
    },
  },
};

