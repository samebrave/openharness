# Framework karar notu — LangGraph / CrewAI gerekli mi? (aşama 4, görev 7)

**Karar: Şimdilik hayır. review-crew kendi döngüsüyle kalıyor; framework aşama 6'da tekrar değerlendirilecek.**

## Kendi döngümüz şu an neyi yapıyor

- Bağlam izolasyonu: uzman dosya sistemi görmüyor, kapsamı orkestratör veriyor (`expert.ts`)
- Hata izolasyonu: `Promise.allSettled` + uzman başına zaman aşımı (`orchestrator.ts`)
- Devir sözleşmesi: zod şemalarıyla zorlanan `Subtask`/`Result` (`contract.ts`)
- Sentez: kod okumayan sentezci + programatik tekrar eleme (`synthesize.ts`)

Bunların hepsi ~200 satır, sıfır bağımlılık (zod hariç). Brief'in demo'su (3 kusur → 3 uzman → sıralı rapor) uçtan uca çalışıyor; yakalama 5/5, yanlış pozitif 0.

## Framework ne kazandırırdı

- **LangGraph:** durum grafı, checkpoint/retry altyapısı, koşullu dallanma. Bizim havuzumuz düz fan-out/fan-in — grafı yok, ihtiyacı da yok.
- **CrewAI:** rol tanımlama ve görev devri hazır şablon. Bizim sözleşmemiz zaten tip-güvenli ve ölçülebilir; CrewAI'ın şablonu şema güvencesi vermez.

## Framework ne zaman gerekir (tetikleyiciler)

1. Uzman sayısı ve dallanma büyürse (koşullu yeniden inceleme, uzmanlar arası konuşma)
2. Koşumlar uzun yaşarsa (checkpoint/resume, insan onay adımı)
3. Birden çok proje aynı orkestratörü paylaşmaya başlarsa

Bu üçü aşama 6'nın (capstone) kapsamında olabilir. O zamana kadar ek bağımlılık, soyutlama sızıntısı ve hata ayıklama yüzeyi eklemek zarar.
