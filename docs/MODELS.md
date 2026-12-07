# MODELS

Hedef: pahalı bir API'ye bağlanmadan, ajan mekaniği için yeterli kalitede ve ucuz bir kurulum. Tek kısıt gerçek: **tool calling** desteği ve yeterli bağlam penceresi.

## Mimari: tek adapter, çoklu provider

Kendi yazacağın ~80 satırlık bir adapter, OpenAI-uyumlu `chat/completions` (mesajlar + `tools` + `tool_choice` + streaming) konuşur. Aynı kod şunlarla çalışır:

| Rol | Nerede | Neden |
|---|---|---|
| Mekanik iterasyon, ücretsiz deneme | **Ollama** (lokal, macOS) | Sıfır maliyet; tool-calling hatalarını canlı görürsün |
| Günlük geliştirme | **OpenRouter** (tek anahtar, çok model) | Ucuz modeller + model değiştirmek tek satır |
| Elindeki abonelik | **Mistral** (API anahtarın hazır) | Ek kurulum yok; Avrupa/limitsiz denemeler |
| Hız gerektiğinde | Groq / Cerebras / DeepInfra | Uzun eval turlarında gecikmeyi kısaltır |

**Kural:** provider adı koda sızmaz. `PROVIDER=openrouter|ollama|mistral` env değişkeni + `BASE_URL` + `MODEL` üçlüsü yeter.

Lokal model için öneri: Ollama üstünde 7–14B sınıfı, tool-calling destekli bir model (Qwen / Llama sınıfı). Zayıf tool-calling burada bir hata değil, **bilgi**: döngünün neden bozulduğunu bu sayede görürsün.

## Model katmanı (bileşen bazlı)

- **Tek ajan (loopkit, vault-qa):** tek model yeter. Ucuz ama tool-calling'i sağlam bir model; iskeleti lokal modelle geliştir, sonucu ucuz bulut modeliyle doğrula.
- **Evalset:** judge için ayrı model kullan (ajanla aynı model kendi çıktısını yargılarsa yanlılık artar). Judge'ı en ucuz yeterli modelle çalıştır; eval turları çok token yer.
- **Çoklu ajan (review-crew):** planlayıcı = güçlü model, işçiler = ucuz model. Maliyetin %70'i buradan düşer.
- **Gözetimsiz koşum (harness, triage):** tek "iyi" model + katı doğrulama. Gözetimsiz çalışmada ucuz model + sıkı kapı, pahalı model + gevşek kapıdan iyidir.

## Bütçe disiplini

- Bileşen başına hedef: 1–4 USD.
- Her çağrıda `input_tokens / output_tokens / model / görev` logla; haftalık özete topla (`journal/`).
- Geliştirme sırasında **lokal**, ölçüm sırasında **bulut**.
- Uzun sistem prompt'u + tekrarlayan görev = prompt caching fırsatı; sağlayıcı destekliyorsa aç.
- Eval setini iki modda çalıştır: `--smoke` (3 görev, hızlı) ve `--full` (20 görev, haftalık).

## Dikkat

- Model adları, fiyatlar ve ücretsiz tier limitleri sık değişir; **kod yazarken** OpenRouter/Ollama kataloğundan güncel adı doğrula, bu dosyadaki adlara güvenme.
- Ücretsiz tier'lar genelde hız sınırı ve daha küçük bağlam verir; eval turunu orada çalıştırma.
- Her model `tools` alanını aynı sadakatle desteklemez. Adapter'a "tool-calling yok" durumunu açıkça hata olarak döndürt; sessizce metne düşmesin.
- Structured output (JSON schema) desteği modelden modele değişir; kritik yerde doğrulamayı kendin yap (parse + şema kontrolü).

## Claude API kullanılmayacak — bu bir kayıp değil

Kurslar Claude'a referans veriyor ama kavramlar (agent loop, tool schema, context engineering, subagent, skill, hook, MCP) provider-bağımsız. Ekonomik kısıt yüzünden Claude'a bağlanmıyoruz; aynı kavramları açık modellerle, hatta daha öğretici biçimde (hataları görerek) uygulayacaksın. Claude'a özgü bir şey gerekirse (ör. MCP implementasyon ayrıntısı) doküman okumak yeterli, API çağrısı şart değil.

## Kurulum (~20 dk)

1. `.env.example`'ı `.env` olarak kopyala, `OPENROUTER_API_KEY` doldur.
2. `ollama pull <tool-calling destekli model>` ve `ollama serve`.
3. Adapter'da iki provider'ı dene: aynı prompt, iki `BASE_URL`. İkisi de yanıt veriyorsa kurulum bitti.
4. Tek çağrının token ve gecikmesini ölç, `journal/`e yaz — bütçe taban çizgin bu.
