# LEARNING

Proje yapmak öğrenmenin yarısı; diğer yarısı geri çağırma. Bu doküman, kod yazarken neyi nasıl pekiştireceğini ve elindeki vault notlarının hangi aşamada işe yaradığını bağlar.

Kaynak vault: `~/Library/Mobile Documents/iCloud~md~obsidian/Documents/notes/from anthropic/`

## Beş teknik

1. **Geri çağırma (recall).** Günün ilk 20 dakikası: dünkü spine kodunu kapalı kitap yeniden yaz. Okumak tanıdıklık üretir, yazmak hatırlama üretir.
2. **Teach-back.** Aşama sonunda 5 dakikalık ses kaydı: konuyu sıfırdan bilen birine anlat. Takıldığın yer bilgi boşluğundur; doğrudan notu oraya yaz. (`teach` skill'i bunu yapılandırır.)
3. **Hata günlüğü.** `journal/` içinde tek tablo: belirti → yanlış hipotezim → gerçek neden → bir sonraki sefer ne yapacağım. Agentic sistemlerde hataların %80'i üç sınıfa girer (bağlam, araç şeması, doğrulama eksikliği); kendi dağılımını gör.
4. **Ajansız yeniden yazma.** Haftada bir, çalışan bir modülü sil ve sıfırdan yaz. Hedef hız değil, aynı hataya düşmemek.
5. **Aralıklı tekrar.** `docs/LEARNING.md` sonundaki kavram listesini haftada bir bakmadan anlat; anlatamadığın 3 kavramı ertesi güne taşı.

## Aşama → vault notları

| Aşama | Önce oku | Kod sonrası pekiştir |
|---|---|---|
| 1 Raw loop | `claude platform & model foundations/02 - Your First API Call`, `05 - The Agent Loop Explained`, `06 - What Is Tool Use` | `Production-Grade Prompting, Agents & Tool Use/05 - Tool Schemas` · `06 - Watch Out`, `ai capabilities and limitations/04 - Next Token Prediction`, `06 - Working Memory` |
| 2 Context | `Production-Grade Prompting.../09 - Context Engineering` · `10 - Watch Out`, `claude code 101/06 - Context Management` | `Production-Grade Prompting.../13 - Agent Memory` · `14 - Watch Out`, `claude platform & model foundations/12 - Context Management` |
| 3 Eval | `Production Engineering, Evals & Security/02 - Evals & Judges` · `03 - Watch Out`, `04 - Testing & Tracing` | `06 - Failure Handling` · `07 - Watch Out`, `claude code 101/07 - Code Review` |
| 4 Orkestrasyon | `introduction to subagents/01..04`, `ai native sdlc playbook/12 - Paralel oturumlar ve alt ajanlar` | `Production-Grade Prompting.../11 - Agent Construction` · `12 - Watch Out`, `Production Engineering.../09 - Cost & Orchestration` |
| 5 Harness | `introduction to agent skills/01..06`, `claude code 101/08 - The CLAUDE.md File` · `10 - Skills` · `12 - Hooks` | `Claude Code, MCP & Integration/02 - Permission Modes & Human Gates`, `04 - Durable Project Context`, `claude code in action/04 - Permission Modes` · `05 - Hooks` · `06 - Scheduled Tasks and Headless Mode` |
| 6 Capstone | `Accelerators & IP Contribution/12 - Trust Boundaries`, `Production Engineering.../11 - Security`, `introduction to model context protocol/01..11` | `claude code in action/09 - Plugins`, `ai native sdlc playbook/13..19`, `delivery methodology/` |

Okuma sırası: **kodu yazmadan önce 1 not**, **çalıştırdıktan sonra 1 "Watch Out" notu**. Sebep: Watch Out notları ancak kendi hatanı gördükten sonra yapışır.

## Kavram kontrol listesi

Bakmadan anlatabiliyor musun? Anlatamadığın varsa ilgili aşamaya dön.

**Döngü ve protokol (aşama 1)**
- Mesaj rolleri ve tool_result akışı: bir araç sonucu hangi role, hangi alanla döner?
- `stop_reason` / finish reason: `tool_use`, `length`, `end` ayrımı neyi değiştirir?
- Neden her turda tüm geçmiş yeniden gönderilir; maliyet nereye bağlı?
- Paralel araç çağrısı nasıl temsil edilir, sıralından farkı ne?
- Döngü neden bir tur limiti ve bütçe sayacı ister?
- Streaming'de araç çağrısı argümanları neden parça parça gelir?

**Bağlam (aşama 2)**
- "Bağlam penceresi" ile "çalışma belleği" arasındaki fark.
- Ne zaman özetleme, ne zaman kırpma, ne zaman retrieval?
- Retrieval kalitesini ölçmenin üç yolu (recall@k, citation doğruluğu, cevapsız soru oranı).
- Neden "daha uzun bağlam" her zaman daha iyi değil (lost-in-the-middle).
- Citation zorunluluğu halüsinasyonu neden düşürür?

**Ölçüm (aşama 3)**
- Deterministik kontrol ile LLM judge'ı ne zaman hangisi?
- Judge prompt'unda yanlılık kaynakları (sıra, uzunluk, kendi çıktısını beğenme).
- Golden set nasıl küçük tutulur ve yine de regresyonu yakalar?
- Pass rate düşüşünü "model değişti" ile açıklamak neden tuzak?

**Orkestrasyon (aşama 4)**
- Subagent neden bağlamı rahatlatır; maliyeti nereden artar?
- Devir sözleşmesi: alt ajana ne verilir, ondan ne döner?
- Paralelleştirme ne zaman kazandırır, ne zaman sadece maliyeti çarpar?
- Planlayıcı/işçi ayrımı ve model katmanlaması.

**Harness (aşama 5)**
- AGENTS.md satırı, skill, hook, slash command: hangisi hangi ihtiyaç?
- Skill'in tetiklenmesini ne belirler (description), nasıl test edilir?
- Hook ile kural arasındaki fark: neden zorlama tercih edilir?
- İzin modları: keşif ile yayın arasında neden farklı?
- Headless çalışmada "doğrulama yoksa güven yok" ne demek?

**Üretim (aşama 6)**
- Prompt injection'ın ajan sistemindeki yeri ve iki savunma katmanı.
- Hafıza: ne saklanır, ne saklanmaz, kim siler?
- Gözetimsiz çalışmada audit trail neden zorunlu?
- Maliyet patlamasını önleyen üç sınır.
- İnsan kapısı nereye konur (geri dönülemez eylem sınırı).

## Haftalık 15 dakika

Cumartesi: listeden rastgele 5 kavram seç, sesli anlat, kaydet, dinle. Anlatamadığın kavramı `docs/STATE.md` "açık sorular"a taşı — böylece bir sonraki aşamada karşına çıkar.

## Vault notları eşlemesi

| Aşama | Vault notu | Yer |
|---|---|---|
| 1 — Raw loop | "Aşama 1 — Raw Loop: Öğrenmem Gereken Her Şey" (10 bölüm + teach-back listesi) | Obsidian `notes/1/` (iCloud) |
