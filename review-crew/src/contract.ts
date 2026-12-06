/**
 * contract.ts — devir sözleşmesi (aşama 4, görev 1).
 *
 * Orkestratör ile uzman inceleyiciler arasındaki tek veri sözleşmesi:
 *   Subtask  → orkestratörün uzmana verdiği iş (rol, kapsam, bütçe).
 *   Finding  → uzmanın döndüğü tek bulgu (dosya:satır referanslı).
 *   Result   → uzmanın tam çıktısı (bulgular + token + güven).
 *
 * Kural (brief): sentezci kod okumaz, yalnız Result.bulgular metnini görür;
 * bu yüzden Finding'de dosya+satır zorunlu — sentez raporu dosya:satır
 * referanssız bulguyu sentezleyemez.
 */
import { z } from 'zod';

/** Üç uzman rolü; sentezci bunlardan birini taşımaz, o ayrı bir sözleşme. */
export const ROLLER = ['guvenlik', 'performans', 'api-uyum'] as const;
export type Rol = (typeof ROLLER)[number];

export const RolSchema = z.enum(ROLLER);

/** Uzmanın döndüğü tek bulgu. Dosya+satır yoksa sentez reddeder. */
export const FindingSchema = z.object({
  dosya: z.string().min(1),
  satir: z.number().int().positive(),
  onem: z.enum(['kritik', 'yuksek', 'orta', 'dusuk']),
  baslik: z.string().min(1),
  aciklama: z.string().min(1),
});
export type Finding = z.infer<typeof FindingSchema>;

/** Uzmanın tam çıktısı. */
export const ResultSchema = z.object({
  subtaskId: z.string().min(1),
  rol: RolSchema,
  bulgular: z.array(FindingSchema),
  kullanilanToken: z.number().int().nonnegative(),
  guven: z.number().min(0).max(1), // uzmanın kendi özgüveni; sentez sıralamasında kullanılır
});
export type Result = z.infer<typeof ResultSchema>;

/**
 * Orkestratörün uzmana devrettiği iş. Kapsam dışarıdan verilir (tuzak notu:
 * uzmana tüm repo verilmez, dosya listesi seçilir).
 */
export const SubtaskSchema = z.object({
  id: z.string().min(1),
  rol: RolSchema,
  dosyalar: z.array(z.string().min(1)).min(1),
  bütçe: z
    .object({
      maxToken: z.number().int().positive().optional(),
      maxUsd: z.number().positive().optional(),
    })
    .optional(),
});
export type Subtask = z.infer<typeof SubtaskSchema>;

/** Geçersiz şemada zod hatasını kısaltıp tek satıra indirir (log gürültüsü olmasın). */
export function hataOzeti(hata: z.ZodError): string {
  return hata.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
}

/** Result doğrulama; geçersizse (null, hata mesajı) döner — çağıran loglar. */
export function validateResult(veri: unknown): { sonuc: Result | null; hata: string | null } {
  const p = ResultSchema.safeParse(veri);
  return p.success ? { sonuc: p.data, hata: null } : { sonuc: null, hata: hataOzeti(p.error) };
}

/** Subtask doğrulama; aynı desen. */
export function validateSubtask(veri: unknown): { sonuc: Subtask | null; hata: string | null } {
  const p = SubtaskSchema.safeParse(veri);
  return p.success ? { sonuc: p.data, hata: null } : { sonuc: null, hata: hataOzeti(p.error) };
}
