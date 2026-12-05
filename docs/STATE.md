# STATE

Tek doğruluk kaynağı. Her oturum sonunda güncellenir; yeni oturum buradan başlar.

## Şu an

- **Tarih:** 2026-12-06
- **Aşama:** 1 — Raw loop (`stages/01-raw-loop.md`)
- **Durum:** Aşama 1, gün 1. `loopkit` kodu tamam: `types/provider/tools/loop` yazıldı, `npm run typecheck` yeşil, araç katmanı 10 senaryoyla test edildi. Eksik: gerçek model çağrısı (API anahtarı).
- **Bütçe:** 0 USD harcandı (program hedefi: toplam < 30 USD)
- **Stack:** TypeScript (Node 20+, `tsx`), tek OpenAI-uyumlu adapter — gerekçe `docs/DECISIONS.md`

## Sonraki eylemler (sırayla)

1. `cd loopkit && cp .env.example .env` — OpenRouter anahtarını + tool-calling destekli bir model adını doldur (adı katalogdan doğrula). Provider hazır değilse Ollama ile başla.
2. `npm run dev -- "package.json'u oku ve bağımlılıkları listele"` — ilk gerçek model çağrısı. Beklenen: 1-2 tur, araç çağrısı, özet; sonda tur/maliyet satırı.
3. Üç görevi sırayla çalıştır (TODO raporu, başlık tablosu, bozuk JSON) — `stages/01-raw-loop.md` görev 7.
4. Streaming (görev 5) ve ayrı testler: bozuk araç argümanı, tur limiti, bütçe limiti. Testleri sen yazarsın.
5. `journal/0000-template.md`'yi bugünün tarihiyle kopyala; ilk kaydı doldur.

## Açık sorular

- Lokal model tool-calling'de yeterince güvenilir mi, yoksa mekanik iterasyon için bile OpenRouter'ın ucuz modeli mi gerekli? (Aşama 1 görev 5'te ölçülecek.)
- Vault Q&A projesinde (aşama 2) hangi klasör kapsama alınacak: yalnız `from anthropic` mi, tüm `notes/` mı?

## Son oturumun sonucu

Laboratuvar kuruldu; aşama brief'leri ve çalışma protokolü hazır. Kod yok.
