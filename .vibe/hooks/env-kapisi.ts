/**
 * post_tool kapısı (.env yazma koruması): write_file / edit .env'ye yazmayı reddeder.
 * .env anahtarlarındaki değerler tarayıcı bağlamına sızmamalı; API anahtarı
 * yalnız kullanıcının kendi eliyle girdiği ~/.vibe/.env'de yaşar.
 */
import { readFileSync } from 'node:fs';

let hedef = '';
try {
  const payload = JSON.parse(readFileSync(0, 'utf8'));
  hedef = String(payload?.tool_input?.file_path ?? payload?.tool_input?.path ?? '');
} catch {
  hedef = '';
}

const korunan = /(^|\/)\.env(\..*)?$/.test(hedef) || /\.env\b/.test(hedef);

if (korunan) {
  console.log(JSON.stringify({
    decision: 'deny',
    reason: `.env yazma koruması: ${hedef} — API anahtarını kendi elinle düzenle; ajan bu dosyaya yazmaz`,
  }));
}
