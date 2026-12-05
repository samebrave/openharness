# WORKFLOW

Günde 2 saat, haftada ~14 saat. Amaç hem kas geliştirmek hem ajanı verimli kullanmak — ikisi çelişmez, sıraları var.

## Günün 2 saati

| Blok | Süre | Ne |
|---|---|---|
| Recall | 20 dk | Dünün spine kodunu **kapalı kitap** yeniden yaz ya da çalışma prensibini sesli anlat. Ajan yok. |
| Spine | 60 dk | Aşamanın el yazımı listesindeki dosya. Editörde ajan kapalı; gerekiyorsa sadece doküman okumak için soru sor. |
| Glue + review | 30 dk | Ajanla çevre kod, test, refactor. Çıktıyı `docs/WORKFLOW.md` sonundaki inceleme listesiyle denetle. |
| Journal | 10 dk | `journal/` günlük satır + `journal/harness-log.md` sürtünme satırı + `docs/STATE.md` güncellemesi. |

Uzun oturumda blokları çevir: spine'ı günün en zinde saatine koy, glue'yu yorgun saate.

## El yazımı vs ajan — karar kuralı

**Soru:** "Bu dosyayı bir daha sıfırdan yazabilmem gerekiyor mu?" Cevap evet ise **el yazımı**. Hayır ise ajana devret.

El yazımı olan tipik dosyalar:

- Model çağrısı ve mesaj döngüsü (agent loop), araç şeması ve dispatch'i
- Bağlam seçimi/kırpma, retrieval skorlaması, citation üretimi
- Eval runner, judge prompt'u, regresyon kapısı mantığı
- Bütçe/tur sayacı, hata toparlama politikası
- Subagent devir sözleşmesi (neyi devrediyor, ne dönüyor)

Ajana devredilebilen:

- CLI argümanları, dosya okuma/yazma yardımcıları, tablo/rapor biçimlendirme
- HTTP retry, env okuma, log kurulumu
- Test iskeleti (senaryoyu sen yazarsın, kodu ajan)
- README/dokümantasyon, commit mesajı, CI YAML

## Spec → ajan → inceleme (5 adım)

1. **Tahmin et.** Fonksiyonun imzasını ve beklenen davranışını kâğıda yaz: girdi, çıktı, hata durumları. Ajanın çözümüne bakmadan önce "ben olsam şöyle yazardım" cümlesini kurabilmelisin.
2. **Testi önce sen yaz.** Kabul kriterini çalıştırılabilir 3–5 test cümlesine indir.
3. **Ajanı daralt.** Prompt: hedef dosya, imza, testler, yasaklar (yeni bağımlılık yok, dosya dışına dokunma), çıktı biçimi. Belirsiz istek = pahalı yanlış.
4. **Diff'i satır satır oku.** Anlamadığın satır varsa merge etme; önce "bu satır neden burada" diye sor, sonra kendin yeniden yaz.
5. **Bir parçayı geri al.** Çalışan çözümün kritik 10–20 satırını sil ve kendin yeniden yaz. Öğrenme burada olur; ajanın yazdığı kodu okumak öğrenme değildir.

## Predict-then-check

Her ajan çıktısı için tek cümle tahmin yaz: "bu fonksiyon X döndürecek, Y'de patlayacak". Sonra çalıştır. Tahmin tutmuyorsa model hakkındaki zihinsel modelin eksik — not et.

## Haftada bir: ajansız gün (bug hunting)

Haftanın bir bloğunda ajanı kapat, aşama kodundan rastgele bir hatayı kendin ayıkla: bir env değişkenini boz, döngü sınırını düşür, tool şemasını geçersiz yap. Belirtiyi oku, hipotez kur, düzelt. Bu, "kodu kendim yazmalı mıyım" sorusunun cevabı: **yazmak zorunda değilsin, ayıklamak zorundasın.**

## Ajan diff'i inceleme listesi

- Davranış sözleşmeye uyuyor mu (imza, hata yolu, dönüş tipi)?
- Yeni bağımlılık/global state/gizli retry eklendi mi?
- Test gerçekten iddia ettiğim şeyi mi test ediyor, yoksa implementasyonu mu kopyalıyor?
- Benzer mantık repoda ikinci kez mi yazıldı (tek kaynak ihlali)?
- Sildiğim satırlar geri gelmiş mi (ajan sessizce eski davranışı geri koyabilir)?

## Ne zaman ajan kullanmak zararlı

- Öğrenme hedefi olan dosyada (spine) — anında hazır cevap, kas gelişimini sıfırlar.
- Anlamadığın bir kavramı "çalışan kod" ile geçiştirmek istediğinde.
- Ölçüm yokken "daha iyi prompt" avında: ajanla prompt yazmak, eval olmadan sadece gürültü üretir.

## Ne zaman ajan şart

- Tekrar eden mekanik iş (10+ benzer dosya, tablo, dönüşüm).
- Bilmediğin bir API'nin keşfi (doküman taraması, örnek çıkarma) — sonra kendin yaz.
- Kod incelemesi ve hipotez üretme; karar sende kalır.
