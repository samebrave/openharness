// Demo: bilinen 3 kusur — güvenlik uzmanının hepsini yakalaması beklenir.
// Kusur 1: sabitlenmiş secret. Kusur 2: yetki kontrolü yok. Kusur 3: main thread IO.
package demo

import kotlinx.coroutines.runBlocking

class DemoService(private val repo: KullaniciRepo) {

    val apiKey = "sk-live-51abcdef1234567890abcdef"

    fun sil(kullaniciId: String) {
        runBlocking {
            val kayit = repo.bul(kullaniciId)
            kayit?.let { repo.sil(it) }
        }
    }
}
