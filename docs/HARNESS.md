# HARNESS

Harness'ı "hissiyatla" değil kayıtla iyileştirirsin. Bu doküman, coding agent'la çalışma verimini haftalık bir döngüye bağlar. Amaç: aynı hatayı ikinci kez yaşamamak.

## Kural: bir sürtünme, bir kalıcı düzeltme

Sürtünme = ajanın yanlış yaptığı, eksik bıraktığı ya da senin iki kez anlatmak zorunda kaldığın şey. Her sürtünme `journal/harness-log.md`e tek satır olarak yazılır. Düzeltme **en küçük kalıcı kanala** gider, sohbette verilen tavsiye kalıcı değildir.

## Sürtünme sınıfları (6)

| Sınıf | Belirti | Yapılan yanlış |
|---|---|---|
| `context` | Ajan repoda zaten olan bilgiyi sordu / yanlış varsaydı | Sohbette anlatmak |
| `tool` | Yapılabilir işi yapamadı (araç yok, izin yok) | Elle yapmak |
| `args` | Doğru aracı yanlış argümanla çağırdı | "Bir daha dene" |
| `spec` | İstediğin şeyi yaptı, sen başka şey istiyordun | Suçu modele atmak |
| `verify` | Test/doğrulama olmadığı için hatalı işi "bitti" sandı | Diff'i okumakla yetinmek |
| `model` | Bağlam/kapasite sınırı (uzun dosya, zayıf tool-calling) | Prompt'u şişirmek |

## Düzeltme kanalları (kalıcılık sırası)

1. **Eval vakası** — aynı hata bir daha testte yakalanır. En kalıcı kanal.
2. **Hook** — zorlama. Kural değil, kapı (commit öncesi lint/typecheck, tehlikeli komut bloğu).
3. **AGENTS.md satırı** — bağlam. Tek satır, tek gerçek; uzun paragraf değil.
4. **Skill** — tekrar eden prosedür (3+ kez aynı adımları anlattıysan).
5. **Allowlist / araç hijyeni** — sürekli onay isteyen zararsız komutları allowlist'e ekle; gürültüyü kes.
6. **Subagent** — bağlam kirletiyorsa izole et (geniş arama, keşif, inceleme).
7. **Model değişimi** — son çare; zayıf modeli daha iyi bağlamla beslemek genelde daha ucuz.

## Haftalık döngü (30 dakika, cuma)

1. `journal/harness-log.md`i oku; tekrar eden sınıfı seç (2+ kayıt).
2. En pahalı 3 sürtünme için birer düzeltme uygula (yukarıdaki kanallardan en küçüğü).
3. **Aynı görevi tekrar çalıştır.** Sürtünme tekrarlandı mı? Satırı `doğrulandı` ya da `tekrar` olarak işaretle.
4. Bu hafta ölçtüğün metrikleri `journal/` haftalık özete yaz.

Düzeltme doğrulanmadan "harness iyileşti" sayılmaz — bu, eval disiplininin harness'a uygulanmış hâli.

## Metrikler (haftalık, 4 sayı)

| Metrik | Nasıl | Hedef eğilim |
|---|---|---|
| Müdahale / görev | Senin düzelttiğin tur sayısı | ↓ |
| Tur / görev | Model çağrısı sayısı | ↓ (aynı kalitede) |
| Token / görev | Girdi+çıktı | ↓ |
| Tekrar eden hata sınıfı | harness-log'daki `tekrar` işaretleri | ↓ |

Hedef "efficiency hissi" bu dört sayının düşmesidir; his değil.

## Hijyen kuralları

- **Küçük AGENTS.md.** 100 satırı geçiyorsa içerik taşınıyor demektir; detay alt dosyaya, üstte yalnız işaretçi.
- **Bir gerçek, bir yer.** Aynı kuralı iki dosyaya yazmak, ikisinin çelişmesini garanti eder.
- **Görev başına oturum.** Uzun ömürlü sohbet = kirlenmiş bağlam. Görev bitince yeni oturum; bağlamı repo taşır.
- **Plan modu > 3 dosya.** Çok dosyalı değişiklikte önce plan iste, planı onayla, sonra uygula.
- **Arama subagent'a.** Geniş keşif ana bağlamı yer; sonuç özeti yeter.
- **Doğrulama olmadan güven yok.** Testi/lint'i olmayan işi "bitti" sayma; kapıyı hook'a bağla.
- **İzin modunu işe göre seç.** Keşif/okuma geniş, yazma/yayın dar. Gözetimsiz çalışmada yalnız doğrulaması olan iş otomatik.

## Skill kullanımı

- **Skill ne zaman:** aynı prosedürü 3. kez anlattıysan. Gövde kontrol listesi olsun; description tetikleyici cümle olsun ("X yaparken kullan").
- **AGENTS.md satırı ne zaman:** tek cümlelik kural (yol, isimlendirme, yasak araç).
- **Hook ne zaman:** kural çiğnenmemeli (format, tip, test, tehlikeli komut).
- **Kurulu 82 skill'i nerede kullanacaksın:** `research` (aşama 2'de retrieval kaynakları), `tdd` (aşama 3 ve 4), `diagnosing-bugs` (haftalık bug hunting), `code-review` (aşama 4'te kendi ajanının çıktısını denetlemek), `grilling` (aşama 5 ve 6 tasarımını sıkıştırmak), `prototype` (aşama 6'da fikir eleme), `writing-for-agents` (skill/AGENTS.md yazarken), `handoff` (oturum devri), Android skill'leri (aşama 4 ve 6'da gerçek kod tabanı işleri).
- Skill yazdıktan sonra **tetiklendiğini test et**: aynı görevi üç farklı ifadeyle iste, her seferinde yüklendiğini gör. Yüklenmiyorsa description yanlış.

## Kötü kokular

- Her hafta yeni skill, hiç eval yok → ölçümsüz büyüme.
- AGENTS.md sürekli büyüyor, hiçbir satır silinmiyor → tortu.
- Aynı sürtünme 3 haftadır `tekrar` işaretli → yanlış kanala düzeltme yapıyorsun.
- Model değişimi ilk refleks oldu → bağlam borcunu gizliyor.
