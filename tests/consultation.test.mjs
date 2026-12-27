import assert from 'node:assert/strict';
import { test, beforeEach, afterEach } from 'node:test';
import { POST } from '../src/app/api/consultation/route.ts';

const names = ['LLM_MODE', 'LLM_BASE_URL', 'LLM_MODEL', 'LLM_API_KEY', 'LLM_EXTRA_JSON'];
const original = Object.fromEntries(names.map(name => [name, process.env[name]]));
beforeEach(() => names.forEach(name => delete process.env[name]));
afterEach(() => names.forEach(name => {
  if (original[name] === undefined) delete process.env[name];
  else process.env[name] = original[name];
}));
const valid = { messages: [], symptomDescription: '测试用虚构症状', existingFields: {} };
function request(input = valid) {
  return new Request('http://127.0.0.1/api/consultation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}
function configure() {
  Object.assign(process.env, { LLM_MODE: 'api', LLM_BASE_URL: 'https://example.com/v1/',
    LLM_MODEL: 'test-model', LLM_API_KEY: 'fake-not-real-key', LLM_EXTRA_JSON: '{"thinking":{"type":"disabled"}}' });
}
test('demo works without any external call', async t => {
  t.mock.method(globalThis, 'fetch', async () => { throw Error('must not be called'); });
  const response = await POST(request());
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.match(body, /本地演示/);
  assert.match(body, /\[DONE\]/);
});
test('malformed payload, client system prompt and oversized input are refused', async () => {
  assert.equal((await POST(request({}))).status, 400);
  assert.equal((await POST(request({ ...valid, messages: [{ role:'system', content:'bad' }] }))).status, 400);
  assert.equal((await POST(request({ ...valid, symptomDescription: 'x'.repeat(40000) }))).status, 413);
});
test('API mode needs valid configuration', async () => {
  process.env.LLM_MODE = 'api';
  assert.equal((await POST(request())).status, 503);
  configure();
  process.env.LLM_BASE_URL = 'http://not-local.example';
  assert.equal((await POST(request())).status, 503);
});
test('compatible API request and arbitrarily fragmented Chinese SSE', async t => {
  configure();
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(String(url), 'https://example.com/v1/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer fake-not-real-key');
    const payload = JSON.parse(options.body);
    assert.equal(payload.model, 'test-model');
    assert.equal(payload.stream, true);
    assert.equal(payload.messages[0].role, 'system');
    assert.equal(payload.thinking.type, 'disabled');
    const bytes = new TextEncoder().encode('data: {"choices":[{"delta":{"reasoning_content":"hidden"}}]}\r\n\r\ndata: {"choices":[{"delta":{"content":"您好，请补充时间。"}}]}\r\n\r\ndata: [DONE]\n\n');
    return new Response(new ReadableStream({ start(controller) {
      for (let i=0; i<bytes.length; i+=2) controller.enqueue(bytes.slice(i,i+2));
      controller.close();
    }}));
  });
  const response = await POST(request());
  assert.equal(response.status, 200);
  const body = await response.text();
  assert.match(body, /您好，请补充时间。/);
  assert.doesNotMatch(body, /hidden|fake-not-real-key/);
  assert.match(body, /\[DONE\]/);
});
test('upstream HTTP failure returns safe error', async t => {
  configure();
  t.mock.method(globalThis, 'fetch', async () => new Response('private provider message', {status: 401}));
  const response = await POST(request());
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /private provider message/);
});
test('empty model stream returns error instead of an empty success', async t => {
  configure();
  t.mock.method(globalThis, 'fetch', async () => new Response('data: [DONE]\n\n'));
  const response = await POST(request());
  assert.match(await response.text(), /"error"/);
});
