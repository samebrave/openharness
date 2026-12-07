---
name: eval-vaka-ekle
description: Yeni bir model davranış bulgusu (halüsinasyon, kısayol atlatma, retrieval kaçırma, şema sapması) tespit edildiğinde bu skill'i yükle: bulguyu eval setine kalıcı kategori olarak ekleme prosedürü. Tetikleyiciler — "bu hatayı eval'e ekle", "vaka kaydı", "bunu test etmeliyiz", golden.json'a görev ekleme.
---

# eval-vaka-ekle

Tek seferlik hata raporu yazmak kaybolur; eval seti kategorisi kalıcıdır. Adımlar:

1. **Vakayı sınıflandır** (tek satır): hangi davranış? (halüsinasyon / kısayol / retrieval kaçırma / şema sapması / tavan tıkanması) Model-bağımsız mı yoksa modele-özel mi? — Emin değilsen en az bir ikinci modelle çapraz kontrol.
2. **Görevi yaz**: golden.json'a ekle. Alanlar: `id` (öneklere uygun), gerçek girdi, beklenen özellik, kontrol tipi (deterministik grader seç; yetmiyorsa judge).
3. **Kontrolü seç**: sayılabilir/iddiasız davranış deterministik grader ile; metin kalitesi judge ile. Mevcut 6 grader tipinden birini kullan; yeni tip gerekiyorsa `graders.ts`'e ekle + test yaz.
4. **Kır-kırmızı**: yeni vaka ile `npm run eval -- --smoke` koş; vaka KIRMIZI düşmüyorsa görev yanlış yazılmış (davranışı ölçmüyor) — revize et.
5. **Journal'a bağla**: harness-log kaydına eval görev id'sini yaz; "tekrar" işaretli vakaları bir sonraki oturumun gündemine taşı.
6. Toplam koşum süresi 3 dk kriterini bozuyorsa vakayı `--full` havuzuna taşı, smoke'tan çıkarma.
