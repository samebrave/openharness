# STATE

Tek doğruluk kaynağı. Her oturum sonunda güncellenir; yeni oturum buradan başlar.

## Şu an

- **Tarih:** (kurulum günü)
- **Aşama:** 1 — Raw loop (`stages/01-raw-loop.md`)
- **Durum:** Aşama 1, gün 1. Provider kurulumu yapıldı mı? Hayır.
- **Bütçe:** 0 USD harcandı (program hedefi: toplam < 30 USD)
- **Stack:** TypeScript (Node 20+, `tsx`), tek OpenAI-uyumlu adapter — gerekçe `docs/DECISIONS.md`

## Sonraki eylemler (sırayla)

1. `docs/MODELS.md`e göre OpenRouter anahtarını `.env`e koy, `npm init` + adapter iskeletini kur, tek istek atıp yanıt al.
2. `stages/01-raw-loop.md` görev 1–2: chat completion + streaming, token/kod sayacı.
3. Journal'ı aç: `journal/0000-template.md` kopyası bugünün tarihiyle.
4. Local modeli (Ollama) ayağa kaldır, aynı adapter'la ikinci provider'a geçişini doğrula.

## Açık sorular

- Lokal model tool-calling'de yeterince güvenilir mi, yoksa mekanik iterasyon için bile OpenRouter'ın ucuz modeli mi gerekli? (Aşama 1 görev 5'te ölçülecek.)
- Vault Q&A projesinde (aşama 2) hangi klasör kapsama alınacak: yalnız `from anthropic` mi, tüm `notes/` mı?

## Son oturumun sonucu

Laboratuvar kuruldu; aşama brief'leri ve çalışma protokolü hazır. Kod yok.
