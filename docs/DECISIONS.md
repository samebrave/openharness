# DECISIONS

Tarihli, tek satırlık kararlar. Değişen karar silinmez; yeni satır eklenir ve eskisi `(iptal)` işaretlenir.

| Tarih | Karar | Gerekçe |
|---|---|---|
| kurulum | Stack: TypeScript (Node 20, `tsx`) | MCP/SDK ekosistemi ve skill/hook araçları TS örnekli; tipli dil Kotlin alışkanlığına yakın. Python'a geçiş tek dosyalık adapter değişimi. |
| kurulum | Framework yok; kendi döngümüz | Öğrenme hedefi döngünün kendisi. Framework aşama 4'te yalnız karar notu olarak değerlendirilir. |
| kurulum | Claude API/SDK kullanılmayacak | Maliyet. Kavramlar provider-bağımsız; açık modellerle öğrenilir. |
| kurulum | Tek OpenAI-uyumlu adapter; OpenRouter + Ollama + Mistral | Provider kilidi olmadan model değiştirme; lokal model maliyetsiz iterasyon sağlar. |
| kurulum | 6 aşama, aşama başına çalışan artefakt + kabul kanıtı | Hızlı sonuç ve ölçülebilir ilerleme; kanıtsız aşama kapanmaz. |
| kurulum | Repo = bağlam deposu (`docs/STATE.md`) | Yeni oturumda programı tekrar anlatmamak için; repo hafızası sohbet hafızasından dayanıklı. |
| kurulum | Spine dosyaları el yazımı | Kas gelişimi doğrudan buna bağlı; ajan payı aşama ilerledikçe artar. |
| kurulum | sstack (Sam'in kendi Claude Code harness'ı) şimdilik **kurulmuyor**, malzeme olarak kayıtlı | Vibe yabancı plugin'den yalnız skill+MCP alır; hooks/scripts/agents çalışmaz. Karar haritası `docs/SSTACK-MAP.md`. Aşama 3'te eval spec'i, aşama 5'te port hedefi. |
| kurulum | `architect` + `principles` skill'leri kuruldu; kişisel kurallar `~/.vibe/AGENTS.md`'ye port edildi | İkisi gerçek boşluk kapatıyor (tasarım ritüeli, ilke referansı). `me` skill olarak değil always-on katmanda: Vibe'da kişisel kural her turda yüklü olmalı. Kaynak sstack `skills/me`; değişiklik önce orada. |
| 2026-12-06 | Aşama 1 ölçüm modeli: `recursive/flint-v1.1:free` (ücretsiz, tool-calling çalışıyor, sürümlü id) | Ölçüm tekrarlanabilir olmalı; `openrouter/free` router'ı her çağrıda başka model seçiyor, aynı görev farklı tur sayısı veriyor |
| 2026-12-06 | `openrouter/free` yalnız keşif için, ölçüm için değil | Router ücretsiz modeller arasından rastgele seçiyor; karşılaştırma ve journal sayıları sabit modele dayanmalı |
| 2026-12-06 | Ücretsiz havuz dar: bu hesapta 13 ücretsiz tool-calling modelinden 4'ü `404` (gizlilik ayarı), 1'i `429`, 1'i görevi bitiremiyor | Hesap ayarını açmak nemotron ailesini (30B–550B) açar; alternatif, kalan 1.49 USD ile ucuz ücretli model |
| 2026-12-06 | İkinci tur modeli: `openai/gpt-oss-20b` (0.03/0.13 USD per M) — `google/gemini-2.5-flash-lite` elendi | gpt-oss aynı üç görevde 2/3 çözdü (package.json, README tablosu, bozuk JSON ipucuyla); gemini araca çağrı yerine izin soruyor ve bozuk JSON'u "geçerli" sanıyor; maliyet farkı bu ölçekte önemsiz |
| 2026-12-06 | Aşama 2 girdi kapsamı: yalnız `from anthropic` klasörü (~167 not) | Brief'in tanımı bu; naif taban görevinde token patlamasını önler; tüm `notes/` genişlemesi bağlam bütçesi görevi için ayrı deney olarak saklandı |
| 2026-12-06 | Ölçüm modeli gpt-oss-20b olarak kesinleşti (kullanıcı kararı) | Bu günlükteki koşum verisi onunla; "yerleşememe" davranışı eval aşamasında ölçülecek vaka; maliyet koşu başına ~0.0005 USD |
| 2026-12-07 | Aşama 6 capstone alternatifi: **vault bilgi ajanı** (proje `triage-agent`), Play Console/issue kolu değil | Gerçek veri şartı: Play Console erişimi yok; 167 notluk gerçek vault var ve kullanıcıya dokunuyor. Kapsam sözleşmesi `triage-agent/KAPSAM.md`: ajan yalnız `reports/rapor.md`'ye yazar, vault'a dokunmaz, git/issue/PR yapamaz |
