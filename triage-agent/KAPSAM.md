# Kapsam sözleşmesi — triage-agent (vault bilgi ajanı)

## Ajan neyi yapar

1. Vault'u (`/Users/sam/AI-Workspace/from anthropic`) tarar; değişen/yeni notları tespit eder (içerik hash'i).
2. Yeni/değişen notların ana hatlarını (başlıklar + bölüm özetleri) modelle inceler: eksik, çelişkili ya da tekrar eden not bulguları üretir.
3. Her bulguyu **kod** doğrular: iddia edilen dosya var mı, iddia edilen bölüm/başlık gerçekten dosyada mı. Doğrulanmayan bulgu rapora düşmez.
4. Tek sayfalık haftalık rapor yazar — tek hedef: `triage-agent/reports/rapor.md`.

## Ajan neyi ASLA yapmaz (kodla imkânsız kılınır)

- Vault notu **yazmaz, silmez, taşımaz** — yazma kodda yalnız `reports/rapor.md` yoluna izinli; başka yol istenirse reddedilir.
- Git işlemi yapmaz (commit, push, merge, reset).
- Issue/PR açmaz.
- Model çıktısındaki hiçbir dosya yolu doğrulanmadan rapora girmez.

## İnsan kapısı

Rapor öneridir, eylem değildir: not düzeltmeleri kullanıcı kararındadır. Ajan geri dönülemez hiçbir eylem yapmaz — sözleşmedeki tek yazma hedefi rapor dosyasıdır.
