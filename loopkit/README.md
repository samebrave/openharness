# loopkit

Aşama 1 projesi: kendi ajan döngün. Framework yok, SDK yok — `fetch` + `while`.

## Hızlı başlangıç

```bash
cd loopkit
cp .env.example .env      # sonra .env'i doldur (anahtar + model adı)
npm run dev -- "repo kökünde TODO'ları bul ve rapora yaz"
```

Şu an `npm run typecheck` bilerek **kırmızı**: `src/loop.ts` içinde `runTask` henüz yok. Kırmızıdan yeşile geçmek = aşama 1'in ilk yarısı.

## Dosya sahipliği

| Dosya | Kim yazar | Not |
|---|---|---|
| `src/types.ts` | **sen** | mesaj/araç tipleri, provider dokümanından birebir |
| `src/provider.ts` | **sen** | tek `chat()` fonksiyonu |
| `src/tools.ts` | **sen** | 4 araç + dispatch, hata = metin |
| `src/loop.ts` | **sen** | döngü, tur ve bütçe sınırı |
| `src/env.ts` | iskelet | provider seçimi, sınırlar |
| `src/log.ts` | iskelet | tur başına JSONL kayıt |
| `src/cli.ts` | iskelet | argüman → `runTask()` → çıktı |
| `package.json`, `tsconfig.json` | iskelet | — |

Ajan bu dört `sen` dosyasını düzenlemez; açıklar, test yazar, inceler. (`docs/WORKFLOW.md`)

## Komutlar

```bash
npm run typecheck        # kırmızıdan yeşile: hedef
npm run dev -- "<görev>" # ajanı çalıştır
cat logs/<runId>.jsonl   # tur tur token/maliyet
```

## Bitti sayılır

`stages/01-raw-loop.md` → "Kabul kriterleri". Özetle: aynı görev iki farklı provider'da çalışıyor, bozuk araç argümanında döngü çökmüyor, tur ve bütçe sınırı test edilmiş, üç görev tek komutla tamam.
