# harness-log

Sürtünme → kalıcı düzeltme → doğrulama. Sınıflar ve kanallar: `docs/HARNESS.md`.

| Tarih | Sürtünme (ne oldu) | Sınıf | Kanal | Düzeltme (tek satır) | Durum |
|---|---|---|---|---|---|
| örnek | Ajan 3 turda aynı dosyayı tekrar okudu | `context` | eval vakası | "aynı dosyayı 2. kez okuma" tur limiti + test | doğrulandı |
| örnek | `npm test` her seferinde onay istedi | `tool` | allowlist | `[tools.bash] allowlist_extra`e eklendi | doğrulandı |
| örnek | Araç şemasında `path` yerine `file` kullandı | `args` | AGENTS.md | "araç argüman adları şemadan okunur, tahmin edilmez" | tekrar |
|  |  |  |  |  |  |

## Durum sözlüğü

- `doğrulandı` — düzeltmeden sonra aynı görev tekrarlandı, sürtünme görülmedi.
- `tekrar` — düzeltmeye rağmen tekrar etti; kanal yanlış, bir üst kanala geç.
- `açık` — düzeltme henüz uygulanmadı.

## Üç `tekrar` kuralı

Aynı satır 3 kez `tekrar` işaretlenirse sürtünme artık harness'ın değil **tasarımın** sorunudur: görevi küçült ya da aracı değiştir. Bu satırları `docs/STATE.md` "açık sorular"a taşı.
