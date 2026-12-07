/**
 * budget.ts — bütçe sınırı (aşama 6, görev 9).
 * Çalıştırma başına üst sınır; aşılırsa harca false döner (çağıran durur).
 * Fiyatlar: parametre yoksa PRICE_* env'den (scan-run --env-file ile yükler).
 */
import { estimateUsd } from '../../loopkit/src/log.ts';

export class Butce {
  private harcanan = 0;

  constructor(
    private ustSinirUsd: number,
    private inPerM?: number,
    private outPerM?: number,
  ) {}

  /** Bir çağrının maliyetini işler; sınırı aşıyorsa false döner (çağıran durur). */
  harca(inputToken: number, outputToken: number): boolean {
    const maliyet = this.inPerM !== undefined && this.outPerM !== undefined
      ? (inputToken / 1_000_000) * this.inPerM + (outputToken / 1_000_000) * this.outPerM
      : estimateUsd(inputToken, outputToken);
    this.harcanan += maliyet;
    return this.harcanan < this.ustSinirUsd;
  }

  get harcananUsd(): number {
    return this.harcanan;
  }

  get kalanUsd(): number {
    return this.ustSinirUsd - this.harcanan;
  }
}
