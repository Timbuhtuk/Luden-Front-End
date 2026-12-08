import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

function load(file, imports = {}) {
    const module = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync(new URL(file, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    new Function('require', 'exports', 'module', code)(name => {
        if (!(name in imports)) throw new Error(`Unexpected import: ${name}`);
        return imports[name];
    }, module.exports, module);
    return module.exports;
}

const urls = load('../src/shared/config/api-url.ts');
const params = load('../src/shared/api/params-utils.ts');
const { rtkBaseQuery } = load('../src/shared/api/rtkBaseQuery.ts', {
    '@shared/config': { API_BASE_URL: 'http://127.0.0.1:5195/api' },
    '@shared/config/api-url': urls,
    './params-utils': params,
});
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
function storage() {
    const values = new Map([['authToken', 'unit-test-token']]);
    return { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}
function request(args, controller = new AbortController()) {
    globalThis.localStorage = storage();
    globalThis.sessionStorage = storage();
    return rtkBaseQuery(args, { signal: controller.signal }, {});
}
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

test('API base supports localhost and consistent trailing slashes, rejects credential URLs', () => {
    assert.equal(urls.normalizeApiBase('http://127.0.0.1:5195/api/'), 'http://127.0.0.1:5195/api');
    assert.equal(urls.normalizeApiBase('/api/'), '/api');
    assert.equal(urls.getApiRequestUrl('/api/', '/Product'), '/api/Product');
    assert.throws(() => urls.normalizeApiBase('https://user:secret@example.test/api'));
    assert.throws(() => urls.normalizeApiBase('javascript:alert(1)'));
    assert.equal(urls.getApiAddressSpace('http://127.0.0.1:5195/api'), 'loopback');
    assert.equal(urls.getApiAddressSpace('http://localhost:5195/api'), 'loopback');
    assert.equal(urls.getApiAddressSpace('https://example.test/api'), undefined);
    assert.equal(urls.getApiAddressSpace('https://127.example.test/api'), undefined);
    assert.equal(urls.getApiAddressSpace('/api'), undefined);
});
test('empty-list envelope and null JSON keep their actual successful meaning', async () => {
    globalThis.fetch = async () => json({ success: true, data: 'empty list' });
    assert.deepEqual((await request({ url: '/Favorite' })).data, []);
    globalThis.fetch = async () => json(null);
    assert.equal((await request({ url: '/Product/99' })).data, null);
});
test('public catalog omits bearer token and preserves a Headers instance', async () => {
    globalThis.fetch = async (url, options) => {
        assert.equal(url, 'http://127.0.0.1:5195/api/Product?search=silk+song');
        assert.equal(options.headers.get('Authorization'), null);
        assert.equal(options.headers.get('Accept'), 'application/json');
        assert.equal(options.targetAddressSpace, 'loopback');
        return json([]);
    };
    assert.deepEqual((await request({ url: '/Product', withAuth: false, params: { search: 'silk song' }, headers: new Headers({ Accept: 'application/json' }) })).data, []);
});
test('FormData stays multipart without a manually supplied content boundary', async () => {
    const form = new FormData(); form.append('Username', 'Local Tester');
    globalThis.fetch = async (_url, options) => {
        assert.equal(options.body, form);
        assert.equal(options.headers.get('Content-Type'), null);
        assert.equal(options.headers.get('Authorization'), 'Bearer unit-test-token');
        return json({ username: 'Local Tester' });
    };
    assert.ok((await request({ url: '/User/update', method: 'PUT', body: form, headers: { 'Content-Type': 'application/json' } })).data);
});
test('401 invalidates protected credentials but a rejected login does not clear another session', async () => {
    globalThis.fetch = async () => json({ message: 'Invalid login' }, 401);
    await request({ url: '/User/profile' });
    assert.equal(localStorage.getItem('authToken'), null);
    assert.equal(sessionStorage.getItem('authToken'), null);
    await request({ url: '/Authorization/login', method: 'POST', withAuth: false });
    assert.equal(localStorage.getItem('authToken'), 'unit-test-token');
});
test('problem+json validation errors are preserved, not reported as network failures', async () => {
    globalThis.fetch = async () => new Response(JSON.stringify({ title: 'Validation failed', errors: { Price: ['Price must be positive.'] } }), { status: 400, headers: { 'Content-Type': 'application/problem+json' } });
    const result = await request({ url: '/Product', method: 'POST', body: {} });
    assert.equal(result.error.status, 400);
    assert.equal(result.error.data.message, 'Validation failed');
    assert.deepEqual(result.error.data.errors, ['Price must be positive.']);
});
test('cart conflicts keep the server reason code', async () => {
    for (const code of ['already_owned', 'currency_conflict']) {
        globalThis.fetch = async () => new Response(JSON.stringify({ error: { code, message: 'Cart conflict.' } }), {
            status: 409, headers: { 'Content-Type': 'application/json' },
        });
        const result = await request({ url: '/cart/items', method: 'POST', body: { game_id: 'test-game' } });
        assert.equal(result.error.status, 409);
        assert.equal(result.error.data.code, code);
        assert.equal(result.error.data.message, 'Cart conflict.');
    }
});
test('image endpoint returns a Blob and delete 204 returns null', async () => {
    globalThis.fetch = async () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png' } });
    const result = await request({ url: '/blob/1', withAuth: false });
    assert.ok(result.data instanceof Blob);
    assert.deepEqual([...new Uint8Array(await result.data.arrayBuffer())], [1, 2, 3]);
    globalThis.fetch = async () => new Response(null, { status: 204 });
    assert.equal((await request({ url: '/Favorite/1', method: 'DELETE' })).data, null);
});
test('HTML fallback and malformed JSON cannot masquerade as API success', async () => {
    globalThis.fetch = async () => new Response('<!doctype html><html>SPA</html>', { headers: { 'Content-Type': 'text/html' } });
    assert.ok((await request({ url: '/Product' })).error);
    globalThis.fetch = async () => new Response('{bad json', { headers: { 'Content-Type': 'application/json' } });
    assert.ok((await request({ url: '/Product' })).error);
});
test('RTK cancellation aborts fetch and prevents retries', async () => {
    let calls = 0;
    globalThis.fetch = (_url, options) => new Promise((_resolve, reject) => {
        calls++;
        options.signal.addEventListener('abort', () => reject(new Error('aborted')));
    });
    const controller = new AbortController();
    const pending = request({ url: '/Product', retries: 2 }, controller);
    controller.abort();
    const result = await pending;
    assert.equal(calls, 1);
    assert.equal(result.error.data.message, 'Request cancelled.');
});
test('timed-out request reports a server timeout', async () => {
    globalThis.fetch = (_url, options) => new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(new Error('aborted'))));
    const result = await request({ url: '/Product', timeoutMs: 5 });
    assert.equal(result.error.data.message, 'The server did not respond in time.');
});
