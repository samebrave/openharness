# evalset

Aşama 3: eval harness — loopkit + vault-qa ajanlarını ölçen koşucu, graders, judge ve regresyon kapısı.

## Çalıştırma

```bash
cd evalset
npm run eval              # --smoke: kolaylar (8 görev, ~40 s, ~$0.001)
npm run eval -- --full    # 20 görev (~4-5 dk, ~$0.004)
npm run gate              # son koşumun pass-rate'i eşiğe bakar (varsayılan %80)
npm run gate -- 0.9       # eşik override
```

- Golden set: `golden.json` (20 görev: 8 kolay, 8 orta, 4 zor — her görevde kontrol tipi)
- Rapor: `logs/results.json` + `logs/rapor.md`; koşum geçmişi `logs/history.jsonl`
- Eval koşumlarının loopkit logları `evalset/logs/eval-*.jsonl` altında (runner'dan koşulunca chdir sonrası modül sabiti nedeniyle evalset'e yazılır — bilinen not)

## Grader tipleri (`src/graders.ts` — spine)

`containsAll` (cevapta beklenen kelimeler) · `fileExists` · `fileContains` · `jsonValid` · `citationsMin` · `judge` (deterministik kontrol yetmediğinde LLM judge — modeli ajan modelinden farklı: ernie, 429'da flint'e düşer).

## Kır-kırmızı döngüsü (kabul kriteri — adım adım)

1. **Yeşil baseline al:**
   ```bash
   npm run eval && npm run gate     # → pass-rate 88%, GEÇTİ
   ```
2. **Bilerek boz:** retrieval'i kesen anahtar var:
   ```bash
   EVAL_BREAK=1 npm run eval        # vault görevleri bağlam alamaz → citation görevleri düşer
   ```
   Sonuç: pass-rate 3/8 (%38), raporda düşen görevler görünür (e04, e05, e07, e08).
3. **Kapıyı gör:**
   ```bash
   npm run gate                     # → DURDURULDU — pass-rate eşiğin altında
   ```
4. **Bozmaya geri al, yeşile dön:**
   ```bash
   npm run eval && npm run gate     # → GEÇTİ
   ```

Gerçek karşılığı: gerçek bir bozma = citation zorunluluğunu kaldırmak ya da retrieval'ı kırmak — kapı, bu tür değişikliklerin commit'e girmesini engeller.

## Mevcut baseline (2026-12-06)

- Smoke: 7/8 (%88) · Full: 18/20 (%90) · $0.0035, 56 tur
- Kalıcı kırmızılar (bilinen vakalar):
  - `e03` — 4D sorusu: retrieval doğru dosyayı buluyor ama meta bölümleri getiriyor; dört D cevapta yok (journal: dosya isabeti ≠ bölüm isabeti)
  - `z04` — steerability sorusu: Türkçe sorgu ↔ İngilizce başlık; judge 5/10
- Not: `z01` (TODO görevi) bir koşumda kırmızıydı, bir koşumda yeşil — gpt-oss'un "yerleşememe" davranışı varyanslı; tek koşum hakem değil.

## Spine dosyaları (final incelemesi bekliyor)

`src/graders.ts`, `src/judge-prompt.ts`, `src/runner.ts`, `src/gate.ts`
