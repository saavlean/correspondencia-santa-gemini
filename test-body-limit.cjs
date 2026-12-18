/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS isolated test loader. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const localRequire = createRequire(path.join(process.cwd(), 'package.json'));
const ts = localRequire('typescript');
const { NextRequest, NextResponse } = localRequire('next/server');
const origin = 'http://localhost:3000';
let calls = 0;
let writes = 0;
const response = { saludo: 'Hola', cuerpo: 'Respuesta simulada', despedida: 'Santa', posdata: 'Felices fiestas' };
function load(relativePath, imports) {
    const source = fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');
    const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    vm.runInNewContext(js, {
        exports: mod.exports, module: mod, TextDecoder, Buffer,
        process: { env: { NODE_ENV: 'development' } },
        require(name) {
            if (Object.hasOwn(imports, name)) return imports[name];
            throw new Error('Importacion no permitida: ' + name);
        },
    }, { filename: relativePath });
    return mod.exports;
}
const crypto = require('node:crypto');
const session = load('src/lib/session.ts', { 'node:crypto': crypto });
const route = load('src/app/api/carta/route.ts', {
    'next/server': { NextResponse },
    'node:crypto': crypto,
    '@/lib/session': session,
    '@/lib/santa': { generarRespuesta: async () => { calls++; return response; } },
    '@/lib/firestore': { guardarCarta: async () => { writes++; throw new Error('Unexpected write'); } },
});
const valid = { nombre: 'Prueba', ciudad: 'Bahia Blanca', carta: 'Carta de prueba', publicar: false };
function post(body, length, requestOrigin = origin) {
    const headers = { 'Content-Type': 'application/json' };
    if (requestOrigin !== null) headers.Origin = requestOrigin;
    if (length !== undefined) headers['Content-Length'] = String(length);
    return route.POST(new NextRequest(origin + '/api/carta', { method: 'POST', headers, body }));
}
(async () => {
    const base = JSON.stringify({ ...valid, extra: '' });
    const exact = JSON.stringify({ ...valid, extra: 'a'.repeat(8192 - Buffer.byteLength(base)) });
    assert.equal(Buffer.byteLength(exact), 8192);
    const oversized = exact + ' ';
    const cases = [
        ['Content-Length superior al limite', JSON.stringify(valid), 8193, 413],
        ['8193 bytes sin Content-Length', oversized, undefined, 413],
        ['8193 bytes con Content-Length inferior', oversized, 100, 413],
        ['UTF-8 multibyte superior al limite', JSON.stringify({ ...valid, extra: 'é'.repeat(4200) }), undefined, 413],
        ['JSON invalido dentro del limite', '{', undefined, 400],
        ['Origin externo', JSON.stringify(valid), undefined, 403, 'https://example.invalid'],
        ['Origin ausente', JSON.stringify(valid), undefined, 403, null],
    ];
    for (const [label, body, length, expected, requestOrigin] of cases) {
        const res = await post(body, length, requestOrigin);
        assert.equal(res.status, expected, label);
        assert.equal(res.headers.get('cache-control'), 'no-store', label);
        assert.equal(calls, 0, label);
        assert.equal(writes, 0, label);
        console.log(`${label}: HTTP ${res.status} PASS`);
    }
    const accepted = await post(exact);
    assert.equal(accepted.status, 201);
    assert.equal(accepted.headers.get('cache-control'), 'no-store');
    const data = await accepted.json();
    assert.equal(data.guardada, false);
    assert.equal(data.firestoreError, false);
    assert.equal(accepted.headers.get('set-cookie'), null);
    assert.equal(calls, 1);
    assert.equal(writes, 0);
    console.log('8192 bytes exactos: HTTP 201 PASS');
    console.log('Sin consentimiento: cero escrituras y cero cookies nuevas PASS');
    console.log('PASS: 9 controles; cero llamadas reales a Gemini o Firestore.');
})().catch(err => { console.error(err); process.exitCode = 1; });
