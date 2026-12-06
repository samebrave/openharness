# STATE

Tek doğruluk kaynağı. Her oturum sonunda güncellenir; yeni oturum buradan başlar.

## Şu an

- **Tarih:** 2026-12-06
- **Aşama:** 1 — Raw loop (`stages/01-raw-loop.md`) — **kod tarafı ve kabul kriterleri tamam**; kapanış kararı kullanıcıda (spine incelemesi + görev 7 model seçimi)
- **Durum:** Beş kabul kriterinin beşi de kanıtlı (tablo aşağıda). Ollama ayağı da doğrulandı: `qwen3:4b` lokal koşu 2 turda çözüyor ama muhakemeyi content'e yazdığı için 8192 çıktı tavanı istiyor; `think:false` bayrağı etkisiz. Dört modelin karnesi: hiçbiri üç görevi birden tek başına yapamıyor (karne `journal/2026-12-06.md`). `tsc` yeşil, **30/30** test yeşil.
- **Bütçe:** ~0.030 USD harcandı (program hedefi: toplam < 30 USD; anahtar kotası kalan ~1.46)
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

1. **Spine incelemesi — FİNALDE (kullanıcı erteledi)**: `src/provider.ts` (SSE okuma, toolAcc birikimi, kesinti yolu) + `src/loop.ts` (prompt satırları, onDelta) satır satır okunacak; kritik 10-20 satır silinip kendi kelimeleriyle yeniden yazılacak (WORKFLOW 5. adım). Journal dördüncü tur "Kullanıcıya not" bölümü. **Bu eylem tamamlanmadan aşama 1 kapanmış sayılmaz.**
2. **Aşama 2 başlangıcı** (`stages/02-context.md`, proje `vault-qa`, kapsam: yalnız `from anthropic` ~167 not): spine dosyalar `retrieval.ts`, `context.ts`, `answer.ts`; ilk görev naif taban — tüm notları tek bağlama koy, 10 soru sor, kaynaksız cevap oranı ve toplam token'ı yaz.
3. Görev 7'nin (b) çıktı sözleşmesi: "tabloya çevir" nereye yazılır — eval setine girmeden tanımlanacak (journal altıncı turdaki README düzenlemesi vakası).

## Açık sorular

- (b) görevinin çıktı sözleşmesi: "tabloya çevir" nereye yazılır? (Aşama 2'nin eval setine girmeden tanımlanacak; vaka: `journal/2026-12-06.md` altıncı tur, nano'nun README düzenlemesi.)

## Son oturumun sonucu

Aşama 1'in beş kabul kriteri de kanıtlandı (Ollama ayağı dahil: qwen3:4b lokal koşu, muhakeme-content dersi); ajan tarafında aşama 1 teknik olarak kapandı — kapanış kararı (spine incelemesi + görev 7 model seçimi) kullanıcıda.
