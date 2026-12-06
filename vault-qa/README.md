# vault-qa

Aşama 2: Obsidian vault notları üstünde kaynak gösteren Q&A ajanı.

- **Vault:** `/Users/sam/AI-Workspace/from anthropic` (167 not, 12 ders klasörü, ~430k token)
- **Model:** `openai/gpt-oss-20b` (OpenRouter) — gerekçe `docs/DECISIONS.md`
- **Kapsam kararı:** yalnız bu klasör (tüm `notes/` değil) — gerekçe `docs/DECISIONS.md`

## Çalıştırma

```bash
cd vault-qa
npm run naif        # görev 1: ders-klasörü bağlamıyla 10 soru (retrieval yok)
npm run retrieval   # görev 2: BM25 top-5 parça + aynı 10 soru
npm run answer      # görev 3: retrieval + citation zorunluluğu (kod doğrulaması)
npm run traps       # görev 6: 5 tuzak soru (cevapsız/çok parçalı/karşılaştırmalı)
npm run score       # görev 4: recall@5, citation doğruluğu, cevapsız oranı
```

Kanıt logları `logs/` altında (git'e girmez): `naif.jsonl`, `retrieval.jsonl`, `answer.jsonl`, `traps.jsonl`, `retrieval-answers.md`.

## Naif vs Retrieval (aynı 10 soru, aynı sistem prompt'u, aynı model)

| Metrik | Naif (ders klasörü bağlamı) | Retrieval (BM25 top-5) | Fark |
|---|---|---|---|
| Girdi token (toplam) | 154.850 | **10.241** | **%93 düşüş** |
| Girdi token / soru | ~15.5k | ~1.0k | ~15× |
| Çıktı token (toplam) | 8.485 | 6.681 | ~%21 düşüş |
| Gecikme / soru (ort.) | 12.6 s | **5.8 s** | ~%54 hızlı |
| Maliyet (toplam) | $0.0057 | **$0.0012** | ~5× ucuz |
| Etiketli cevap | 4/10 | **9/10** | — |
| Kaynaksız cevap | 6/10 (3'ü tavan kesmesi) | **1/10** | — |
| "Yetersiz bağlam" | 0/10 | 1/10 | model bilmediğini söylemeye başladı |
| Citation doğruluğu (etiket gerçek parçada) | ölçülemedi (etiket az) | **%100 (25/25)** | görev 3 doğrulamasıyla |
| Uydurma kaynak (tuzaklar dahil) | — | **0** | görev 3 kabulü |

Not: "naif" brief'teki "tüm notlar tek bağlamda" halinin çalıştırılabilir çevirisi — tam korpus
(~430k token) hiçbir bağlama sığmadığı için bağlam = sorunun eşlendiği tek ders klasörü
(gerekçe ve tartışma: `journal/2026-12-06.md` yedinci tur).

## Retrieval skorları (görev 4)

- **recall@5: %52** · **hit-rate@5: %70** (7/10)
- Iskayan soruların deseni: diller arası kelime uyuşmazlığı (Türkçe sorgu ↔ İngilizce not başlıkları) — embedding deneyinin ölçümlü gerekçesi.

## Tuzak davranışı (görev 6)

- 3 cevapsız soruda model 3 kez uydurmadan "yetersiz bağlam" dedi (naif modda 0/10'du).
- 4/5 doğru; kaçan tuzak çok kaynaklı karşılaştırma sorusu — top-5, tanım parçalarından tekini getirdi.

## Testler

`../loopkit/node_modules/.bin/tsx --test src/*.test.ts` → vault-qa 16 + loopkit 30, hepsi yeşil.

## Spine dosyaları (final incelemesi bekliyor)

`src/retrieval.ts`, `src/answer.ts`, `src/context.ts` — bu turda ajan yazdı; `docs/WORKFLOW.md` 5. adım (kendi kelimeleriyle yeniden yazma) kullanıcıda.
