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
