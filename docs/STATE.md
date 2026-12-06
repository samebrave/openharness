# STATE

Tek doğruluk kaynağı. Her oturum sonunda güncellenir; yeni oturum buradan başlar.

## Şu an

- **Tarih:** 2026-12-06
- **Aşama:** 2 — Context engineering (`stages/02-context.md`, proje `vault-qa`) — **ajan tarafında 7/7 görev tamam**; kapanış için: final incelemesi (kullanıcı), opsiyonel 20 soruluk formal set + embedding deneyi
- **Durum:** Karşılaştırma tablosu README'de (görev 7 ✓): naif vs retrieval — girdi token %93 düşüş, gecikme %54 hızlı, maliyet ~5× ucuz, etiketli cevap 4/10 → 9/10, citation %100, uydurma kaynak 0. Test toplamı: vault-qa 16 + loopkit 30, yeşil. Aşama 2 kabul kriterlerinden ağsız ölçülebilenler tamam; 20 soruluk set kaynaksız oranı kriteri (%10 altı) formal set gerektiriyor.
- **Bütçe:** ~0.040 USD harcandı (program hedefi: toplam < 30 USD; anahtar kotası kalan ~1.41)
- **Stack:** TypeScript (Node 20+, `tsx`), tek OpenAI-uyumlu adapter — gerekçe `docs/DECISIONS.md`

## Kanıt durumu

| Ne | Durum |
|---|---|
| Tip güvenliği (`tsc --noEmit`) | ✅ ölçüldü |
| Araç katmanı (20 test: okuma/yazma, bozuk JSON, eksik alan, yanlış tip, bilinmeyen araç, ENOENT, cwd dışı, yasaklı komut, allowlist, tırnak, argv) | ✅ ölçüldü — `src/tools.test.ts` |
| Döngü mantığı (6 test: tur limiti, bütçe freni, araç hatası, usage yokluğu, çökme) | ✅ ölçüldü — `src/loop.test.ts` |
| Maliyet hesabı + JSONL kaydı (4 test) | ✅ ölçüldü — `src/log.test.ts` |
| Streaming (SSE, birikimli araç argümanı, kesintide yarım JSON parse edilmez) | ✅ gerçek koşuda doğrulandı — `journal/2026-12-06.md` dördüncü tur |
| Gerçek model çağrısı (3 tur, 2.851 girdi / 267 çıktı token, maliyet $0) | ✅ ölçüldü — `logs/e3b651f6.jsonl` |
| Üç görev (görev 7) | ✅ ölçüldü, (c) ikinci denemede — `journal/2026-12-06.md` |
| İkinci provider/model karşılaştırması | ✅ ölçüldü — gemini-2.5-flash-lite elendi, gpt-oss-20b seçildi; `journal/2026-12-06.md` ikinci tur |
| Bütçe freni gerçek koşuda | ✅ kanıtlandı: `MAX_USD_PER_RUN=0.0005` ile 10 turda `stoppedBecause=budget` — `logs/ffce0d52.jsonl` |
| Free-router varyansı | ✅ ölçüldü: aynı görev 12/9/11 tur; router'ın model seçimi loga düşmüyor — `journal/2026-12-06.md` beşinci tur |
| Kabul kriterleri (5/5) | ✅ — `journal/2026-12-06.md` altıncı tur tablosu; Ollama kanıtı `logs/e2645dd7.jsonl` |

## Sıradaki eylemler (sırayla)

1. **FİNAL incelemesi (kullanıcı)** — ajan tarafı bitişi:
   - Spine dosyaları satır satır oku + kritik satırları kendi kelimelerinle yeniden yaz (WORKFLOW 5. adım): `loopkit/src/provider.ts`, `loopkit/src/loop.ts`, `vault-qa/src/retrieval.ts`, `vault-qa/src/answer.ts`, `vault-qa/src/context.ts`. Brief başına aşama 1 bu olmadan kapanmaz.
   - Aşama 1 + 2 kabul kriterlerini README/journal üzerinden tek tek onayla.
2. **Opsiyonel (kullanıcı kararı)**: 20 soruluk formal set (kaynaksız oranı %10 altı kriteri), embedding deneyi (gerekçe ölçümlü: diller arası uyuşmazlık, recall %52), uzun sohbet gerçek koşumu (~$0.003), 30 s demo kaydı (aşama brieflerindeki demo tanımı).
3. Karar verildikçe aşama 3'e geçiş: `stages/03-evals.md` — eval harness; bugünün karnesi (gpt-oss yerleşememe, gemini izin-sorma, nano length) eval setinin ilk vakaları. **Aşama 3'ten iki zorunluluk çıktı:** (1) eval seti çoklu modelle koşulacak (vakalar model-bağımsız/modele-özel ayrıştırıldı), (2) her prompt değişikliği tüm modellerde regresyon testine girecek — flint'ta prompt gerilemesi canlı yaşandı.

## Açık sorular

- (b) görevinin çıktı sözleşmesi: "tabloya çevir" nereye yazılır? (Aşama 2'nin eval setine girmeden tanımlanacak; vaka: `journal/2026-12-06.md` altıncı tur, nano'nun README düzenlemesi.)

## Son oturumun sonucu

Aşama 2'nin ajan tarafındaki 7 görevi tamamlandı: karşılaştırma tablosu README'de (girdi %93 düşüş, maliyet 5× ucuz, citation %100, uydurma 0); final incelemesi (5 spine dosya) ve opsiyonel formal set/embedding deneyi kullanıcıda.
