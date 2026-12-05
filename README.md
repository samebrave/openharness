# agent-lab

Agentic AI'ı **yaparak** öğrenme laboratuvarı. Altı aşama, her biri çalışan bir artefakt + ölçüm + 30 saniyelik demo ile bitiyor. Günde 2 saatle ilk çalışan ajan 2. gün, ilk ölçülebilir eval 10. gün, ilk gözetimsiz çalışan ajan 5. hafta.

Bu repo aynı zamanda **bağlam deposu**: program, kararlar ve sürtünme kayıtları burada yaşar. Yeni bir oturumda ajan `docs/STATE.md`i okur ve kaldığın yerden devam eder.

## Bugün başla

0. Bu klasörü Vibe'da **trusted folder** olarak işaretle (ilk açılışta sorulur). Trust edilmezse `AGENTS.md` yüklenmez ve ajan her oturumda programı yeniden sorar.
1. `docs/MODELS.md` — 20 dakikada provider kurulumu (OpenRouter + lokal Ollama; Mistral anahtarın zaten var).
2. `docs/STATE.md` — nerede olduğunu gör.
3. `stages/01-raw-loop.md` — ilk görev merdivenine başla.

## Dosya haritası

| Dosya | Ne için |
|---|---|
| `AGENTS.md` | Ajan oturumlarının giriş noktası; hangi doküman ne zaman okunur |
| `docs/STATE.md` | Tek doğruluk kaynağı: aşama, sonraki eylemler, bütçe |
| `docs/CURRICULUM.md` | 6 aşamalı merdiven, takvim, ajan/el oranı |
| `docs/WORKFLOW.md` | Günün 2 saati nasıl geçer; el yazımı vs ajan protokolü |
| `docs/HARNESS.md` | Harness'ı veriyle iyileştirme döngüsü, metrikler, skill/hook hijyeni |
| `docs/LEARNING.md` | Öğrenme bilimi + kavram kontrol listesi + vault not eşlemesi |
| `docs/MODELS.md` | Provider/maliyet stratejisi, tek adapter mimarisi |
| `docs/DECISIONS.md` | Tarihli karar kaydı |
| `stages/01..06-*.md` | Aşama briefleri: görev merdiveni, el yazımı listesi, kabul kriterleri, demo |
| `journal/` | Oturum günlüğü ve harness sürtünme tablosu |

## Merdiven

| # | Aşama | Süre | Deliverable | Ajan payı |
|---|---|---|---:|---:|
| 1 | Raw loop | 3 gün | Kendi yazdığın ajan döngüsü + araç dispatch + bütçe guard'ı | %10 |
| 2 | Context engineering | 5 gün | Vault üstünde kaynak gösteren Q&A ajanı, retrieval deneyleriyle | %25 |
| 3 | Eval harness | 5 gün | Görev seti + otomatik skorlama + regresyon kapısı | %40 |
| 4 | Orkestrasyon | 5 gün | Paralel subagent'lı kod inceleme ajanı, gerçek Kotlin reposunda | %55 |
| 5 | Harness mastery | 5 gün | Skill + hook + headless CI ile gözetimsiz çalışan doğrulamalı ajan | %65 |
| 6 | Capstone | 10 gün | Kendi kendine tetiklenen, hafızalı, bütçeli, denetlenebilir ürün | %75 |

Detay: `docs/CURRICULUM.md`.

## Üç kural

- **Spine'ı sen yazarsın.** Öğrenme hedefi olan dosya (döngü, araç dispatch, bağlam seçimi, eval, retrieval, bütçe) elle yazılır; geri kalan her şey ajana devredilebilir. Liste her aşama briefinde.
- **Kanıtsız "bitti" yok.** Her aşama ölçülebilir kabul kriteriyle kapanır.
- **Sürtünme kaydedilir.** Ajanın yanlış yaptığı her şey bir satır; düzeltme kalıcı kanala (AGENTS.md satırı, skill, hook, eval vakası) gider.
