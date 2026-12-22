import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../../', import.meta.url);

test('a raiz tem a configuração única do Worker, usada pela integração Git da Cloudflare', () => {
  const config = fs.readFileSync(new URL('wrangler.toml', root), 'utf8');
  assert.match(config, /^name = "trader-no-live"$/m);
  const main = config.match(/^main = "(.+)"$/m)[1];
  assert.ok(fs.existsSync(new URL(main, root)));
  assert.match(config, /^\[ai\]$/m);
  assert.equal(fs.existsSync(new URL('backend/chat/wrangler.toml', root)), false);
});
