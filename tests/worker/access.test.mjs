import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../backend/chat/src/index.ts';

const ORIGIN = 'https://villasamps.github.io';
const CODE = 'unit-test-access-code';
const POST_ROUTES = ['/api/chat', '/api/identify-list', '/api/analyze-prints', '/api/match-prints'];
const env = (over = {}) => ({
  ALLOWED_ORIGIN: ORIGIN,
  AI: { run: async () => ({ response: 'ok' }) },
  CHAT_LIMITER: { limit: async () => ({ success: true }) },
  ...over
});
const post = (path, headers = {}) => new Request('https://worker.test' + path, {
  method: 'POST', headers: { Origin: ORIGIN, 'content-type': 'application/json', ...headers },
  body: JSON.stringify({ messages: [{ role: 'user', content: 'oi' }] })
});

test('com código configurado, toda rota POST recusa pedido sem código ou com código errado', async () => {
  let inferences = 0;
  const locked = env({ CHAT_BEARER_TOKEN: CODE, AI: { run: async () => { inferences++; return { response: 'ok' }; } } });
  for (const path of POST_ROUTES) {
    for (const headers of [{}, { authorization: 'Bearer errado' }, { authorization: CODE }]) {
      const response = await worker.fetch(post(path, headers), locked);
      assert.equal(response.status, 401, path);
      assert.equal(response.headers.get('access-control-allow-origin'), ORIGIN);
    }
  }
  assert.equal(inferences, 0);
});

test('código correto libera o acesso', async () => {
  const response = await worker.fetch(post('/api/chat', { authorization: 'Bearer ' + CODE }), env({ CHAT_BEARER_TOKEN: CODE }));
  assert.equal(response.status, 200);
});

test('tentativas de código passam pelo limite antes da comparação', async () => {
  const locked = env({ CHAT_BEARER_TOKEN: CODE, CHAT_LIMITER: { limit: async ({ key }) => ({ success: !key.startsWith('auth:') }) } });
  assert.equal((await worker.fetch(post('/api/chat', { authorization: 'Bearer ' + CODE }), locked)).status, 429);
});

test('sem código configurado, o comportamento atual é mantido e /health informa isso', async () => {
  assert.equal((await worker.fetch(post('/api/chat'), env())).status, 200);
  const health = await (await worker.fetch(new Request('https://worker.test/health'), env())).json();
  assert.equal(health.accessCodeRequired, false);
});

test('falha inesperada devolve JSON com CORS, sem expor a mensagem interna', async () => {
  const broken = env({ CHAT_LIMITER: { limit: async () => { throw new Error('detalhe interno'); } } });
  const response = await worker.fetch(post('/api/chat'), broken);
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('access-control-allow-origin'), ORIGIN);
  assert.doesNotMatch(await response.text(), /detalhe interno/);
});
