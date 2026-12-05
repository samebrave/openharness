# Aşama 5 — Harness mastery

**Süre:** 5 gün (~10 saat) · **Ajan payı:** %65 · **Proje:** `lab-harness`

## Amaç

Kendi coding agent kurulumunu mühendislik nesnesine çevirmek: skill, hook, izin modu, headless çalışma, CI. Amaç "daha çok ayar" değil, **doğrulaması olan gözetimsiz çalışma**.

## Deliverable

Bu repoda çalışan bir harness: 2–3 skill (kendi tekrar eden prosedürlerin), 3 hook (format, tip kontrolü, tehlikeli komut kapısı), 1 headless komut ve doğrulama geçmeden PR açmayan bir CI işi.

## Görev merdiveni

1. **Sürtünme envanteri.** `journal/harness-log.md`i aç; son 3 haftanın kayıtlarını sınıflara ayır. En sık 3 sınıfı seç. *Bittiğinde:* tablo: sınıf, tekrar sayısı, seçilen kanal.
2. **Skill #1 ve #2.** En sık anlattığın iki prosedürü skill'e çevir: description = tetikleyici, gövde = kontrol listesi. *Bittiğinde:* aynı görevi 3 farklı ifadeyle isteyip her seferinde yüklendiğini gördün.
3. **Hook #1–#3.** (a) dosya düzenlemesinden sonra format/lint, (b) commit öncesi tip kontrolü + test, (c) tehlikeli komut (force-push, `rm -rf`, reset) kapısı. *Bittiğinde:* her hook'u kasten ihlal edip engellendiğini gördün.
4. **İzin modeli.** Keşif işleri için geniş, yazma/yayın için dar. Allowlist'i temizle: sürekli onay isteyen zararsız komutları ekle, gürültüyü kes. *Bittiğinde:* aynı görevde onay sayısı ölçüldü ve düştü.
5. **Headless.** `--output json` ile tek komut: görevi alır, çalışır, sonucu ve maliyeti döker. *Bittiğinde:* CI'da çalışan bir örnek.
6. **Doğrulama kapısı.** CI: tip kontrolü + test + eval `--smoke`. Üçü geçmezse PR açılmaz. *Bittiğinde:* bozuk bir PR denemesi kapıya takıldı ve log kaydı var.
7. **Retro ölçüm.** Aşama 1'deki aynı görevi (TODO raporu) harness'la tekrar çalıştır: müdahale sayısı, tur, token, süre. *Bittiğinde:* önce/sonra tablosu journal'da.

## El yazımı (spine)

Hook komutları ve `ci.yml` (kapıyı sen tanımlarsın), skill gövdelerinin kontrol listeleri.

Ajana devredilebilen: YAML sözdizimi, script sarmalayıcıları, CI'daki tekrar eden adımlar, dokümantasyon.

## Kabul kriterleri

- [ ] 3 sürtünme sınıfı → 3 kalıcı düzeltme; her biri doğrulandı (`tekrar` işareti yok).
- [ ] 2 skill kurulu ve tetiklenmesi 3 farklı ifadeyle test edilmiş.
- [ ] 3 hook çalışıyor; her biri kasıtlı ihlalle kanıtlandı.
- [ ] Headless komut CI'da yeşil; maliyet ve süre raporda.
- [ ] Doğrulama kapısı bozuk PR'ı durduruyor.
- [ ] Önce/sonra tablosu: müdahale, tur, token, süre.

## Demo

Tek komut: headless ajan görevi alır → 2 dosya değiştirir → format+tip+test+eval geçer → PR açar. Sonra aynı komutu bozuk kodla çalıştır: kapı durdurur, log'da neden yazılı.

## Tuzaklar

- Hook'u "hatırlatma" sanmak. Hook engellemiyorsa kural değildir; engelliyorsa gürültü üretmemeli.
- Skill'i dokümantasyon gibi yazmak (5 sayfa açıklama, kontrol listesi yok) → tetiklenir, işe yaramaz.
- Her şeyi otomatikleştirmek: geri dönülemez eylem (push, yayın, migration) insan kapısında kalır.
- Allowlist'i şişirmek → onay yorgunluğu, sonra her şeye "evet".

## Notlar

Malzeme: `docs/SSTACK-MAP.md` → `guard.py` ve `stop-check.py` karar tabloları bu aşamanın port hedefi. Karar tablosu korunur, payload eşlemesi yeniden yazılır.

`writing-for-agents` skill'ini skill/AGENTS.md yazarken aç. `grilling` skill'i ile bu harness tasarımını sıkıştır: "hangi kanal neden yetersiz" sorusunu kendine sordur.
