# STATE

Tek doğruluk kaynağı. Her oturum sonunda güncellenir; yeni oturum buradan başlar.

## Şu an

- **Tarih:** 2026-12-06
- **Aşama:** 3 — Eval harness (`stages/03-evals.md`, proje `evalset`) — görev 1-6 ajan tarafında tamam; kalan: görev 7 (judge-insan uyuşması, kullanıcı), gate'in pre-commit/CI bağlanması
- **Durum:** evalset kuruldu ve koşuldu: golden set 20 görev, 6 grader tipi, LLM judge (ernie, flint yedek), sıralı runner + rapor, pass-rate kapısı. **Full: 18/20 (%90), $0.0035, 262 s; smoke 7/8 (36 s — 3 dk kriteri ✓). Kır-kırmızı döngüsü canlı: EVAL_BREAK=1 → 3/8 → kapı DURDURULDU → yeşile dönüş.** Kalıcı kırmızılar: e03 (4D bölüm-granülaritesi), z04 (diller arası). Aşama 2 tamamen kapandı (formal set kaynaksız 0/20 ✓, 30 mesaj sohbet 0/15 taşma ✓, embedding deneyi: nomic BM25'i geçemedi). Test toplamı: vault-qa 18 + loopkit 30.
- **Bütçe:** ~0.045 USD harcandı (program hedefi: toplam < 30 USD; anahtar kotası kalan ~1.40)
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

1. **FİNAL incelemesi (kullanıcı)** — artık 8 spine dosya birikti, satır satır okuma + kritik satırları kendi kelimelerinle yeniden yazma (WORKFLOW 5. adım): `loopkit/src/provider.ts`, `loopkit/src/loop.ts`, `loopkit/src/tools.ts` (getCwd değişikliği), `vault-qa/src/retrieval.ts`, `vault-qa/src/answer.ts`, `vault-qa/src/context.ts`, `evalset/src/graders.ts`, `evalset/src/runner.ts`, `evalset/src/gate.ts`. Brief başına aşama 1 bu olmadan kapanmaz.
2. **Görev 7 (aşama 3) — judge güvenilirliği: ✅ tamamlandı** — 10 cevapta insan vs judge (gpt-oss-120b) kıyası: geç/kaldı kararı 9/10 (%90, hedef %80), ortalama sapma 1.7; rubric revizyonu gerekmedi. Rapor: `evalset/logs/judge-kalibrasyon.md` (insan puanları: `insan-puan.md`, judge skorları: `judge-skor.jsonl`).
3. **Gate'i gerçek kapıya bağla: ✅ tamamlandı** — `.githooks/pre-commit` (son eval koşumunun `results.json`unu okur, model çağrısı yok, eşik %80). Kurulum: `git config core.hooksPath .githooks` (repo-lokal, yeni klonda bir kez çalıştırılır).
4. **Opsiyonel**: bge-m3 çok dilli embedding pull (~1.2GB, kullanıcı kararı — nomic deneyi gerekçeli), 30 s demo kaydı.

## Açık sorular

- (b) görevinin çıktı sözleşmesi: "tabloya çevir" nereye yazılır? (Aşama 2'nin eval setine girmeden tanımlanacak; vaka: `journal/2026-12-06.md` altıncı tur, nano'nun README düzenlemesi.)

## Son oturumun sonucu

Aşama 2 tamamen kapandı (formal set 0/20 kaynaksız, 30 mesaj sohbet 0/15 taşma, embedding deneyi tuzak kanıtlı) ve aşama 3'ün koşucu tarafı kuruldu: golden 20 görev, 6 grader, judge, kapı — full koşum 18/20 %90, kır-kırmızı döngüsü canlı yaşandı; kalan: judge-insan uyuşması (kullanıcı), gate'in kapıya bağlanması, final incelemesi (8 spine dosya).
