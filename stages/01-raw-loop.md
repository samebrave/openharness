# Aşama 1 — Raw loop

**Süre:** 3 gün (~6 saat) · **Ajan payı:** %10 · **Proje:** `loopkit`

## Amaç

Bir ajanın tek gerçek mekaniğini kendi elinle kurmak: mesaj listesi → model çağrısı → araç çağrısı → sonuç → tekrar. Framework yok, SDK yok, sihir yok.

## Deliverable

`loopkit/` — CLI ile çalışan, 4 aracı olan, tur ve bütçe sınırı koyan, her turu loglayan bir ajan döngüsü.

Araçlar: `read_file`, `write_file`, `list_dir`, `run_command` (yalnız allowlist'li komutlar).

## Görev merdiveni

1. **Provider adapter.** `chat(messages, tools) → {text, toolCalls, usage, stopReason}`. Tek fonksiyon, env'den `BASE_URL/MODEL/API_KEY`. *Bittiğinde:* aynı kod OpenRouter ve Ollama'da yanıt verir.
2. **Mesaj modeli.** Kendi `Message`/`ToolCall` tiplerin; araç sonucu hangi role ve hangi alanla dönüyor, dokümanından doğrula ve yorum satırıyla yaz. *Bittiğinde:* tek araçlık çağrı uçtan uca çalışır.
3. **Dispatch.** Araç şeması → fonksiyon eşlemesi; bilinmeyen araç ve geçersiz argüman için modele **hata metni** döner (exception fırlatmaz). *Bittiğinde:* kasten bozuk şema ile ajan toparlanır.
4. **Döngü.** `while` + maksimum tur + `stopReason` yorumu; her turda mesaj geçmişi büyür, maliyet sayacı artar. *Bittiğinde:* 5 turdan uzun görev bütçe sınırında durur.
5. **Streaming.** Metin parça parça, araç argümanları birikimli. *Bittiğinde:* kesintide yarım JSON parse edilmeden hata verir.
6. **Loglama.** Her tur: model, tur no, token, süre, araç adı, argüman özeti → JSONL. *Bittiğinde:* 3 provider için token/maliyet tablosu çıkar.
7. **Üç görev.** (a) repoda TODO'ları bul ve rapor yaz, (b) verilen klasördeki `.md` dosyalarının başlıklarını tabloya çevir, (c) bozuk bir JSON dosyasını bul ve düzelt. *Bittiğinde:* üçü de tek komutla çalışır.

## El yazımı (spine)

`src/provider.ts`, `src/loop.ts`, `src/tools.ts`, `src/types.ts`. Bu dördü ajan tarafından **düzenlenmez**.

Ajana devredilebilen: `src/cli.ts`, `src/log.ts`, `.gitignore`, README, test iskeleti.

## Kabul kriterleri

- [ ] Aynı görev OpenRouter'da ve Ollama'da çalışıyor; ikisinin token/maliyet satırı journal'da.
- [ ] Bilinmeyen araç adı verildiğinde döngü çökmüyor, model hatayı görüp devam ediyor.
- [ ] Maksimum tur ve bütçe sınırı ayrı ayrı test edilmiş (testi sen yazdın).
- [ ] Bozuk araç argümanı (eksik alan, yanlış tip) için ayrı bir test var.
- [ ] `journal/` günlüğünde üç görevin tur sayısı ve maliyeti yazılı.

## Demo

30 saniye ekran kaydı: bozuk bir dosyayı bulup düzelten ajanın 4 turu, sağda token sayacı artarken.

## Tuzaklar

- Araç sonucunu yanlış role koymak → model aracın sonucunu görmez, aynı aracı tekrar çağırır. Belirti: sonsuz döngü.
- `tool_call_id` eşleştirmesini atlamak → paralel çağrılarda sonuçlar karışır.
- Tüm geçmişi kırpmadan göndermek → 20. turda maliyet patlar; sayaç bunu ilk günden göstermeli.
- Lokal modelin zayıf tool-calling'ini "benim hatam" sanmak → aşama 1'in dersi bu; not al, geç.

## Notlar

`docs/LEARNING.md` → aşama 1 satırındaki 3 notu kod yazmadan önce oku.
