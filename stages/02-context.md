# Aşama 2 — Context engineering

**Süre:** 5 gün (~10 saat) · **Ajan payı:** %25 · **Proje:** `vault-qa`

## Amaç

Ajanın doğru cevabı **bulmasını** sağlamak: bağlama ne gireceğine karar vermek, kaynak göstermek, yetmediğinde "bilmiyorum" demek. Bu aşama, agentic AI'da kalite farkının çoğunun yaşandığı yer.

## Deliverable

Obsidian vault'undaki (`from anthropic` klasörü, ~167 not) notlar üstünde çalışan bir Q&A ajanı: soruya kaynak dosya + başlık ile cevap verir, kaynak yoksa cevap vermez.

## Görev merdiveni

1. **Naif taban.** Tüm notları tek bağlama koy, 10 soru sor, cevapları kaydet. *Bittiğinde:* kaç cevabın kaynak gösteremediği ve toplam token yazılı.
2. **Grep/BM25 retrieval.** Kendi arama aracın: sorgu → en iyi 5 parça. Chunking kararı senin (başlık bazlı önerilir, notlar zaten ders ders ayrılmış). *Bittiğinde:* aynı 10 soruda token %70+ düşer, doğruluk korunur.
3. **Citation zorunluluğu.** Cevap formatı: `[dosya > başlık]` etiketli iddialar; kaynak yoksa `yetersiz bağlam`. *Bittiğinde:* uydurma kaynak oranı 10 soruda 0.
4. **Skorlama.** Retrieval kalitesini ayrı ölç: recall@5 (doğru parça getirildi mi), citation doğruluğu (etiket gerçekten o metinde mi), cevapsız soru oranı. *Bittiğinde:* üç metrik journal'da.
5. **Bağlam bütçesi.** Sabit bir token bütçesi (ör. 4k) içinde: sistem prompt'u + 5 parça + geçmiş. Aşınca neyi atacağını **sen** karar ver. *Bittiğinde:* uzun sohbette bütçe taşmıyor, testi var.
6. **Zor sorular.** 10 soruya 5 "tuzak" ekle: notlarda cevabı olmayan, iki notta çelişen, çok parçalı. *Bittiğinde:* "yetersiz bağlam" cevabı doğru veriliyor.
7. **Karşılaştırma.** Naif vs retrieval: doğruluk, token, gecikme tablosu. *Bittiğinde:* tablo README'de.

## El yazımı (spine)

`src/retrieval.ts` (skorlama + chunk seçimi), `src/context.ts` (bütçe ve kırpma), `src/answer.ts` (citation zorunluluğu).

Ajana devredilebilen: markdown parser yardımcıları, tablo üretimi, CLI, dosya indeksleme scripti.

## Kabul kriterleri

- [ ] 20 soruluk sette kaynaksız cevap oranı %10'un altında ve ölçüm journal'da.
- [ ] Retrieval, naif yaklaşıma göre token'ı en az %50 düşürüyor; doğruluk düşmüyor.
- [ ] Bütçe taşma testi: 30 mesajlık sohbet, sabit bütçe, hata yok.
- [ ] Cevaplar tıklanabilir dosya yolu veriyor; verdiğim her etiket gerçekten o notta var.
- [ ] "Bilmiyorum" davranışı en az 3 testte doğrulanmış.

## Demo

Aynı soruyu iki modda çalıştır: naif (12k token, kaynaksız) vs retrieval (2.4k token, kaynaklı). Yan yana 30 saniye.

## Tuzaklar

- Chunking'i ajana bırakmak → her seferinde farklı, ölçülemez sistem. Karar senin, kod ajanın.
- Embedding'e erken geçmek: BM25 + başlık hiyerarşisi bu ölçekte çoğu zaman yeterli. Önce ölç, sonra vektör ekle.
- Citation'ı "modelin işine" bırakmak → model etiketi uydurur. Etiketi retrieval'dan gelen parçaya **kodla** bağla.
- Bağlamı büyütüp "daha iyi olur" varsaymak → lost-in-the-middle; aynı sette ölçmeden inanma.

## Notlar

`docs/LEARNING.md` aşama 2 satırı. Ayrıca bu aşama, `research` skill'inin nasıl çalıştığını anlamak için iyi bir fırsat: kendi ajanınla aynı işi yaptırıp karşılaştır.
