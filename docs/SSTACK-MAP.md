# sstack — karar haritası

`~/Downloads/sstack.zip` (Sam'in kendi harness'ı, MIT). Bu dosya **okunarak** çıkarıldı, çalıştırılmadan. Amaç: hangi dosyanın ne zaman ateşlendiğini ve hangi kararı verdiğini tek sayfada görmek.

## Tek akış

```
kullanıcı mesajı
   └─ route-prompt.py ..... mesajı 12 rotaya vurur, en çok 2 rotanın çekirdek adımlarını bağlama ekler
        └─ ajan çalışır
             ├─ edit-context.py ... düzenlenen dosya bir pack kuralına uyuyorsa o tuzağı bağlama ekler
             ├─ guard.py ......... Bash'te: commit mesajı kuralı (deny) + geri dönülemez komutlar (ask)
             └─ stop-check.py .... tur bitmeden ucuz kapılar + gate-zayıflatma kontrolü; hata varsa durdurur
   └─ session-restore.py ... oturum/compaction başında me kurallarını ve handoff notunu basar
```

## Hook sözleşmesi

| Claude Code event | Dosya | Süre | Ne yapar | Bloklar mı |
|---|---|---|---|---|
| UserPromptSubmit | `route-prompt.py` | 5s | `skills/mode/routes.md` içindeki `triggers` regex'i ile eşleşen en çok **2** rotanın gövdesini bağlama ekler. `/` ile başlayan mesajı atlar. Aynı rotayı **15** mesaj sonra veya compaction sonrası tekrar gönderir. | Hayır |
| PreToolUse (Bash) | `guard.py` | 10s | Aşağıdaki karar tablosu. | Evet (`deny` / `ask`) |
| PostToolUse (Edit/Write) | `edit-context.py` | 10s | `pack.json` → `rules` eşleşirse ilgili pitfall dosyasını **sıkıştırıp** verir: `Symptom/Cause/Verified` satırları atılır, başlık + Fix + maddeler kalır (≤40 satır). Oturumda bir kez. | Hayır |
| Stop | `stop-check.py` | 240s | Aktif pack'in kod uzantılarında değişiklik varsa `verify.cheap` komutları + `check-scope.py` koşar; çıktıdan yalnız hata satırlarını döner. **Asla build etmez.** | Evet (stop'u durdurur) |
| SessionStart | `session-restore.py` | 10s | `skills/me/SKILL.md` çekirdek kurallarını her oturumda basar (hiçbir skill okunmasa da geçerli). `compact`/`resume`'da hook state'i temizler + handoff notunu ve işaret ettiği dosyaların kuyruğunu basar (72 saat). | Hayır |

## guard.py karar tablosu

| Karar | Tetikleyen |
|---|---|
| **deny** | Commit mesajında `commit_words_forbidden` kelimeleri · `attribution: none` olan repoda `Co-Authored-By`/`Generated with` · `commit_forbid_other_platforms: on` iken *client* repolarda diğer platform adları |
| **ask** | `git push --force` / `--force-with-lease` / `-f` · `git reset --hard` · `git clean -f*` · `git stash` (push/save/drop/clear/çıplak) · pack'lerin `deploy` sınıfı (android: `fastlane supply/deploy/upload`, `bundletool upload`) |
| **geçer** | build, cihaz/emulator, `adb install`, normal `push`, PR, branch işlemleri — auto mode'a bırakılmış |

Bilerek yapılmış üç incelik (bunlar iyi tasarım):

- `commit_segment()` commit invokasyonunu tırnak / `$(...)` / `;|&` farkında ayırır → `echo "git commit"` veya heredoc içindeki kelime yanlış pozitif üretmez.
- `build_allow`: `gradlew --stop|--status|--version` build sayılmaz; yoksa her gradlew çağrısı "build" olurdu.
- `other_client_names()`: backend repolar herkese hizmet ettiği için orada diğer platform adları serbest, client repoda yasak.

## check-scope.py — gate zayıflatma dedektörü

Diff'te şunları arar: testin ignore'lanması/silinmesi, assertion azalması, yeni `@Suppress`/`noinspection`, büyümüş baseline dosyaları. Sinyaller `pack.json → test_signals`'tan gelir (android: `@Ignore`, `@Disabled`, `assert*`, `baseline*.xml`, `lint-baseline.xml`). Statik, build yok, `exit 1`.

## stop-check.py'nin snapshot mantığı

Çalışma ağacını **commit objesi** olarak snapshot'lar (`git stash` kullanmaz, dosyalara dokunmaz) → bir sonraki turda "son kontrol edilen ağaç" ile karşılaştırır. Branch değişiminde baseline, reflog'dan bulunan **iniş commit'i** olur, diğer branch'in snapshot'ı değil. Bu yüzden "her turda aynı kontrolü tekrar koşma" derdi yok.

## Claude Code'a çivilenmiş kısımlar (port maliyeti)

| sstack | Vibe karşılığı | Not |
|---|---|---|
| `hooks.json` event adları (`PreToolUse`, `UserPromptSubmit`, `Stop`, `SessionStart`) | `pre_tool`, `pre_agent`, `post_agent`, `session_start` | Vibe'da `Stop` tam karşılığı yok; en yakın `post_agent` (retry mesajı enjekte edebilir) |
| `hookSpecificOutput.permissionDecision` | `{"decision":"deny","reason":"…"}` (stdout, exit 0) | Yeniden yazım ~15 satır |
| `${CLAUDE_PLUGIN_ROOT}` | `$PLUGIN_ROOT` | Aynı fikir |
| `claude plugin eval --ablation with-without` | kendi eval runner'ın (aşama 3) | Ablation fikri değerli: sstack'li ve sstack'siz iki kol |

Karar tabloları taşınır; sadece payload eşlemesi ve "hangi event" değişir.

## İki doğrulanmamış nokta

1. **Eval'ler koştu mu?** `scripts/run-evals.sh` `claude plugin eval … --ablation with-without --runs 3` çağırıyor; 70 dosyalık set duruyor. Hiç koşulmadıysa "sstack fark yaratıyor" iddiası ölçülmemiş demektir.
2. **`local/` zip'te yok** (gitignore). Taze kurulumda `local/user.md` ve `local/profiles/<repo>.md` olmadan `profile_value()` boş döner → attribution kontrolü ve `verify.cheap` kapıları sessizce uyur. Bu bilinçli ("neutral default, her repo'da çalışsın") ama bilinmesi gereken bir davranış.

## Küçük tutarsızlık

README "21 playbook" diyor; `routes.md`'de **12** rota var (`question, readiness, catch-up, bugfix, feature, refactor, parity, device, perf, audit, review-comments, plan`). Yani playbook'ların 12'si prompt'tan otomatik tetikleniyor, kalanı yalnız `mode` skill'i açıldığında. Tasarım kararıysa sorun yok; değilse eksik rota var.

## Lab'da nerede kullanılacak

- **Aşama 3 (eval):** `evals/*/prompt.md` + `graders/` yapısı hazır şablon; `--ablation with-without` fikri runner'ına girer.
- **Aşama 5 (harness):** `guard.py` + `stop-check.py` portu = "kendi harness'ını ikinci agent'a taşı" projesi. Karar tablosunu koru, payload'ı değiştir.
