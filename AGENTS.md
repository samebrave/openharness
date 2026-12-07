# openharness

Ölçülebilir ajan sistemleri geliştirme deposu: her bileşen kendi testleri, değerlendirme seti ve koşum loglarıyla gelir. Bu dokümanlar ajan oturumlarının bağlam kaynağıdır — her yeni oturum kodu baştan keşfetmez, buradan okur.

## Yönlendirme

- **Ajan kurulumu, skill/hook, verim, tekrar eden hata** → `docs/HARNESS.md` ve `journal/harness-log.md`.
- **Model/provider/maliyet kararı** → `docs/MODELS.md`.
- **Koşum bulguları ve ölçümler** → `journal/`.
- **Kalıcı bir seçim yapıldığında** → `docs/DECISIONS.md`e tarihli tek satır ekle.

## Kurallar

- Çekirdek dosyalar (loopkit döngüsü, retrieval, grading, kapılar) el yazımıdır: ajan onları okur, inceler, test yazar; içeriğini yeniden yazmaz.
- Bir bilgi tek yerde yaşar. Başka dosyada gerekiyorsa kopyalama, yoluyla bağla.
- "Bitti" demeden önce ilgili projenin README'sindeki kabul kriterlerini tek tek çalıştır.
- Sürtünme (ajan yanlış yaptı, eksik bağlam, yanlış araç) yaşandığında `journal/harness-log.md`e satır ekle; düzeltme aynı oturumda ya da haftalık turda yapılır.
- Bu repoda üretilen kod gerçek API anahtarı içermez; anahtarlar `.env` dosyasında durur ve `.env` commit edilmez.
