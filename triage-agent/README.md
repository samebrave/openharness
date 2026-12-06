# triage-agent — çalıştırma

## Elle tetikleme

```bash
cd ~/Documents/GitHub/agent-lab/triage-agent && npm run scan
```

Çıktı: `reports/rapor.md` (tek izinli yazma hedefi) + `logs/kosum.jsonl` (koşum kaydı: süre, token, maliyet, kararlar).

## Haftalık tetikleme (launchd)

```bash
cp launchd/com.sam.triage.plist ~/Library/LaunchAgents/
launchctl load ~/Library/LaunchAgents/com.sam.triage.plist
```

Çıkarırken: `launchctl unload ~/Library/LaunchAgents/com.sam.triage.plist && rm ~/Library/LaunchAgents/com.sam.triage.plist`

Kontrol: `launchctl list | grep triage`

## Bütçe

Koşum üst sınırı `loopkit/.env` içindeki `MAX_USD_PER_RUN` ile bağlanır (aşılırsa koşum durdurur, `logs/kosum.jsonl`'a yazar). Günlük üst sınır: koşum başına ~25 not işlendiğinden, haftalık tek koşum 167 notu ~7 haftada tarar; maliyet koşum başına ~$0.001.

## Bekleyen kullanıcı testleri

- 1 hafta kesintisiz çalışma + toplam maliyet raporu (launchd kurulunca)
- Skill tetiklenme testi: 3 farklı ifadeyle `dogrula-iddia` / `eval-vaka-ekle`
- Demo (3 dk): yeni not ekle → `npm run scan` → raporda doğrulanmış bulgu + maliyet sayacı
