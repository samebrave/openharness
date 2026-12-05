# Aşama 3 — Eval harness

**Süre:** 5 gün (~10 saat) · **Ajan payı:** %40 · **Proje:** `evalset`

## Amaç

"İyi görünüyor" ile "iyi" arasındaki farkı makineye ölçtürmek. Bu aşamadan sonra yaptığın her prompt/model/araç değişikliği ölçülebilir olur — programın geri kalanı bunun üstünde duruyor.

## Deliverable

Aşama 1 ve 2 ajanlarını çalıştıran bir eval koşucusu: görev seti, deterministik kontroller, LLM judge, pass-rate raporu, `--smoke`/`--full` modları ve CI kapısı.

## Görev merdiveni

1. **Golden set.** 20 görev yaz: 8 kolay, 8 orta, 4 zor (aşama 1–2'den gerçek işler). Her görev: girdi, beklenen özellik, kontrol tipi. *Bittiğinde:* set bir YAML/JSON dosyasında, elle düzenlenebilir.
2. **Deterministik kontroller.** Dosya var mı, JSON şeması doğru mu, beklenen satır içeriyor mu, komut çıkış kodu 0 mı. *Bittiğinde:* 20 görevin 12'si deterministik olarak yargılanıyor.
3. **LLM judge.** Yalnız "metin kalitesi/uygunluk" gereken görevler için; rubric prompt'u **sen yaz**, judge modelini ajandan farklı seç. *Bittiğinde:* judge çıktısı `{score, gerekçe, eksikler}` şemasında ve şema doğrulanıyor.
4. **Koşucu.** Paralel N görev, retry, timeout, maliyet/tur toplamı, `results.json`, tek sayfalık markdown rapor. *Bittiğinde:* `npm run eval -- --smoke` 3 dakikada biter.
5. **Kır-kırmızı testi.** Bir promptu veya aracı bilerek boz (ör. citation zorunluluğunu kaldır), eval'in **kırmızı** olduğunu gör, düzelt, yeşile dön. *Bittiğinde:* bu döngü README'de adım adım yazılı.
6. **Regresyon kapısı.** `pre-commit` ya da CI: pass-rate eşiğin altına düşerse dur. *Bittiğinde:* bozuk bir commit kapıya takılıyor.
7. **Judge güvenilirliği.** 10 örneği elle puanla, judge ile karşılaştır; uyuşmazlık varsa rubric'i düzelt. *Bittiğinde:* uyuşma oranı yazılı (hedef %80+).

## El yazımı (spine)

`eval/runner.ts`, `eval/graders.ts` (deterministik kontroller), `eval/judge-prompt.ts`, `eval/gate.ts`.

Ajana devredilebilen: rapor biçimlendirme, paralel çalıştırma yardımcıları, CI YAML, görev setinin şablon üretimi (içeriği sen yazarsın).

## Kabul kriterleri

- [ ] 20 görevlik set; her görevde kontrol tipi ve beklenen özellik yazılı.
- [ ] Bilerek bozma → kırmızı → düzeltme → yeşil döngüsü bir kez tam yaşanmış ve kayıtlı.
- [ ] Pass-rate tek komutla raporlanıyor; maliyet ve tur sayısı da raporda.
- [ ] Regresyon kapısı çalışıyor (bilerek bozuk commit'i durduruyor).
- [ ] Judge ile insan puanı uyuşma oranı ölçülmüş (%80 altındaysa rubric revizyonu yapılmış).
- [ ] `--smoke` 3 dakikadan kısa.

## Demo

Terminalde üç komut: eval yeşil → promptu boz → eval kırmızı ve raporda hangi görevin düştüğü görünüyor.

## Tuzaklar

- 200 görevlik set kurup hiç çalıştırmamak. 20 görev, haftada 3 kez çalışan settir.
- Judge'a "iyi mi?" diye sormak. Rubric maddeleri olmadan judge gürültü üretir.
- Judge = ajan modeli. Aynı model kendi çıktısını beğenir; ayrı ve daha ucuz bir model kullan.
- Metrik olarak yalnız pass-rate. Tur sayısı ve maliyet de kalite metriğidir (aynı pass, yarı maliyet = iyileşme).

## Notlar

Malzeme: `docs/SSTACK-MAP.md` → `evals/*/prompt.md` + `graders/` yapısı ve `--ablation with-without` fikri hazır şablon olarak kullanılacak.

`tdd` skill'ini burada aç: eval görevleri, aşama 4'te yazacağın ajanın testleri olur. `docs/LEARNING.md` aşama 3 satırındaki iki notu kod sonrası oku.
