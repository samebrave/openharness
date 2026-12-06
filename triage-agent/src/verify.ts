/**
 * verify.ts — hipotez doğrulama (aşama 6, görev 4).
 * Model hipotez üretir; KOD doğrular: dosya var mı, iddia edilen metin/başlık
 * gerçekten dosyada mı. Doğrulanmayan hipotez rapora düşmez.
 */
import { existsSync, readFileSync } from 'node:fs';

export type Hipotez = {
  dosya: string;            // vault'a göre göreli yol
  bolumIspiti: string;      // dosyada geçmesi beklenen başlık/bölüm metni
  bulgu: string;            // ne eksik / ne çelişkili
};

export type Dogrulanmis = { hipotez: Hipotez; gecerli: boolean; neden: string };

export function dogrula(vaultKok: string, h: Hipotez): Dogrulanmis {
  const tamYol = `${vaultKok.replace(/\/$/, '')}/${h.dosya.replace(/^\//, '')}`;
  if (!existsSync(tamYol)) {
    return { hipotez: h, gecerli: false, neden: 'dosya yok — uydurma dosya adı' };
  }
  const icerik = readFileSync(tamYol, 'utf8');
  const normalize = (m: string) => m.toLocaleLowerCase('tr').replace(/[\u2010-\u2015\u2212-]/g, '-').replace(/\s+/g, ' ');
  if (!normalize(icerik).includes(normalize(h.bolumIspiti))) {
    return { hipotez: h, gecerli: false, neden: 'iddia edilen bölüm/başlık dosyada yok' };
  }
  return { hipotez: h, gecerli: true, neden: 'dosya + bölüm ispatı doğrulandı' };
}
