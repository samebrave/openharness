---
name: dogrula-iddia
description: Model/ajan bir sayım, satır numarası, karşılaştırma sonucu ya da "yok/tamam" iddiası bildirdiğinde bu skill'i yükle: iddiayı kodla doğrulama kontrol listesi. Tetikleyiciler — "kaç satır", "tekrar var mı", "tüm dosyalar aynı mı", off-by-one şüphesi, kısayol atlatma şüphesi.
---

# dogrula-iddia

Model iddiaları kodla doğrulanır; asla kabul edilmez. Kontrol listesi:

1. **Sayım iddiası** ("X satır", "X dosya", "X tekrar") → `wc -l`, `ls | wc -l`, `sort | uniq -d` ile ölç. Modelin dediğiyle eşleşmiyorsa ölçüm kazanır.
2. **Kapsam iddiası** ("tüm dosyaları okudum", "hepsi temiz") → işin büyüklüğünü bağımsız say: dosya listesi, `git status`, `rg --count`. Model işi atladıysa (kısayol) çıktısı çelişkili olur — çelişkiyi raporda işaretle.
3. **Durum iddiası** ("dosya yazıldı", "testler geçti", "fark yok") → disk/çıktıdan doğrula: dosya var mı, test çıktısı satırı, `git diff --stat`. Araç çıktısını modelden dinleme.
4. **Sentez iddiası** ("4 farklı ders var" gibi kesin sayılar) → modelin gördüğü bağlam parça sayısını kontrol et; kısmi bağlamdan genelleme yapılmış olabilir. Bağlam yetersizse iddiayı reddet, yeniden getir.
5. Doğrulama maliyeti düşüktür (saniyeler); iddianın doğrulanmamasının maliyeti yüksektir (yanlış rapor). Şüphede doğrula.

Bulguları raporla: iddia / ölçüm / fark. Fark varsa harness-log'a satır ekle.
