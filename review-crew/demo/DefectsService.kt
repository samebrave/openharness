// Görev 6 eval dosyası: bilinen 5 kusur (her biri belirtilmiş satırda).
// Kusur 1 (satır 8): sabitlenmiş secret. Kusur 2 (satır 12): yetki kontrolü yok.
// Kusur 3 (satır 16): main-thread IO. Kusur 4 (satır 20): SQL enjeksiyonu.
// Kusur 5 (satır 24): yutulan istisna.
package demo

class DefectsService(private val db: Database, private val repo: KullaniciRepo) {

    val apiKey = "sk-live-51abcdef1234567890abcdef"

    fun sil(kullaniciId: String) {
        repo.sil(kullaniciId)
    }

    fun sorgula(kullaniciAdi: String) {
        val sonuc = runBlocking { db.query("SELECT * FROM users WHERE name = '$kullaniciAdi'") }
        println(sonuc)
    }

    fun kaydet(isim: String, deger: String) {
        try {
            db.query("INSERT INTO t VALUES ('$isim', '$deger')")
        } catch (e: Exception) {
        }
    }
}
