# Aşama 4 — Orkestrasyon

**Süre:** 5 gün (~10 saat) · **Ajan payı:** %45 · **Proje:** `review-crew`

## Amaç

Tek ajanın sınırını gördükten sonra çoklu ajana geçmek: bağlam izolasyonu, devir sözleşmesi, paralellik ve model katmanlaması. Burada öğrendiğin şey doğrudan günlük işine (Android reposunda kod incelemesi) transfer olur.

## Deliverable

Gerçek bir Kotlin repo üstünde çalışan paralel kod inceleme ajanı: 3 uzman inceleyici (güvenlik, performans, API/uyum) + 1 sentezci. Çıktı: dosya:satır referanslı, önem sırasına dizilmiş inceleme raporu.

## Görev merdiveni

1. **Devir sözleşmesi.** `Subtask = {rol, kapsam (dosya listesi), çıktı şeması, bütçe}`; `Result = {bulgular[], kullanılan_token, güven}`. Şemayı **sen** yaz. *Bittiğinde:* sözleşme tek dosyada, yorumlu.
2. **Tek uzman.** Bir inceleyiciyi ayrı bağlamda çalıştır; dosya listesini dışarıdan alır, yapılandırılmış bulgu döner. *Bittiğinde:* aynı repo için tek ajanın raporuyla kıyaslanabilir çıktı.
3. **Paralel havuz.** 3 uzman aynı anda; hata izolasyonu (biri patlarsa diğerleri devam), zaman aşımı, maliyet toplamı. *Bittiğinde:* toplam süre tek ajanın ~1/2'si, maliyet ~%30 fazlası; tablo journal'da.
4. **Sentezci.** Bulguları birleştir, tekrarları ele, çelişkileri işaretle, önem sırala. Sentezci **yeni kod okumaz**, yalnız bulgu metinlerini görür. *Bittiğinde:* çıktıda aynı satır için iki çelişkili yorum yok.
5. **Model katmanı.** Planlayıcı/sentezci = güçlü model, işçiler = ucuz model. *Bittiğinde:* maliyet karşılaştırması (aynı kalite, düşük maliyet).
6. **Değerlendirme.** Aşama 3'ün eval setine 5 inceleme görevi ekle: bilinen 5 kusuru olan bir dosya; ajan kaçını yakalıyor? *Bittiğinde:* yakalama oranı ve yanlış pozitif oranı ölçülü.
7. **Karar notu.** Framework (LangGraph/CrewAI vb.) gerekli mi? Tek sayfa: kendi döngün neyi yapamıyor, framework ne kazandırır, kilitlenme riski. Kod yazma.

## El yazımı (spine)

`src/orchestrator.ts` (havuz, hata izolasyonu, bütçe), `src/contract.ts` (devir şemaları), `src/synthesize.ts`.

Ajana devredilebilen: uzman talimat metinleri, rapor markdown biçimlendirme, repo klonlama/indeksleme yardımcıları.

## Kabul kriterleri

- [ ] 3 uzman paralel çalışıyor; biri hata verdiğinde diğerleri tamamlanıyor ve rapor "eksik kapsam" notu taşıyor.
- [ ] Devir şeması kod olarak doğrulanıyor (geçersiz bulgu reddediliyor).
- [ ] Tek ajan vs 3 uzman: süre, token, yakalama oranı tablosu journal'da.
- [ ] Sentezci çıktısında tekrar eden bulgu yok (ölçüldü: aynı satır+dosya).
- [ ] Eval setine 5 inceleme görevi eklendi; yakalama oranı yazılı.
- [ ] Framework karar notu tek sayfa.

## Demo

Gerçek bir Kotlin dosyasına bilerek 3 kusur koy (yetki kontrolü eksik, main thread'de IO, sabitlenmiş secret) → 3 uzman paralel → sentez raporunda üçü de üst sırada.

## Tuzaklar

- Uzmanlara tüm repoyu vermek → maliyet üçe katlanır, bağlam kirlenir. Kapsamı dışarıdan sen ver.
- Sentezciye kodu tekrar okutmak → tek ajan davranışına geri dönersin, orkestrasyon kaybolur.
- Paralelliği her yere uygulamak: 2 dosyalık iş için 3 ajan zarar. Kural: kapsam bağımsız ve büyükse paralelleştir.
- Bulgu şemasını serbest metne bırakmak → sentez imkânsız, maliyet ölçülemez.

## Notlar

Android skill'lerinden `android-permissions-security`, `jetpack-compose-performance`, `code-review` burada doğrudan kullanılır: uzman talimatlarını bunların kontrol listelerinden türet, kopyalama — bağla.
