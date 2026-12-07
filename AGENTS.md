# openharness

Bu repo bir **öğrenme laboratuvarı**: agentic AI projelerini sıfırdan, artan zorlukta ve ölçerek geliştirme programı. Buradaki dokümanlar hafıza görevi görür: her yeni oturum programı baştan anlatmaz, buradan okur.

## Oturum başında

`docs/STATE.md` oku. İçinde nerede olduğun (aşama, sonraki 3 eylem, açık sorular, harcanan bütçe) yazar. Kullanıcıya programı yeniden anlatmasını sorma; STATE ve ilgili aşama dosyası bağlamı taşır.

## Yönlendirme

- **"Bugün ne yapayım / sırada ne var"** → `docs/STATE.md`, sonra `docs/CURRICULUM.md` ve o aşamanın `stages/NN-*.md` briefi.
- **Aşama deliverable'ı geliştirilirken** → brief'teki “El yazımı” listesi ve kabul kriterleri bağlayıcıdır.
- **"Kodu kendim mi yazayım, ajana mı yazdırayım"** → `docs/WORKFLOW.md`.
- **Ajan kurulumu, skill/hook, verim, tekrar eden hata** → `docs/HARNESS.md` ve `journal/harness-log.md`.
- **Model/provider/maliyet kararı** → `docs/MODELS.md`.
- **Tekrar, teach-back, kavram kontrolü, vault notları eşlemesi** → `docs/LEARNING.md`.
- **Kalıcı bir seçim yapıldığında** → `docs/DECISIONS.md`e tarihli tek satır ekle.

## Kurallar

- Her oturum sonunda `docs/STATE.md`i güncelle: mevcut aşama, sonraki 3 eylem, bloker, o oturumun tek cümlelik sonucu.
- **Spine dosyaları el yazımıdır.** Ajan onları okur, açıklar, inceler, test yazar; içeriğini değiştirmez. Hangi dosyaların spine olduğu aşama briefinde listelidir.
- Bir bilgi tek yerde yaşar. Başka dosyada gerekiyorsa kopyalama, yoluyla bağla.
- "Bitti" demeden önce aşama briefindeki kabul kriterlerini tek tek çalıştır.
- Sürtünme (ajan yanlış yaptı, eksik bağlam, yanlış araç) yaşandığında `journal/harness-log.md`e satır ekle; düzeltme aynı oturumda ya da haftalık turda yapılır.
- Bu repoda üretilen kod gerçek API anahtarı içermez; anahtarlar `.env` dosyasında durur ve `.env` commit edilmez.
