# KPSS GK-GY özgün örnek sorular (SınavKoç). Her satır: ders, konu, zorluk, soru, şıklar, doğru harf, açıklama.
# Çalıştır: python3 prisma/demo/kpss_sorular.py  → prisma/demo/kpss-ornek-sorular.csv
import csv, collections, sys, os
Q = [
# ---------------- TÜRKÇE ----------------
("Türkçe","Sözcükte Anlam","KOLAY","Aşağıdaki cümlelerin hangisinde \"açık\" sözcüğü \"anlaşılır\" anlamında kullanılmıştır?",
 ["Pencereyi açık bırakma, oda soğuyor.","Açık renk bir gömlek almış.","Öğretmenin anlatımı öyle açıktı ki herkes konuyu kavradı.","Market sabaha kadar açık.","Bütçede iki yüz liralık bir açık var."],"C",
 "C'de \"açık\", kolay anlaşılır anlamındadır. A'da kapalı olmayan, B'de rengi koyu olmayan, D'de hizmet veren, E'de eksik/noksan anlamındadır."),
("Türkçe","Sözcükte Anlam","KOLAY","\"Kulak asmamak\" deyiminin anlamı aşağıdakilerden hangisidir?",
 ["Dikkatle dinlemek","Söylenene önem vermemek, dinlememek","Gizlice dinlemek","Bir sesi uzaktan duymak","Birinin sözünü kesmek"],"B",
 "\"Kulak asmamak\", söylenen sözü önemsememek, dikkate almamak demektir."),
("Türkçe","Sözcükte Anlam","KOLAY","Aşağıdaki sözcük çiftlerinden hangisi eş anlamlı değildir?",
 ["Yanıt – cevap","Öğrenci – talebe","Okul – mektep","Ak – kara","Sınav – imtihan"],"D",
 "\"Ak\" ile \"kara\" zıt anlamlıdır; diğer çiftler eş anlamlıdır."),
("Türkçe","Cümlede Anlam","ORTA","Aşağıdaki cümlelerin hangisinde neden-sonuç ilişkisi vardır?",
 ["Yağmur yağdığı için maç ertelendi.","Akşam olunca eve döndük.","Kitabı okumak amacıyla kütüphaneye gitti.","Erken kalkarsan otobüse yetişirsin.","Kahvaltısını yapıp evden çıktı."],"A",
 "A'da maçın ertelenmesinin nedeni yağmurdur. B'de zaman, C'de amaç, D'de koşul, E'de sıralı eylem anlatılır."),
("Türkçe","Cümlede Anlam","ORTA","Aşağıdaki cümlelerin hangisinde amaç-sonuç ilişkisi vardır?",
 ["Hastalandığı için okula gelmedi.","Sınavı kazanmak için her gün düzenli çalışıyor.","Kar yağınca köy yolu kapandı.","Çok yorulduğundan erkenden uyudu.","Para biriktirdiği hâlde araba alamadı."],"B",
 "B'de çalışmanın amacı sınavı kazanmaktır; henüz gerçekleşmemiş bir hedef söz konusudur. A ve D'de neden-sonuç, C'de zaman/neden, E'de karşıtlık vardır."),
("Türkçe","Cümlede Anlam","ORTA","Aşağıdaki cümlelerden hangisi nesnel bir yargıdır?",
 ["Bu şehrin en güzel mevsimi sonbahardır.","Roman, sıkıcı bir sonla bitiyordu.","Türkiye'nin başkenti Ankara'dır.","Onun sesi dinleyeni büyüleyecek kadar etkileyici.","Bu film yılın en başarılı yapımıydı."],"C",
 "C kanıtlanabilir bir bilgidir, kişiden kişiye değişmez. Diğer cümleler kişisel değerlendirme içerdiği için özneldir."),
("Türkçe","Paragraf","ORTA","Kitap okumak yalnızca bilgi edinmenin değil, farklı hayatları tanımanın da yoludur. Okur, sayfalar arasında başka insanların düşüncelerine ortak olur ve kendi bakış açısını genişletir. Bu yüzden okumak, insanın kendini geliştirmesinin en etkili yollarından biridir.\n\nBu parçada asıl anlatılmak istenen aşağıdakilerden hangisidir?",
 ["Kitaplar her bütçeye uygun değildir.","Okumak, insanın kendini geliştirmesine önemli katkı sağlar.","Yalnızca roman okumak bakış açısını genişletir.","Bilgi edinmenin tek yolu kitap okumaktır.","Okurlar yazarlarla tanışmalıdır."],"B",
 "Parçanın son cümlesi ana düşünceyi verir: okumak kişisel gelişimin en etkili yollarındandır. D, parçadaki \"yalnızca ... değil\" ifadesiyle çelişir."),
("Türkçe","Ses Bilgisi","ORTA","Aşağıdakilerin hangisinde ünlü düşmesi vardır?",
 ["ağız → ağzı","kitap → kitabı","kalem → kalemi","masa → masada","okul → okulda"],"A",
 "\"ağız\" sözcüğü ünlüyle başlayan ek alınca ikinci hecedeki \"ı\" düşer: ağzı. B'de ünsüz yumuşaması vardır; diğerlerinde ses olayı yoktur."),
("Türkçe","Ses Bilgisi","ORTA","Aşağıdakilerin hangisinde ünsüz benzeşmesi (sertleşmesi) vardır?",
 ["evde","ağaçta","okulda","yolda","kalemde"],"B",
 "Sert ünsüzle (ç) biten \"ağaç\" sözcüğüne gelen \"-da\" eki \"-ta\"ya dönüşmüştür. Diğerleri yumuşak ünsüzle bittiği için ek değişmemiştir."),
("Türkçe","Yazım Kuralları","KOLAY","Aşağıdaki sözcüklerden hangisinin yazımı doğrudur?",
 ["Yanlız","Herkez","Şöför","Yalnız","Eşortman"],"D",
 "Doğru yazımlar: yalnız, herkes, şoför, eşofman."),
("Türkçe","Yazım Kuralları","ORTA","Aşağıdaki cümlelerin hangisinde \"de\"nin yazımı yanlıştır?",
 ["Sen de bizimle gel.","Kitabı masada bıraktım.","Bende bu konuyu düşünüyordum.","Evde kimse yoktu.","O da sınava girecek."],"C",
 "C'deki \"de\" \"dahi, bile\" anlamında bağlaçtır, ayrı yazılmalıdır: \"Ben de bu konuyu düşünüyordum.\" B ve D'deki \"-de\" bulunma ekidir, bitişik yazılır."),
("Türkçe","Noktalama İşaretleri","ORTA","Aşağıdakilerden hangisi soru işaretinin (?) kullanım alanlarından biridir?",
 ["Yargı bildiren cümlelerin sonunda","Bilinmeyen ya da kesin olmayan tarih, yer gibi bilgilerin yanında ayraç içinde","Sıralı cümleleri birbirinden ayırırken","Kısaltmaların sonunda","Konuşma çizgisinin yerine"],"B",
 "Soru işareti, soru cümlelerinin sonunda ve kesin olarak bilinmeyen tarih, yer vb. bilgilerde ayraç içinde kullanılır: Yunus Emre (1240?-1320)."),
("Türkçe","Sözcük Türleri","KOLAY","\"Güzel bir gün geçirdik.\" cümlesinde \"güzel\" sözcüğünün türü aşağıdakilerden hangisidir?",
 ["İsim","Sıfat","Zarf","Zamir","Edat"],"B",
 "\"Güzel\", \"gün\" ismini niteleyen bir sıfattır (niteleme sıfatı)."),
# ---------------- MATEMATİK ----------------
("Matematik","Temel Kavramlar","KOLAY","Ardışık üç doğal sayının toplamı 48'dir. Bu sayıların en büyüğü kaçtır?",
 ["15","16","17","18","19"],"C","Sayılar n−1, n, n+1 olsun: 3n = 48 → n = 16. En büyüğü 17'dir."),
("Matematik","Temel Kavramlar","ORTA","a ve b pozitif tam sayılardır. a · b = 12 olduğuna göre a + b toplamının alabileceği en küçük değer kaçtır?",
 ["6","7","8","12","13"],"B","Çarpımı 12 olan pozitif tam sayı çiftleri: (1, 12) → 13, (2, 6) → 8, (3, 4) → 7. En küçük toplam 7'dir."),
("Matematik","Temel Kavramlar","ZOR","x + 1/x = 3 olduğuna göre x² + 1/x² ifadesinin değeri kaçtır?",
 ["5","6","7","8","9"],"C","(x + 1/x)² = x² + 2 + 1/x² → 9 = x² + 1/x² + 2 → x² + 1/x² = 7."),
("Matematik","Sayı Basamakları","ORTA","AB ve BA iki basamaklı doğal sayılardır. AB + BA = 121 olduğuna göre A + B toplamı kaçtır?",
 ["9","10","11","12","13"],"C","AB + BA = (10A + B) + (10B + A) = 11(A + B) = 121 → A + B = 11."),
("Matematik","Bölme-Bölünebilme","ORTA","Dört basamaklı 52A4 sayısı 9 ile tam bölünebildiğine göre A rakamı kaçtır?",
 ["3","5","6","7","8"],"D","9 ile bölünebilmek için rakamlar toplamı 9'un katı olmalıdır: 5 + 2 + A + 4 = 11 + A. A bir rakam olduğundan 11 + A = 18 → A = 7."),
("Matematik","Rasyonel Sayılar","KOLAY","2/3 sayısının 3/4'ü kaçtır?",
 ["1/4","1/3","1/2","2/3","3/4"],"C","(2/3) · (3/4) = 6/12 = 1/2."),
("Matematik","Üslü Sayılar","KOLAY","3⁴ ÷ 3² + 2³ işleminin sonucu kaçtır?",
 ["11","15","17","19","25"],"C","3⁴ ÷ 3² = 3² = 9 ve 2³ = 8. Toplam 9 + 8 = 17."),
("Matematik","Problemler","ORTA","Bir anne 34, kızı 10 yaşındadır. Kaç yıl sonra annenin yaşı kızının yaşının 2 katı olur?",
 ["14","16","18","20","22"],"A","x yıl sonra: 34 + x = 2(10 + x) → 34 + x = 20 + 2x → x = 14."),
("Matematik","Problemler","ORTA","Boş bir havuzu A musluğu tek başına 4 saatte, B musluğu tek başına 12 saatte dolduruyor. İki musluk birlikte açılırsa boş havuz kaç saatte dolar?",
 ["2","3","4","6","8"],"B","Bir saatte doldurulan kısım: 1/4 + 1/12 = 3/12 + 1/12 = 4/12 = 1/3. Havuz 3 saatte dolar."),
("Matematik","Problemler","KOLAY","Saatte 80 km sabit hızla giden bir araç 240 km'lik yolu kaç saatte alır?",
 ["4","3,5","2,5","3","2"],"D","Süre = yol ÷ hız = 240 ÷ 80 = 3 saat."),
("Matematik","Oran-Orantı","KOLAY","a/b = 2/3 ve a + b = 30 olduğuna göre a kaçtır?",
 ["10","12","15","18","20"],"B","a = 2k, b = 3k → 5k = 30 → k = 6. a = 2 · 6 = 12."),
("Matematik","Yüzde Problemleri","KOLAY","Fiyatı 400 TL olan bir ürüne %25 indirim yapılıyor. Ürünün indirimli fiyatı kaç TL'dir?",
 ["300","320","350","375","380"],"A","%25 indirim: 400 · 25/100 = 100 TL. Yeni fiyat 400 − 100 = 300 TL."),
("Matematik","Yüzde Problemleri","ORTA","Bir ürünün fiyatı önce %20 artırılıyor, ardından yeni fiyat üzerinden %20 indirim yapılıyor. Ürünün son fiyatı ilk fiyatına göre nasıl değişmiştir?",
 ["Değişmemiştir.","%4 artmıştır.","%2 azalmıştır.","%20 azalmıştır.","%4 azalmıştır."],"E","İlk fiyat 100 olsun: %20 artışla 120, sonra %20 indirimle 120 · 0,8 = 96. Son fiyat %4 azalmıştır."),
# ---------------- TARİH ----------------
("Tarih","İlk Türk Devletleri","ORTA","Türk tarihinin bilinen ilk yazılı belgeleri kabul edilen Orhun (Göktürk) Yazıtları hangi devlet döneminde dikilmiştir?",
 ["Asya Hun Devleti","II. Göktürk (Kutluk) Devleti","Uygur Devleti","Karahanlı Devleti","Avar Devleti"],"B",
 "Tonyukuk, Kül Tigin ve Bilge Kağan adına dikilen Orhun Yazıtları 8. yüzyılın ilk yarısında, II. Göktürk (Kutluk) Devleti döneminde dikilmiştir."),
("Tarih","İlk Türk Devletleri","KOLAY","Yerleşik hayata geçen ilk Türk devleti aşağıdakilerden hangisidir?",
 ["Asya Hun Devleti","I. Göktürk Devleti","Avar Devleti","Uygur Devleti","Hazar Devleti"],"D",
 "Uygurlar yerleşik hayata geçmiş, şehirler kurmuş, tarım ve ticaretle uğraşmıştır."),
("Tarih","İlk Türk Devletleri","KOLAY","Asya Hun Devleti en parlak dönemini hangi hükümdar zamanında yaşamıştır?",
 ["Teoman","Bumin Kağan","Mete Han","Bilge Kağan","Attila"],"C",
 "Asya Hun Devleti, Mete Han (MÖ 209-174) döneminde en geniş sınırlarına ulaşmış ve onluk sistemi temel alan ordu teşkilatı kurulmuştur."),
("Tarih","Osmanlı Kuruluş","ORTA","Osmanlı Devleti'nin ilk düzenli ordusu olan Yaya ve Müsellem birlikleri hangi padişah döneminde kurulmuştur?",
 ["Osman Bey","Orhan Bey","I. Murat","Yıldırım Bayezid","Çelebi Mehmet"],"B",
 "Yaya (piyade) ve Müsellem (atlı) birlikleri, Osmanlı'nın ilk düzenli ordusu olarak Orhan Bey döneminde kurulmuştur."),
("Tarih","Osmanlı Kuruluş","ORTA","Devşirme sistemine dayanan Yeniçeri Ocağı hangi padişah döneminde kurulmuştur?",
 ["I. Murat","Orhan Bey","Yıldırım Bayezid","II. Murat","II. Mehmet"],"A",
 "Pençik sistemi ve Yeniçeri Ocağı I. Murat döneminde kurulmuştur; devşirme sistemi bu yapıyı beslemiştir."),
("Tarih","Kurtuluş Savaşı","ORTA","Kurtuluş Savaşı'nın gerekçesi, amacı ve yönteminin ilk kez belirtildiği belge aşağıdakilerden hangisidir?",
 ["Havza Genelgesi","Amasya Genelgesi","Erzurum Kongresi kararları","Sivas Kongresi kararları","Misak-ı Millî"],"B",
 "22 Haziran 1919 tarihli Amasya Genelgesi'nde \"Vatanın bütünlüğü, milletin bağımsızlığı tehlikededir\" denilerek gerekçe; \"Milletin bağımsızlığını yine milletin azim ve kararı kurtaracaktır\" denilerek amaç ve yöntem belirtilmiştir."),
("Tarih","Kurtuluş Savaşı","ORTA","Manda ve himayenin ilk kez reddedildiği toplantı aşağıdakilerden hangisidir?",
 ["Sivas Kongresi","Amasya Görüşmeleri","Balıkesir Kongresi","Erzurum Kongresi","Alaşehir Kongresi"],"D",
 "\"Manda ve himaye kabul olunamaz\" kararı ilk kez Erzurum Kongresi'nde (23 Temmuz - 7 Ağustos 1919) alınmış, Sivas Kongresi'nde de tekrarlanmıştır."),
("Tarih","Kurtuluş Savaşı","KOLAY","Türkiye Büyük Millet Meclisi hangi tarihte açılmıştır?",
 ["19 Mayıs 1919","23 Temmuz 1919","23 Nisan 1920","30 Ağustos 1922","29 Ekim 1923"],"C",
 "TBMM 23 Nisan 1920'de Ankara'da açılmıştır."),
("Tarih","Kurtuluş Savaşı","ORTA","Mudanya Ateşkes Antlaşması aşağıdaki savaşlardan hangisinin ardından imzalanmıştır?",
 ["Sakarya Meydan Muharebesi","I. İnönü Muharebesi","Kütahya-Eskişehir Muharebeleri","II. İnönü Muharebesi","Büyük Taarruz (Başkomutanlık Meydan Muharebesi)"],"E",
 "Büyük Taarruz'un kazanılmasının ardından 11 Ekim 1922'de Mudanya Ateşkes Antlaşması imzalanmıştır."),
("Tarih","Atatürk İlkeleri","ORTA","Saltanatın kaldırılması (1 Kasım 1922) öncelikle hangi Atatürk ilkesiyle ilgilidir?",
 ["Halkçılık","Devletçilik","Cumhuriyetçilik","Laiklik","İnkılapçılık"],"C",
 "Saltanatın kaldırılmasıyla egemenliğin tek kişiye ait olduğu yönetim sona ermiş, millet egemenliğine dayalı cumhuriyet yönetiminin önü açılmıştır."),
("Tarih","Atatürk İlkeleri","ORTA","Halifeliğin kaldırılması (3 Mart 1924) doğrudan hangi Atatürk ilkesiyle ilgilidir?",
 ["Devletçilik","Laiklik","Milliyetçilik","Halkçılık","Cumhuriyetçilik"],"B",
 "Halifeliğin kaldırılmasıyla din ve devlet işleri birbirinden ayrılmaya başlanmıştır; bu doğrudan laiklik ilkesiyle ilgilidir."),
("Tarih","Atatürk İnkılapları","KOLAY","Türk Medeni Kanunu hangi yıl kabul edilmiştir?",
 ["1924","1925","1926","1928","1934"],"C","Türk Medeni Kanunu 17 Şubat 1926'da kabul edilmiştir."),
("Tarih","Atatürk İnkılapları","KOLAY","Soyadı Kanunu hangi yıl kabul edilmiştir?",
 ["1926","1928","1930","1934","1938"],"D","Soyadı Kanunu 21 Haziran 1934'te kabul edilmiştir."),
# ---------------- COĞRAFYA ----------------
("Coğrafya","Türkiye'nin Coğrafi Konumu","KOLAY","Türkiye hangi yarım kürelerde yer alır?",
 ["Kuzey ve Batı","Güney ve Doğu","Kuzey ve Doğu","Güney ve Batı","Yalnızca Batı"],"C",
 "Türkiye 36°-42° kuzey paralelleri ile 26°-45° doğu meridyenleri arasında yer alır; Kuzey ve Doğu yarım kürededir."),
("Coğrafya","Türkiye'nin Coğrafi Konumu","ORTA","Türkiye 26° ve 45° doğu meridyenleri arasında yer alır. Türkiye'nin en doğusu ile en batısı arasındaki yerel saat farkı kaç dakikadır?",
 ["60","72","76","80","90"],"C","Meridyen farkı 45 − 26 = 19'dur. Her meridyen 4 dakikalık fark yaratır: 19 · 4 = 76 dakika."),
("Coğrafya","Türkiye'nin Yer Şekilleri","ORTA","Türkiye sınırları içinden doğup yine Türkiye sınırları içinde denize dökülen en uzun akarsu hangisidir?",
 ["Fırat","Kızılırmak","Sakarya","Yeşilırmak","Dicle"],"B",
 "Kızılırmak yaklaşık 1355 km uzunluğuyla bu özelliğe sahip en uzun akarsudur. Fırat ve Dicle daha uzundur ama ülke dışına çıkar."),
("Coğrafya","Türkiye'nin Yer Şekilleri","KOLAY","Türkiye'nin yüzölçümü en büyük adası hangisidir?",
 ["Bozcaada","Gökçeada","Marmara Adası","Büyükada","Cunda Adası"],"B","Çanakkale'ye bağlı Gökçeada, Türkiye'nin en büyük adasıdır."),
("Coğrafya","Türkiye'nin Yer Şekilleri","ORTA","Kalkerli arazilerde oluşan karstik şekillere Türkiye'de en çok hangi bölgede rastlanır?",
 ["Karadeniz Bölgesi","Marmara Bölgesi","Ege Bölgesi","Akdeniz Bölgesi","Güneydoğu Anadolu Bölgesi"],"D",
 "Toros Dağları'nda, özellikle Teke ve Taşeli platolarında kalker yaygın olduğu için karstik şekiller en çok Akdeniz Bölgesi'nde görülür."),
("Coğrafya","Türkiye'nin İklimi","KOLAY","Her mevsimi yağışlı olan iklim tipi aşağıdakilerden hangisidir?",
 ["Akdeniz iklimi","Karasal iklim","Karadeniz iklimi","Step iklimi","Çöl iklimi"],"C","Karadeniz ikliminde yağış yılın her mevsimine dağılmıştır; en çok yağış sonbaharda düşer."),
("Coğrafya","Türkiye'nin İklimi","KOLAY","Akdeniz ikliminin doğal bitki örtüsü aşağıdakilerden hangisidir?",
 ["Bozkır","Maki","Çayır","Tundra","Savan"],"B","Akdeniz ikliminin doğal bitki örtüsü makidir; tahrip edildiği yerlerde garig görülür."),
("Coğrafya","Türkiye'nin İklimi","ORTA","Türkiye'de en az yağış alan yerlerden biri olan Tuz Gölü çevresi hangi coğrafi bölgededir?",
 ["Ege Bölgesi","Doğu Anadolu Bölgesi","Marmara Bölgesi","İç Anadolu Bölgesi","Güneydoğu Anadolu Bölgesi"],"D",
 "Tuz Gölü çevresi İç Anadolu Bölgesi'ndedir; yükseltinin az ve çevresinin dağlarla çevrili olması nedeniyle yıllık yağış 300 mm'nin altına iner."),
("Coğrafya","Nüfus ve Yerleşme","KOLAY","Türkiye'de nüfusu en fazla olan il aşağıdakilerden hangisidir?",
 ["Ankara","İzmir","İstanbul","Bursa","Antalya"],"C","İstanbul, Türkiye'nin en kalabalık ilidir."),
("Coğrafya","Nüfus ve Yerleşme","ORTA","Aritmetik nüfus yoğunluğu nasıl hesaplanır?",
 ["Tarım alanı ÷ toplam nüfus","Toplam nüfus ÷ toplam yüzölçümü","Kırsal nüfus ÷ kent nüfusu","Doğum sayısı ÷ ölüm sayısı","Tarımla uğraşan nüfus ÷ tarım alanı"],"B",
 "Aritmetik nüfus yoğunluğu, toplam nüfusun yüzölçümüne (km²) bölünmesiyle bulunur. E'deki formül tarımsal nüfus yoğunluğudur."),
# ---------------- VATANDAŞLIK ----------------
("Vatandaşlık","Yasama","KOLAY","1982 Anayasası'na göre (2017 değişikliğiyle) Türkiye Büyük Millet Meclisi kaç milletvekilinden oluşur?",
 ["450","500","550","600","650"],"D","2017 Anayasa değişikliğiyle milletvekili sayısı 550'den 600'e çıkarılmıştır (Madde 75)."),
("Vatandaşlık","Yasama","KOLAY","Anayasa'ya göre milletvekili seçilebilme yaşı kaçtır?",
 ["18","21","25","30","40"],"A","2017 değişikliğiyle 18 yaşını dolduran her Türk milletvekili seçilebilir (Madde 76)."),
("Vatandaşlık","Yasama","KOLAY","TBMM seçimleri kaç yılda bir yapılır?",
 ["3","4","5","6","7"],"C","2017 değişikliğiyle TBMM ve Cumhurbaşkanlığı seçimleri beş yılda bir aynı gün yapılır (Madde 77)."),
("Vatandaşlık","Yasama","KOLAY","Anayasa'ya göre yasama yetkisi kime aittir?",
 ["Cumhurbaşkanına","Türk Milleti adına Türkiye Büyük Millet Meclisine","Anayasa Mahkemesine","Bakanlara","Danıştaya"],"B",
 "Madde 7: Yasama yetkisi Türk Milleti adına TBMM'nindir. Bu yetki devredilemez."),
("Vatandaşlık","Yürütme","KOLAY","Anayasa'ya göre Cumhurbaşkanı seçilebilmek için kaç yaşını doldurmuş olmak gerekir?",
 ["30","35","40","45","50"],"C","Madde 101: Cumhurbaşkanı, 40 yaşını doldurmuş, yükseköğrenim yapmış ve milletvekili seçilme yeterliliğine sahip Türk vatandaşları arasından seçilir."),
("Vatandaşlık","Yürütme","ORTA","Anayasa'ya göre bir kişi kural olarak en fazla kaç defa Cumhurbaşkanı seçilebilir?",
 ["Bir","İki","Üç","Dört","Sınır yoktur"],"B","Madde 101: Bir kimse en fazla iki defa Cumhurbaşkanı seçilebilir. (İkinci döneminde Meclis seçimlerin yenilenmesine karar verirse bir kez daha aday olabilir; Madde 116.)"),
("Vatandaşlık","Yürütme","ZOR","Anayasa'ya göre aşağıdaki konulardan hangisi Cumhurbaşkanlığı kararnamesiyle düzenlenemez?",
 ["Bakanlıkların kuruluşu ve görevleri","Üst kademe kamu yöneticilerinin atanma usulü","Siyasi haklar ve ödevler","Yürütme yetkisine ilişkin konular","Kamu tüzel kişiliğinin kurulması"],"C",
 "Madde 104: Temel haklar, kişi hakları ve ödevleri ile siyasi haklar ve ödevler Cumhurbaşkanlığı kararnamesiyle düzenlenemez. Bakanlıklar, üst kademe yönetici atamaları ve (Madde 123'e göre) kamu tüzel kişiliği kararnameyle düzenlenebilir."),
("Vatandaşlık","Anayasa Hukuku Temel","ORTA","Anayasa'nın ilk üç maddesinin değiştirilemeyeceği ve değiştirilmesinin teklif edilemeyeceği hükmü hangi maddede yer alır?",
 ["1. madde","2. madde","3. madde","4. madde","5. madde"],"D","Madde 4: 1. maddedeki Cumhuriyet, 2. maddedeki Cumhuriyetin nitelikleri ve 3. madde hükümleri değiştirilemez ve değiştirilmesi teklif edilemez."),
("Vatandaşlık","Anayasa Hukuku Temel","KOLAY","Devletin dilinin Türkçe, başkentinin Ankara olduğu Anayasa'nın kaçıncı maddesinde düzenlenmiştir?",
 ["1. madde","2. madde","3. madde","4. madde","10. madde"],"C","Madde 3; devletin bütünlüğü, resmî dili, bayrağı, millî marşı ve başkentini düzenler."),
("Vatandaşlık","Temel Hak ve Ödevler","ORTA","Seçme, seçilme ve siyasi faaliyette bulunma hakkı Anayasa'da hangi başlık altında düzenlenmiştir?",
 ["Kişinin hakları ve ödevleri","Sosyal ve ekonomik haklar ve ödevler","Siyasi haklar ve ödevler","Genel hükümler","Yargı"],"C","Anayasa'nın ikinci kısmında haklar üç gruba ayrılır; seçme ve seçilme hakkı (Madde 67) \"Siyasi Haklar ve Ödevler\" bölümündedir."),
("Vatandaşlık","Yargı","KOLAY","Adli yargıda son inceleme mercii olan yüksek mahkeme aşağıdakilerden hangisidir?",
 ["Danıştay","Yargıtay","Anayasa Mahkemesi","Sayıştay","Uyuşmazlık Mahkemesi"],"B","Madde 154: Yargıtay, adliye mahkemelerince verilen ve kanunun başka bir adli yargı merciine bırakmadığı karar ve hükümlerin son inceleme merciidir."),
("Vatandaşlık","Yargı","KOLAY","İdari yargıda son inceleme mercii olan yüksek mahkeme aşağıdakilerden hangisidir?",
 ["Danıştay","Yargıtay","Anayasa Mahkemesi","Sayıştay","Hakimler ve Savcılar Kurulu"],"A","Madde 155: Danıştay, idari mahkemelerce verilen ve kanunun başka bir idari yargı merciine bırakmadığı karar ve hükümlerin son inceleme merciidir."),
("Vatandaşlık","Yargı","KOLAY","Kanunların Anayasa'ya şekil ve esas bakımından uygunluğunu denetleyen yüksek mahkeme hangisidir?",
 ["Yargıtay","Danıştay","Anayasa Mahkemesi","Sayıştay","Uyuşmazlık Mahkemesi"],"C","Madde 148: Anayasa Mahkemesi kanunların, Cumhurbaşkanlığı kararnamelerinin ve TBMM İçtüzüğünün Anayasa'ya uygunluğunu denetler."),
("Vatandaşlık","Yargı","ORTA","Hakimler ve Savcılar Kurulu (HSK) kaç üyeden oluşur?",
 ["11","13","15","17","22"],"B","Madde 159 (2017): HSK; Adalet Bakanı (başkan), Adalet Bakan Yardımcısı, Cumhurbaşkanının seçtiği 4 ve TBMM'nin seçtiği 7 üye olmak üzere 13 üyeden oluşur."),
]

# Cevap dağılımını dengele: sırası anlam taşımayan (sayı/tarih/madde içermeyen, açıklaması şık harfine atıf
# yapmayan) sorularda doğru şık, hedef harfteki şıkla yer değiştirir. Belirlenimci: her çalıştırmada aynı sonuç.
import re
def movable(o, e): return not any(re.search(r"\d", x) for x in o) and not re.search(r"\b[A-E]['’](d|n|y|t)", e) and o[0] != "Bir"
fixed = collections.Counter(a for (_,_,_,_,o,a,e) in Q if not movable(o, e))
goal = round(len(Q) / 5)
need = []
for L in "ABCDE": need += [L] * max(0, goal - fixed[L])
k = 0
for i,(s_,t,d,q,o,a,e) in enumerate(Q):
    if not movable(o, e) or k >= len(need): continue
    tgt = need[k]; k += 1
    o = list(o); ai, ti = "ABCDE".index(a), "ABCDE".index(tgt)
    o[ai], o[ti] = o[ti], o[ai]
    Q[i] = (s_,t,d,q,o,tgt,e)

H = ["ders","konu","alt_konu","tur","zorluk","soru","A","B","C","D","E","dogru","aciklama","kaynak","koken","telif","gorsel_url"]
errs = []
stems = set()
for i,(s,t,d,q,o,a,e) in enumerate(Q,1):
    if len(o) != 5: errs.append(f"{i}: şık sayısı {len(o)}")
    if len(set(o)) != 5: errs.append(f"{i}: tekrar eden şık")
    if a not in "ABCDE": errs.append(f"{i}: doğru {a}")
    if d not in ("KOLAY","ORTA","ZOR"): errs.append(f"{i}: zorluk")
    if q in stems: errs.append(f"{i}: tekrar soru")
    stems.add(q)
if errs: sys.exit("\n".join(errs))
out = os.path.join(os.path.dirname(__file__), "kpss-ornek-sorular.csv")
with open(out, "w", newline="", encoding="utf-8-sig") as f:
    w = csv.writer(f, delimiter=";", quoting=csv.QUOTE_MINIMAL)
    w.writerow(H)
    for s,t,d,q,o,a,e in Q:
        w.writerow([s,t,"","TEK",d,q,*o,a,e,"SınavKoç özgün","OZGUN","Platform özgün",""])
print(len(Q), "soru →", out)
print("ders:", dict(collections.Counter(x[0] for x in Q)))
print("cevap dağılımı:", dict(sorted(collections.Counter(x[5] for x in Q).items())))
print("zorluk:", dict(collections.Counter(x[2] for x in Q)))
