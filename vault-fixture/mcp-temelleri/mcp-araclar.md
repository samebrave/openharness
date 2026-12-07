# MCP Araç Katmanı

MCP (Model Context Protocol), bir modeli harici araçlara ve veri kaynaklarına bağlayan açık protokoldür. İki temel kavramı vardır: tool ve resource.

## Tool ile Resource Arasındaki Fark

Tool, modelin çağırdığı ve çalıştırdığı fonksiyondur; yan etkisi olabilir (dosya yazar, komut koşar). Resource ise modelin okuduğu salt-okunur veri kaynağıdır; çalıştırmaz, yalnız içeriğini bağlama alır. Kural: eylem tool, veri resource.

## Resource Tanımlama Nasıl Yapılır

Bir resource, URI, ad, açıklama ve içerik tipiyle tanımlanır. Sunucu resource listesini modelin keşfinre sunar; model ilgili resource'un içeriğini talep eder ve cevabında kaynak olarak gösterir.

# MCP'de Skill Paylaşımı

MCP ekosisteminde skill'ler klasör olarak paylaşılır: her skill bir SKILL.md tanım dosyası ve gerekiyorsa destek dosyalarından oluşur. Paylaşım, bu klasörün hedef makinedeki skills dizinine kopyalanmasıyla yapılır; tanımdaki description, skill'in ne zaman yükleneceğini belirler.
