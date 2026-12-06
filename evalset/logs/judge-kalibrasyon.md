# Judge kalibrasyonu — insan vs judge

Judge: `openai/gpt-oss-120b` (ernie-5.5-flash:free koşum boyunca 429; yedek bu modele alındı).
Cevaplar: vault-qa `logs/answer.jsonl` formal setinden 10 kayıt. İnsan puanları: `insan-puan.md`. Judge puanları: `judge-skor.jsonl`.

| Soru | Konu | İnsan | Judge | Fark | Geç/Kaldı aynı mı |
|---|---|---|---|---|---|
| 1 | Claude Code'da bir skill nedir ve hook'tan farkı nedir? | 5 | 9 | 4 | HAYIR |
| 2 | MCP sunucusu istemciye hangi yetenek türlerini sunar? | 9 | 8 | 1 | evet |
| 5 | AI native SDLC'de kod yazılmadan önce planlama nasıl yapılır | 7 | 8 | 1 | evet |
| 8 | Bu notlara göre bir projenin teslim aşamaları nasıl yönetili | 7 | 10 | 3 | evet |
| 10 | Claude Code günlük kullanımda hangi pratik ipuçları öneriliy | 0 | 1 | 1 | evet |
| 11 | Claude Code'da hook nedir, hangi olaylara bağlanır? | 9 | 8 | 1 | evet |
| 13 | Bir AI projesinin pilotu nasıl tasarlanır? | 10 | 8 | 2 | evet |
| 16 | MCP'de resource tanımlama nasıl yapılır? | 10 | 9 | 1 | evet |
| 18 | CLAUDE.md dosyası ne işe yarar, ne yazılır? | 6 | 5 | 1 | evet |
| 19 | Üretken AI'nın çıktısı neden her seferinde farklı olabilir? | 10 | 8 | 2 | evet |

## Sonuç (10 örnek)

- Tam eşleşme: 0/10 · |fark| ≤ 1: 6/10 · |fark| ≤ 2: 8/10 · ortalama sapma: 1.7
- **Geç/kaldı kararı (eşik 7) uyuşması: 9/10 = %90** — hedefin (%80) üstünde.
- Tek karar farkı: Soru 1 (insan 5, judge 9) — insan 'skill vs hook farkı eksik' diye kırptı, judge tam saydı.

## Yorum

- Judge iki yönlü de sapıyor (bazen gevşek S1/S8, bazen katı S13/S19) ama geç/kaldı kararlarında güvenilir: %90.
- Rubric revizyonu gerekmiyor; skorlarda ±2 sapmaya tolerans göster, kararı eşikten al.
- Soru 10: insan 0, judge 1 — ikisi de 'yetersiz bağlam'ı haklı kırdı (vault'ta cevap varken kaçırılmış; S7'de doğrulanan retrieval kaçırması aynı tip).

## Sürtünme notu

- free judge (ernie) 3 denemede de 429 verdi; flint-v1.1:free 120 s akış zaman aşımı. gpt-oss-120b ile 10 cevap ≈ $0.005.
- chat() normalize döndürüyor: `{ text, toolCalls, usage, stopReason }` — OpenAI ham şeması değil (choices yok).
