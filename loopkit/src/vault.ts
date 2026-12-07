/**
 * vault.ts — vault yolunun TEK kaynağı (bir bilgi tek yerde).
 * Override: VAULT_DIR env. Varsayılan: Sam'in AI-Workspace kopyası.
 */
export const VAULT_DIR =
  process.env.VAULT_DIR?.trim() || '/Users/sam/AI-Workspace/from anthropic';
