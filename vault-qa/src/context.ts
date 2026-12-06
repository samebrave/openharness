/**
 * context.ts — SPINE (ajan yazdı, kullanıcı finalde inceleyecek; WORKFLOW 5. adım).
 *
 * Görev 5: sabit token bütçesi içinde bağlam kurma.
 *
 * Kararlar:
 *  - Token tahmini tokenizer'sız: ceil(karakter / 4). Türkçe metinde gerçek değer ~3.5-4.5
 *    arasında; tahmin bütçe sınırını AŞMAMAK için muhafazakâr tutulmalı — /4 kullanılır ve
 *    gerçek kullanım API usage'ından izlenir. Ayrı bağımlılık (tiktoken) istenmedi.
 *  - Aşınca atma sırası (bu aşamanın tek tasarım kararı):
 *      1. En eski sohbet geçmişi mesajı (user/assistant, sırayla)
 *      2. En düşük skorlu parçanın GÖVDESİ — kimlik satırı kalır:
 *         citation doğrulaması hâlâ çalışır, iddia artık desteklenmez ama kaybolmaz.
 *      3. İkisi de bittiyse bütçe taşar: fonksiyon hata fırlatmaz, dürüst döner
 *         (estimatedTokens > budget) — taşan sohbet yukarıya raporlanır.
 *  - ASLA atılmaz: sistem prompt'u, en son kullanıcı mesajı (soru), parça kimlik satırları.
 */

export type ContextPart = {
  role: 'system' | 'user' | 'assistant';
  content: string;
  kind: 'system' | 'chunk' | 'history' | 'question';
  /** Sadece chunk için: parça kimliği (citation etiketi). */
  id?: string;
  /** Sadece chunk için: retrieval skoru — düşük skor önce atılır. */
  score?: number;
  /** Gövdesi bütçe dışı bırakıldıysa true: tekrar aday olmaz (sonsuz döngü koruması). */
  bodyDropped?: boolean;
};

export type ContextResult = {
  parts: ContextPart[];
  dropped: ContextPart[];
  estimatedTokens: number;
  overBudget: boolean;
};

/** Muhafazakâr token tahmini: karakter / 3, yukarı yuvarla.
 *  Türkçe metinde gerçek oran ~3.3 karakter/token — /4 tahmini DÜŞÜK kalıyordu
 *  (ölçüm: tahmin 3864, gerçek 4838); bütçeyi bağlamak istiyorsak tahmin taşmalı. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3);
}

function totalTokens(parts: ContextPart[]): number {
  return parts.reduce((sum, part) => sum + estimateTokens(part.content), 0);
}

export function fitToBudget(parts: ContextPart[], budgetTokens: number): ContextResult {
  const kept = [...parts];
  const dropped: ContextPart[] = [];

  const evictOldestHistory = (): boolean => {
    const idx = kept.findIndex((p) => p.kind === 'history');
    if (idx === -1) return false;
    dropped.push(kept[idx]);
    kept.splice(idx, 1);
    return true;
  };

  const evictLowestScoreChunkBody = (): boolean => {
    let worst = -1;
    for (const [idx, part] of kept.entries()) {
      if (part.kind !== 'chunk' || part.bodyDropped) continue;
      if (worst === -1 || (part.score ?? 0) < (kept[worst].score ?? 0)) worst = idx;
    }
    if (worst === -1) return false;
    const part = kept[worst];
    dropped.push({ ...part, content: part.content });
    // Gövde atılır; kimlik satırı kalır — citation doğrulaması bozulmaz.
    kept[worst] = {
      ...part,
      content: `===== PARÇA: [${part.id}] =====\n(parça gövdesi bağlam bütçesi dışında bırakıldı; bu parçaya dayalı iddia verilemez)`,
      bodyDropped: true,
    };
    return true;
  };

  let estimated = totalTokens(kept);
  while (estimated > budgetTokens) {
    if (evictOldestHistory()) {
      estimated = totalTokens(kept);
      continue;
    }
    if (evictLowestScoreChunkBody()) {
      estimated = totalTokens(kept);
      continue;
    }
    // Atacak kimse kalmadı (sadece system + son soru): taşmayı dürüstçe raporla.
    break;
  }

  return { parts: kept, dropped, estimatedTokens: estimated, overBudget: estimated > budgetTokens };
}
