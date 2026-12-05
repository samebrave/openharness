# CURRICULUM

Altı aşama. Her aşama: **çalışan artefakt + ölçüm + demo**. Sıra keyfi değil; her aşama bir öncekinin zayıflığını zorunlu kılar.

## Neden bu sıra

1. **Raw loop** olmadan araç çağrısının neden bozulduğunu bilemezsin; framework seni hatadan korur ve hatayı öğretmez.
2. **Context engineering**, döngü ayakta olduğunda ölçülebilir hâle gelir: neyi koyduğun, neyi çıkardığın fark yaratır.
3. **Evals** olmadan 2. aşamadaki "daha iyi oldu" hissi yanılsamadır. Üçüncü aşama, geri kalan her şeyin ölçüm cihazıdır.
4. **Orkestrasyon** ancak tek ajanın sınırını gördükten sonra anlamlı: bağlam taşması, uzun görev, paralellik.
5. **Harness mastery**, dördüncü aşamada biriken sürtünme kayıtları üstüne kurulur; soyut değil, kendi verinle çalışır.
6. **Capstone**, hepsini birleştirir ve gerçek bir kullanıcıya dokunur.

## Merdiven

| # | Aşama | Süre (2 sa/gün) | Proje | Öğrendiğin kas | Kabul kanıtı |
|---|---|---|---:|---|---|
| 1 | Raw loop | 3 gün (~6 sa) | `loopkit`: kendi ajan döngün + 4 araç + bütçe guard | API, mesaj formatı, tool dispatch, hata toparlama | Aynı görevi 3 provider'da çalıştırıp token/maliyet tablosu çıkarmak |
| 2 | Context engineering | 5 gün (~10 sa) | `vault-qa`: Obsidian notların üstünde kaynak gösteren ajan | Bağlam bütçesi, retrieval, citation, uzun bağlam davranışı | Aynı 20 soruda "kaynaksız cevap" oranının ölçülmesi ve düşürülmesi |
| 3 | Eval harness | 5 gün (~10 sa) | `evalset`: görev seti + deterministik kontrol + LLM judge + regresyon kapısı | Ölçüm, golden set, judge tasarımı, CI kapısı | Bir promptu bilerek bozup eval'in kırmızıya döndüğünü, düzeltince yeşile döndüğünü göstermek |
| 4 | Orkestrasyon | 5 gün (~10 sa) | `review-crew`: paralel subagent'lı kod inceleme ajanı | Bağlam izolasyonu, devir sözleşmesi, maliyet/gecikme dengesi | Gerçek bir Kotlin reposunda 3 paralel inceleyici + sentez; tek ajanla süre/maliyet karşılaştırması |
| 5 | Harness mastery | 5 gün (~10 sa) | `lab-harness`: skill + hook + headless CI | Skill tasarımı, kanca ile zorlama, izin modelleri, gözetimsiz çalışma | Doğrulama geçmeden PR açmayan, hook'larla korunan headless ajan |
| 6 | Capstone | 10 gün (~20 sa) | `triage-agent`: Play Console crash → issue → taslak düzeltme PR'ı | Hafıza, zamanlanmış tetikleme, injection savunması, audit, bütçe | 2 hafta kesintisiz çalışan, maliyeti ölçülen, kararları loglanan ajan |

**Toplam:** ~5,5 hafta, 66 saat, hedef maliyet < 30 USD.

## Ajan payı aşama aşama

| Aşama | Elle yazılan | Ajana devredilen |
|---|---:|---:|
| 1 | %90 | CLI plumbing, HTTP hataları, dokümantasyon |
| 2 | %75 | chunking yardımcıları, TUI, veri temizleme scriptleri |
| 3 | %60 | rapor üretimi, dashboard, test iskeleti |
| 4 | %45 | subagent talimat metinleri, rapor şablonları |
| 5 | %35 | hook scriptleri, CI YAML, kurulum |
| 6 | %25 | entegrasyonlar, bildirim, panel |

Eğri ters çevrilmez: **kas geliştikçe ajan payı artar**, çünkü neyi denetleyeceğini bilirsin.

## Hızlı yol (efficiency isteyene)

- Aşama 1'i kısaltma. Döngüyü elle yazmadan sonrası taklit olur.
- Aşama 3'te golden set'i 20 görevde tut; 200 görev mükemmeliyetçiliği.
- Her aşamada **tek** dikey dilim: mutlu yol + 3 hata senaryosu. Kenar durumları capstone'a bırak.
- Demo'yu aşama bitmeden çekme; demo bitiş kriteridir.

## Bilerek kapsam dışı

- Framework karşılaştırmaları (LangGraph/CrewAI vb.) — aşama 4'te tek bir sayfalık karar notu yeter; kod yazma.
- Fine-tuning, kendi model eğitimi, GPU işleri.
- Çok kiracılı SaaS, ölçeklenebilirlik, kuyruk mimarisi — capstone'da bile gereksiz.
- UI/DX cilası; laboratuvarın kullanıcısı sensin.

## Aşama geçiş kuralı

Bir sonraki aşamaya, ancak o aşamanın **kabul kanıtı** (tabloda son sütun) çalışır durumdaysa geç. Kanıt yoksa aşama kapanmaz; kapsamı küçült, kanıtı al.
