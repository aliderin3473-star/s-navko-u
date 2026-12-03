import Link from "next/link";
import { CONSENT_VERSION } from "@/lib/legal";

export const metadata = { title: "Aydınlatma Metni ve Gizlilik" };

// ŞABLON METİN: yayına almadan önce bir hukukçu tarafından gözden geçirilmeli ve veri sorumlusu bilgileri doldurulmalıdır.
export default function Gizlilik() {
  const h = "mt-5 text-base font-bold";
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 text-sm leading-relaxed">
      <Link href="/" className="text-xs font-semibold text-brand">← Ana sayfa</Link>
      <h1 className="h1 mt-3">Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni</h1>
      <p className="mt-1 text-xs text-muted">Sürüm {CONSENT_VERSION} · 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında</p>
      <p className="mt-3 rounded-xl bg-soft p-3 text-xs text-muted">Bu metin bir şablondur. Yayına almadan önce hukuki inceleme yapılmalı ve veri sorumlusunun unvanı, adresi ve iletişim bilgileri eklenmelidir.</p>

      <h2 className={h}>1. Veri sorumlusu</h2>
      <p>SınavKoç platformu ([şirket unvanı], [adres], [iletişim e-postası]) veri sorumlusu sıfatıyla kişisel verilerinizi aşağıda açıklanan şekilde işler.</p>

      <h2 className={h}>2. İşlenen veriler</h2>
      <ul className="ml-5 list-disc space-y-1">
        <li>Kimlik ve iletişim: ad soyad, e-posta adresi.</li>
        <li>Hesap güvenliği: şifrenizin geri döndürülemez özeti (şifrenin kendisi saklanmaz), oturum bilgileri.</li>
        <li>Eğitim verileri: hedef sınav, sınav tarihi, günlük hedefler, çözülen sorular ve cevaplar, yanlış defteri, notlar, kartlar, deneme sonuçları, çalışma programı ve süreleri.</li>
        <li>Yüklediğiniz dosyalar ve kaynaklar.</li>
        <li>Abonelik ve ödeme kayıtları (kart bilgileri platformda saklanmaz, ödeme kuruluşu tarafından işlenir).</li>
        <li>Bildirim tercihleri ve bildirim için cihaz abonelik bilgisi.</li>
      </ul>

      <h2 className={h}>3. İşleme amaçları ve hukuki sebepler</h2>
      <p>Verileriniz; üyelik sözleşmesinin kurulması ve ifası (KVKK m.5/2-c), size özel çalışma programı, istatistik ve tekrar takvimi oluşturulması, hizmet güvenliğinin sağlanması ve hukuki yükümlülüklerin yerine getirilmesi (m.5/2-ç) ile meşru menfaat (m.5/2-f) kapsamında işlenir.</p>

      <h2 className={h}>4. Aktarım</h2>
      <p>Verileriniz satılmaz ve reklam amacıyla paylaşılmaz. Yalnızca hizmetin sunulması için gerekli olan barındırma, veritabanı, e-posta/bildirim ve ödeme hizmet sağlayıcılarına, gerekli olduğu ölçüde aktarılır. Yurt dışında bulunan sağlayıcılara aktarım KVKK m.9 hükümlerine uygun yapılır.</p>

      <h2 className={h}>5. Saklama süresi</h2>
      <p>Verileriniz hesabınız açık olduğu sürece saklanır. Hesabınızı sildiğinizde eğitim verileriniz ve yüklediğiniz dosyalar kalıcı olarak silinir. Mevzuat gereği saklanması zorunlu ödeme kayıtları, sizinle bağlantısı kesilerek yasal süre boyunca tutulur.</p>

      <h2 className={h}>6. Haklarınız (KVKK m.11)</h2>
      <p>Verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme, itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz. Uygulama içinden:</p>
      <ul className="ml-5 list-disc space-y-1">
        <li><b>Profil → Verilerim → Verilerimi indir</b> ile tüm verilerinizin bir kopyasını alabilirsiniz.</li>
        <li><b>Profil → Verilerim → Hesabımı sil</b> ile hesabınızı ve verilerinizi kalıcı olarak silebilirsiniz.</li>
      </ul>
      <p className="mt-2">Diğer talepleriniz için [iletişim e-postası] adresine yazabilirsiniz; başvurular en geç 30 gün içinde yanıtlanır.</p>
    </main>
  );
}
