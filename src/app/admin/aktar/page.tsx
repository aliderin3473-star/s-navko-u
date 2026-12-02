import { ImportWizard } from "@/components/ImportWizard";
export default function Aktar() {
  return (<><h1 className="h1">Toplu Soru Aktarımı</h1>
    <p className="text-sm text-muted">Excel veya CSV ile çok sayıda soruyu tek seferde ekleyin. Dosya önce doğrulanır ve önizlenir; siz onaylamadan hiçbir soru kaydedilmez. Sistemde zaten olan veya dosyada tekrar eden sorular atlanır.</p>
    <ImportWizard /></>);
}
