/**
 * tools.test.ts — araç katmanının ağsız testleri.
 *
 * Sınanan sözleşme: `dispatch` **hiç exception fırlatmaz**, her sonuç
 * `{ ok, content }` ya da `{ ok: false, error }` olarak döner. Böylece bozuk
 * argüman / bilinmeyen araç durumunda döngü çökmez, model hatayı metin olarak görür.
 *
 * Dosya yazan testler `.tmp-tools-test/` altında çalışır ve sonunda silinir.
 */

import assert from 'node:assert/strict';
import { mkdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { dispatch } from './tools.ts';

const TMP = '.tmp-tools-test';

const call = (name: string, args: unknown): { id: string; name: string; argumentsJson: string } => ({
  id: 'call_test',
  name,
  argumentsJson: typeof args === 'string' ? args : JSON.stringify(args),
});

after(async () => {
  await rm(path.resolve(process.cwd(), TMP), { recursive: true, force: true });
});

describe('dispatch — mutlu yol', () => {
  it('read_file dosyayı okur', async () => {
    const result = await dispatch(call('read_file', { path: 'package.json' }));
    assert.equal(result.ok, true);
    assert.match(result.ok ? result.content : '', /"name": "loopkit"/);
  });

  it('write_file yazar, içerik gerçekten diske düşer', async () => {
    const target = `${TMP}/alt/dosya.txt`;
    const result = await dispatch(call('write_file', { path: target, content: 'merhaba' }));

    assert.equal(result.ok, true);
    assert.equal(await readFile(path.resolve(process.cwd(), target), 'utf8'), 'merhaba');
  });

  it('list_dir alt klasörü "/" ile işaretler ve sıralar', async () => {
    await mkdir(path.resolve(process.cwd(), TMP, 'liste', 'b'), { recursive: true });
    await mkdir(path.resolve(process.cwd(), TMP, 'liste', 'a'), { recursive: true });

    const result = await dispatch(call('list_dir', { path: `${TMP}/liste` }));

    assert.equal(result.ok, true);
    assert.deepEqual(result.ok ? result.content.split('\n') : [], ['a/', 'b/']);
  });

  it('run_command argv dizisini olduğu gibi çalıştırır (boşluk bölünmez)', async () => {
    const result = await dispatch(call('run_command', { command: ['ls', 'src'] }));

    assert.equal(result.ok, true);
    assert.match(result.ok ? result.content : '', /loop\.ts/);
  });

  it('run_command dizeyi boşluktan böler', async () => {
    const result = await dispatch(call('run_command', { command: 'ls src' }));

    assert.equal(result.ok, true);
    assert.match(result.ok ? result.content : '', /tools\.ts/);
  });
});

describe('dispatch — argüman hataları', () => {
  it('bozuk JSON', async () => {
    const result = await dispatch(call('read_file', '{"path": '));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /argüman geçerli JSON değil/);
  });

  it('eksik alan', async () => {
    const result = await dispatch(call('read_file', {}));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /geçersiz argüman/);
  });

  it('yanlış tip', async () => {
    const result = await dispatch(call('read_file', { path: 42 }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /geçersiz argüman/);
  });

  it('boş dize path', async () => {
    const result = await dispatch(call('list_dir', { path: '' }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /geçersiz argüman/);
  });

  it('run_command boş dizi', async () => {
    const result = await dispatch(call('run_command', { command: [] }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /geçersiz argüman/);
  });
});

describe('dispatch — bilinmeyen ve var olmayan', () => {
  it('bilinmeyen araç adı hata metni döner', async () => {
    const result = await dispatch(call('dosya_sil', { path: 'x' }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /bilinmeyen araç: dosya_sil/);
  });

  it('olmayan dosya okuma hatası exception değil sonuçtur', async () => {
    const result = await dispatch(call('read_file', { path: 'yok-boyle-bir-dosya.txt' }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /ENOENT/);
  });

  it('PATHte olmayan izinli komut ENOENT mesajı verir', async () => {
    // PATH boşaltılır: hangi komutun kurulu olduğuna bağlı kalmadan ENOENT dalı.
    const realPath = process.env.PATH;
    process.env.PATH = '';
    try {
      const result = await dispatch(call('run_command', { command: ['rg', 'x'] }));

      assert.equal(result.ok, false);
      assert.match(result.ok ? '' : result.error, /komut bulunamadı|komut başarısız/);
    } finally {
      process.env.PATH = realPath;
    }
  });
});

describe('dispatch — güvenlik kapıları', () => {
  it('çalışma dizini dışına yazmayı reddeder', async () => {
    const result = await dispatch(call('write_file', { path: '../kacak.txt', content: 'x' }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /çalışma dizini dışında/);
  });

  it('mutlak yol çalışma dizini dışındaysa reddeder', async () => {
    const result = await dispatch(call('write_file', { path: '/tmp/kacak.txt', content: 'x' }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /çalışma dizini dışında/);
  });

  it('yasaklı komutu reddeder (rm -rf)', async () => {
    const result = await dispatch(call('run_command', { command: ['rm', '-rf', 'src'] }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /yasaklı komut deseni/);
  });

  it('git push reddedilir', async () => {
    const result = await dispatch(call('run_command', { command: ['git', 'push'] }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /yasaklı komut deseni/);
  });

  it('izin listesi dışındaki komutu reddeder', async () => {
    const result = await dispatch(call('run_command', { command: ['node', '-e', '1'] }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /izin listesinde yok/);
  });

  it('tırnak içeren dize komutu reddeder ve argv önerir', async () => {
    const result = await dispatch(call('run_command', { command: 'grep "iki kelime" src' }));

    assert.equal(result.ok, false);
    assert.match(result.ok ? '' : result.error, /tırnak kullanılamaz/);
  });
});

describe('dispatch — sözleşme', () => {
  it('hiçbir girdi exception fırlatmaz', async () => {
    const inputs = [
      call('', {}),
      call('read_file', 'null'),
      call('write_file', { path: 'x' }),
      call('run_command', { command: [''] }),
      call('list_dir', '[]'),
    ];

    for (const input of inputs) {
      const result = await dispatch(input);
      assert.equal(typeof result.ok, 'boolean');
      assert.ok(result.ok ? typeof result.content === 'string' : typeof result.error === 'string');
    }
  });
});
