# harness-log

Sürtünme → kalıcı düzeltme → doğrulama. Sınıflar ve kanallar: `docs/HARNESS.md`.

| Tarih | Sürtünme (ne oldu) | Sınıf | Kanal | Düzeltme (tek satır) | Durum |
|---|---|---|---|---|---|
| örnek | Ajan 3 turda aynı dosyayı tekrar okudu | `context` | eval vakası | "aynı dosyayı 2. kez okuma" tur limiti + test | doğrulandı |
| örnek | `npm test` her seferinde onay istedi | `tool` | allowlist | `[tools.bash] allowlist_extra`e eklendi | doğrulandı |
| örnek | Araç şemasında `path` yerine `file` kullandı | `args` | AGENTS.md | "araç argüman adları şemadan okunur, tahmin edilmez" | tekrar |
| 2026-12-06 | `openrouter/free` router'ı her çağrıda başka model seçiyor; aynı görev iki koşuda farklı tur sayısı verir | `model` | `docs/DECISIONS.md` | Aşama 1 ölçümleri sabit sürümlü id ile (`recursive/flint-v1.1:free`); router yalnız keşif için | doğrulandı |
| 2026-12-06 | Free endpoint'ler `404 Free model training violation (account settings)` ile elendi | `context` | `journal/2026-12-06.md` | 404 gövdesi okunmadan model adı değiştirilmez; gerekiyorsa hesap gizlilik ayarı açılır | açık |
| 2026-12-06 | "Düzelt" denince model 8 turda dosyayı yazmadı, boş cevapla bitirdi | `spec` | `journal/2026-12-06.md` | Görev metni araç adını taşımalı: "write_file ile yaz, read_file ile doğrula" | açık |
| 2026-12-06 | Model `cat`/`pwd` gibi allowlist dışı komutları deneyip tur harcadı | `tool` | `loopkit/src/tools.ts` (spine) | Reddedilen komut mesajı izinli listeyi zaten yazıyor; sistem prompt'una "yalnız izinli komutlar" satırı aday | açık |
|  |  |  |  |  |  |

## Durum sözlüğü

- `doğrulandı` — düzeltmeden sonra aynı görev tekrarlandı, sürtünme görülmedi.
- `tekrar` — düzeltmeye rağmen tekrar etti; kanal yanlış, bir üst kanala geç.
- `açık` — düzeltme henüz uygulanmadı.

## Üç `tekrar` kuralı

Aynı satır 3 kez `tekrar` işaretlenirse sürtünme artık harness'ın değil **tasarımın** sorunudur: görevi küçült ya da aracı değiştir. Bu satırları `docs/STATE.md` "açık sorular"a taşı.
