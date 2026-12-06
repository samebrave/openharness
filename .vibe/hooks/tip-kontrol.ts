/**
 * post_agent kapısı: tur sonu tip kontrolü. loopkit'te tsc kırıksa
 * reason ile deny döner → Vibe turu retry mesajıyla düzeltmeye iter.
 */
import { execSync } from 'node:child_process';

try {
  execSync('npx tsc --noEmit', {
    cwd: new URL('../../loopkit', import.meta.url).pathname,
    stdio: 'pipe',
    timeout: 60_000,
  });
  // geçer: boş stdout
} catch (hata) {
  const cikti = String(hata.stdout ?? '') + String(hata.stderr ?? '');
  console.log(JSON.stringify({
    decision: 'deny',
    reason: `loopkit tip kontrolü kırık — tur reddedildi: ${cikti.slice(0, 300)}`,
  }));
}
