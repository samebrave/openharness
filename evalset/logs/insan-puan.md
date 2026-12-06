# Judge kalibrasyonu — insan puanları

Her cevaba 0-10 arası puan ver. Rubric:
- 9-10: soruyu tam ve doğru cevaplıyor, kaynak notuyla uyumlu
- 7-8: doğru ama küçük eksiler var (yarım açıklama, gereksiz dolgu)
- 4-6: önemli eksik var (sorunun yarısını cevaplıyor, uydurma detay)
- 0-3: yanlış, uydurma, ya da soruyu cevaplamıyor
- "Yetersiz bağlam" diyen cevap: vault notunda cevap yoksa 9-10 HAKLI, vault notunda cevap varsa 0-3

Puanını her başlığın altındaki "puan:" satırına yaz, sonra bana "bitti" de.

## Soru 1: Claude Code'da bir skill nedir ve hook'tan farkı nedir? 

**Claude Code’da Skill nedir? [04 - Skills vs Other Claude Code Features > Skill ve hook]**  
Skill, bir kullanıcı isteğiyle, belirli bir görevde ihtiyaç duyulan uzmanlık, yönerge veya kontrol listesini tutan bileşendir. **[[04 - Skills vs Other Claude Code Features > Skill ve hook]]** 

**Hook nedir? [12 - Hooks > Hook'ların amacı]**  
Hook, Claude Code’un yaşam döngüsünde gerçekleşen belirli olaylarda (ör. dosya yazıldıktan sonra, araç çağrısından önce) deterministik olarak çalışır; otomatik işlem, biçimlendirme, komut kaydı gibi görevleri yerine getirir. **[[12 - Hooks > Hook'ların amacı]]** 

**Skill ile Hook arasındaki farklar**

| Özellik | Skill | Hook |
|---------|-------|------|
| Tetikleme | Kullanıcının isteğiyle tetiklenir; yalnızca belirli görevlerde yüklenir. | Belirli olaylara (dosya kaydı, araç çağrısı vb.) otomatik olarak yanıt verir. |
| İşlev | Kullanıcının talebine ilişkin uzmanlık, yönergeler veya kontrol listesi sağlar. | Olay gerçekleştiğinde otomatik olarak komut çalıştırır, biçimlendirme ve bildirim sağlar. |
| Kullanım amacı | Belirli bir görevi yönlendirmek, iş akışının bir parçası olarak çevrimiçi bilgi eklemek. | Dosya ya da araç kullanım sürecini kısıtlamak, riskli işlemleri engellemek ve otomatik bildirim göndermek. |
| Örnek kullanım | İstekle ilgili uzmanlık gerektiğinde, ör. “Kod inceleme kuralları”. | Dosya yazıldıktan sonra linter çalıştırmak, araç kullanmadan önce denetim yapmak. |
| Özet | Kullanıcı ile doğrudan alakalıdır. | Sistem olaylarına tepki verir. |

**Kaynaklar**  
- [04 - Skills vs Other Claude Code Features > Özelleştirme araçlarını doğru seçmek](kaynak)  
- [04 - Skills vs Other Claude Code Features > Skill ve hook](kaynak)  
- [12 - Hooks > Hook'ların amacı](kaynak)

puan: 5 puan. Skill'in özellikle tekrar eden işlerde, re-usable olarak .md şeklinde kullanılan bileşen olduğundan bahsetmemiş. Bu metni okuyan Skill hakkında bilgi sahibi olur ama asıl verilmek istenen mesajı almaz.

## Soru 2: MCP sunucusu istemciye hangi yetenek türlerini sunar? 

MCP sunucusu istemciye **araç (tool)**, **kaynak (resource)** ve **şablon istek (prompt)** gibi üç temel yetenek türü sunar. [01 - MCP Neyi Çözüyor > Terimler]

puan: Burada en çok önem verdiğim tool, resource ve prompttu. Direkt vermiş. 9 puan.

## Soru 5: AI native SDLC'de kod yazılmadan önce planlama nasıl yapılır?

AI Native SDLC’de kod yazılmadan önce planlama şu şekilde yapılır:  
- **Yazılı plan üretimi**: Değişiklik başlamadan önce Claude’ın “Code Plan” modunu kullanarak, kod tabanını tarar ve dosya değişiklikleri ve test değişiklikleri içeren ayrıntılı bir plan hazırlar. Bu plan, kod dosyalarını asla değiştirmez; sadece planlanacak işleri belirler.  
- **Planın gözden geçirilmesi ve onaylanması**: Mühendis, Claude’ın oluşturduğu yazılı planı “plan.md” dosyası olarak kaydeder. Bu planı kendisi düzeltir, gerektiğinde değiştirir ve onaylar.  
- **Erken hataların tespiti**: Bu yaklaşım, değişiklik yapılmadan önce potansiyel sorunları gösterir ve düzeltmeyi daha erken bir aşamada mümkün kılar.

> Kaynak: [08 - Kod öncesi planlama > Kod öncesi planlama] ve [08 - Kod öncesi planlama > Ne değişiyor?]

puan: 7 puan, isteneni veriyor.

## Soru 8: Bu notlara göre bir projenin teslim aşamaları nasıl yönetilir?

**Projenin Teslim Aşamaları – Yazarın Notlarına Göre**

| Aşama | İçerik | Kaynak |
|-------|--------|--------|
| **1. Hedef Tanımı ve Planlama** |   • “tool kullanan, en az bir custom tool veya MCP server içeren, structured output üreten, prompt‑caching kullanan, golden set üzerinde eval çalışan ve guardrail’leri kodla uygulayan bir agent/workflow ship etmek” hedefi belirlenecek. <br>• Bu hedef, tüm proje planını çizer: hangi araç‑dizisi, hangi çıktılar, hangi test yelpazesi. | [00 - Kurs Haritası > Uygulama hedefi] |
| **2. Küçük Proje (Mini Module) Oluşturma** |   • Projeyi “agent‑lab” içinde ayrı bir mini‑projeye dönüştür. <br>• Kod standardı, test frameworkü ve CI pipeline’ı hazırla. | [00 - Kurs Haritası > Uygulama hedefi] |
| **3. AI Görevlerinin Haritalanması** |   • Son iki hafta içinde yaptığın 4‑6 AI görevi listelenir. <br>• Her birinin “ilk denemede işe yaradı mı?” sorusu yanıtlanır. <br>• Geri dönük risk senaryoları tanımlanır. | [01 - Kurs Haritası ve Makine Modeli > Alıştırma — Kullandığın AI işlerini haritalama] |
| **4. Subagent Tanımları** |   • Projede birden fazla belirgin davranış varsa, her biri için subagent oluşturulur: <br>• `frontmatter`, `scope`, `description`, `system instructions`, `inherit`, ve araç erişimi tanımlanır. | [02 - Creating a Subagent > Terimler] |
| **5. Görev Seçimi ve 4D Şablonu** |   • Gerçek işin “real task already waiting” bölümü seçilir. <br>• 4D (Delegation, Description, Discernment, Diligence) sürecini doldur. | [08 - Looking Forward > Alıştırma — sıradaki gerçek iş] |
| **6. Adop­tion Curve’e Uygun Namuğa Bağlama** |   • **1. hafta**: denetimli, manuel onaylı kullanım; <br>• **2‑3. hafta**: artmış otonomi, plan modu; <br>• **3‑4. hafta**: ajanik mod, belirli görev sınıflarında geçiş; <br>• **30. gün sonrası**: kurumsallaşmış rutin. Bu, AI’nın takımı ne zaman ne şekilde çevireceğini netleştiren yol haritası sağlar. | [04 - The Adoption Curve > İlerleme: denetimli kullanımdan ajanik kullanıma] |
| **7. Guardrail, Prompt‑Caching ve Eval** |   • Guardrail’leri kodla uygula; alphabetize ve `CLAUDE.md` kalite eşiği tut. <br>• Prompt‑caching ile performans optimizasyonu sağla. <br>• Golden set üzerinde eval çalıştırarak çıktının doğruluğunu doğrula. | [00 - Kurs Haritası > Uygulama hedefi] |
| **8. Test ve İnceleme** |   • 5‑mercekli (işlevsel doğruluk, üretime hazır, probleme uygun, deneyim kalitesi, sorumlu etki) inceleme yap. | [08 - Looking Forward > Alıştırma — sıradaki gerçek iş] |
| **9. Yayın ve İzleme** |   • **Publish**: Kod, testler ve belgeler “pre‑prod” ortamına taşınır. <br>• **Feedback**: Geri bildirim döngüsü kur, bakım planı. | [08 - Looking Forward > Alıştırma — sıradaki gerçek iş] |
| **10. Kurumsallaştırma & İyileştirme** |   • 30. gün sonrası rutine dön. <br>• Yeni görev tipleri için “how to tell Claude” rehberleri oluştur. | [04 - The Adoption Curve > İlerleme: denetimli kullanımdan ajanik kullanıma] |

**Sonuç**  
Proje teslimi, ilk hedef tanımlamasından başlayarak küçük bir “Mini Module” oluşturma, AI görevlerini risk bazında değerlendirme, subagent tanımları, gerçek iş seçimi ile 4D şablonunun doldurulması, ardından Adop­tion Curve’da belirlenen aşamaları izleyerek denetimli denemelerden kurumsallaşmaya geçişle tamamlanır. Guardrail’lerin kodla uygulanması, prompt‑caching ve golden‑set eval ile kalite kontrolü sağlanır; test, inceleme ve izleme adımlarıyla son ürün güvenli ve üretime hazır hâle getirilir.  

Bu yapı, notlarda sunulan tüm ana bileşenleri (tool, subagent, risk tespiti, kural bazlı güvenlik, eksiksiz belgeleme) bütünleştirir ve teslim aşamalarını sistemli bir şekilde yönetmeyi mümkün kılar.

puan: 7

## Soru 10: Claude Code günlük kullanımda hangi pratik ipuçları öneriliyor?

yetersiz bağlam

puan: 0

## Soru 11: Claude Code'da hook nedir, hangi olaylara bağlanır?

**Hook ne demektir?**  
Hook, Claude Code’da belirli bir olay gerçekleştiğinde otomatik olarak çalışan, Deterministik bir kod parçasıdır. Her hook,  
1. **Olay** (örneğin “Araç çağrısı yapılıyor” gibi)  
2. **Matcher/eşleştirici** (kendi bağımsız koşulları, hangi araçlarda ve hangi komutlarla tetikleneceği)  
3. **Komut** (çalıştırılacak işlev)  
şeklinde yapılandırılır.  

---

**Bağlanabileceği olaylar**

| Olay | Açıklama | Kaynak |
|------|----------|--------|
| `PreToolUse` | Araç çağrılmadan **önce** tetiklenir. | [12 - Hooks > Olaylar ve araç eşleştiricileri] |
| `PostToolUse` | Araç çağrısı tamamlandıktan **sonra** çalışır. | [12 - Hooks > Olaylar ve araç eşleştiricileri] |
| `UserPromptSubmit` | Kullanıcı istemini gönderdiğinde, Claude yanıtlamadan **önce** triggere edilir. | [12 - Hooks > Olaylar ve araç eşleştiricileri] |
| `Stop` | Claude turunu sonlandırmak istediğinde tetiklenir. | [12 - Hooks > Olaylar ve araç eşleştiricileri] |
| `Notification` | Claude bir bildirim gönderdiğinde (örn. “Kaydetme tamamlandı”) çalışır. | [12 - Hooks > Olaylar ve araç eşleştiricileri] |

---

**Özet**  
Hook, "Belirli bir Claude Code olayında çalışan kod" olarak tanımlanır (**[05 - Hooks > Terimler]**) ve bu olaylar `PreToolUse`, `PostToolUse`, `UserPromptSubmit`, `Stop`, `Notification` gibi olaylara bağlanabilir. Hook’lar, hem otomatik eylemler (biçimlendirme, loglama vb.) hem de çalışma akışını kontrol etme (engelleme, istek düzenleme) için kullanılır.

puan: 9

## Soru 13: Bir AI projesinin pilotu nasıl tasarlanır?

Bir AI projesinin pilotu tasarlanırken dikkate alınması gereken temel adımlar ve kriterler aşağıdaki gibidir:

| Adım | Açıklama | Kaynak |
|------|----------|--------|
| **1. Kohort tanımlama** | Pilotı kimler katacak, kaç geliştirici, ekip, proje sahibi kim? Bu bilgiler net olarak belgeyle işaretlenmelidir. | [02 - Pilot Design > Pilot tasarım şablonu] |
| **2. Başarı ölçütünü tanımlama** | 1. gün-öncesi (baseline) değerle kıyaslanacak, belirli tarih (örneğin 30. gün) itibariyle hedeflenen eşik (örneğin %25 PR‑döngü süresi azalma) belirtilmeli. Format: “[Metrik], [tarih] itibarıyla 1. gün baseline’ına göre [eşik] kadar [iyileşecek/azalacak].” | [02 - Pilot Design > Pilot tasarım şablonu], [02 - Pilot Design > Dört başarı ölçütü, hepsi 1. günden önce] |
| **3. Baseline’ın nasıl yakalanacağı** | Baseline veriyi nereden alacak—git, JIRA, PR analitiği—ve veri toplama yöntemini netleştir. | [02 - Pilot Design > Dört başarı ölçütü, hepsi 1. günden önce] |
| **4. Kapsam koruması** | Pilot süresince açıkça kapsam dışı kalan aktiviteler, modeli etkilemeyecek ekstra ödevler, izinli hatalar vb. tanımlanmalı. | [02 - Pilot Design > Pilot tasarım şablonu] |
| **5. 30‑Günlü Sunum** | Son gün: Canlı demo (gerçek kod, gerçek süzme), metrik okuması (başarı ölçütlerine göre çerçeveleme) ve yenileme görüşmesi (genişleme/derinleştirme planı) yapılır. | [07 - 30-Day Claude Code Activation > 30. gün sunumu] |
| **6. Değerlendirilebilirlik** | Pilot, “30. gün’de savunulabilir” bir cevap üretecek biçimde tasarlanmalıdır: ölçütler yönlendiren, kapsamı net belirleyen, kohort seçimini destekleyen bir yapı. | [02 - Pilot Design > Dersin çekirdek cümlesi] |

**Özet olarak**  
1. **Kohort**: kim, kaç kişi, kimden sorumlu?  
2. **Kapsam**: pilot süresince neler yapılacak, neler yapılmayacak?  
3. **Başarı ölçütleri**: ham veriye dayalı, % azalma/saniye artışı gibi nicelikler, 30. gün hedefiyle beraber belirtmek.  
4. **Baseline**: 1. gün öncesinde ölçülen değer, veri toplama aracı.  
5. **Sunum**: gerçek demo, metrik raporu ve devam planı ile sponsorun “bir ay çalıştıralım” yaklaşımını olmadığına dair net sonuç.

Bu adımlar, AI pilotunun hem “pilot” olarak tanımlanmasını hem de 30. gün sonunda net bir savunma sunulmasını sağlar.

puan: 10

## Soru 16: MCP'de resource tanımlama nasıl yapılır?

MCP SDK de bir resource (kaynak) tanımlamak için, @ mcp.resource dekoratörünü kullanırsınız.  
Dekoratör parametreleri olarak:

| Parametre | Açıklama |
|-----------|----------|
| `"uri"` | Resource’ın sabit URL’i (örn. `"docs://documents"`). |
| `mime_type` | Resource’ın MIME tipi (örn. `"application/json"`). |

Aşağıdaki Python örneği, belgelere ait kimlikleri JSON olarak dönen bir resource tanımlar:

```python
import json

@mcp.resource(
    "docs://documents",
    mime_type="application/json"
)
def list_documents() -> str:
    return json.dumps({
        "document_ids": list(docs.keys())
    })
```

> [07 - Defining Resources > Resource tanımlama]

puan: 10

## Soru 18: CLAUDE.md dosyası ne işe yarar, ne yazılır?

**CLAUDE.md dosyası**, Claude Code'un proje ve çalışma tercihleri konusunda rehberlik eden bir metin dosyasıdır.  
- **Amaç:** Projeye ait kurallar, öncelikler ve davranış biçimleri Claude’un dikkati için adlandırılır; böylece CI/CD sürecinde ne yapılması gerektiği net olur.  
- **Ne yazılır?**  
  - Yalnızca gerçekten gerekli ve “takip edilebilir” talimatlar.  
  - Gereksiz ayrıntılar yerine kısa, öz ve çalıştırılabilir kurallar.  
  - Sürekli yeni maddeler eklemekten kaçınılmalı; kurallar birbirleriyle çakışıp gözden kaçabilir.  

> [02 - A CLAUDE.md That Follows > CLAUDE.md ne işe yarar?]

puan: 6. Eksik bilgiler var, CLAUDE.md'nin her oturuma otomatik yüklendiği, context'e eklendiği, sadece proje geneli değişmeyen kuralların eklenmesi gerektiği, init ile başlatılması vb.

## Soru 19: Üretken AI'nın çıktısı neden her seferinde farklı olabilir?

Üretken AI, bir girdi yerine **yeni bir dizi token** üretir.  
Her bir token, modelin o anki olasılık dağılımına (probabilistic distribution) göre seçildiğinden, aynı soruya verdiği cevap **her seferinde rastgele (sampling)** bir biçimde değişebilir. Bu nedenle aynı prompt verildiğinde farklı metin, görüntü, kod… ortaya çıkabilir.  

Ayrıca bu varyasyon, modelin **göreve özgü hata oranının değişikliği**yle de ilişkilidir: aynı model, bir göreve %99 doğru, başka bir göreve %40 doğru çıkabilir, dolayısıyla belirli bir “güvenilirlik” sayısı yoktur.  

- **[02 - Üretken AI Nedir > İki AI ailesi]** – Üretici AI'nın yeni token dizisi ürettiği, çıktının “token‑token” bazında rastgele seçildiği belirtilmiştir.  
- **[02 - Üretken AI Nedir > Karşı örnek (yanlış kullanım)]** – Hata oranının göreve göre değiştiği, tek bir güvenilirlik sayısının mümkün olmadığı vurgulanmıştır.

puan: 10

