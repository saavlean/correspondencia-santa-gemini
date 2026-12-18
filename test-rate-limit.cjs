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
let now = Date.now();
class TestDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
}
let calls = 0;
let writes = 0;
const response = { saludo: 'Hola', cuerpo: 'Respuesta simulada', despedida: 'Santa', posdata: 'Felices fiestas' };
function load(relativePath, imports) {
    const source = fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');
    const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    vm.runInNewContext(js, {
        exports: mod.exports, module: mod, Date: TestDate, TextDecoder, Buffer,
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
const valid = { nombre: 'Prueba', ciudad: 'Bahia Blanca', carta: 'Carta de prueba', guardarCarta: false };
function post() {
    return route.POST(new NextRequest(origin + '/api/carta', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
        body: JSON.stringify(valid),
    }));
}
(async () => {
    for (let i = 1; i <= 5; i++) {
        const res = await post();
        assert.equal(res.status, 201);
        assert.equal(res.headers.get('cache-control'), 'no-store');
        assert.equal(res.headers.get('set-cookie'), null);
        assert.equal(calls, i);
        console.log(`Solicitud ${i}: HTTP ${res.status} PASS`);
    }
    const blocked = await post();
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get('Retry-After'), '60');
    assert.equal(blocked.headers.get('cache-control'), 'no-store');
    assert.equal(calls, 5);
    console.log('Solicitud 6: HTTP 429, Retry-After: 60 PASS');
    now += 59_000;
    const near = await post();
    assert.equal(near.status, 429);
    assert.equal(near.headers.get('Retry-After'), '1');
    assert.equal(calls, 5);
    console.log('Segundo 59: HTTP 429, Retry-After: 1 PASS');
    now += 1000;
    const reset = await post();
    assert.equal(reset.status, 201);
    assert.equal(calls, 6);
    console.log('Segundo 60: ventana restablecida, HTTP 201 PASS');
    assert.equal(writes, 0);
    console.log('Sin consentimiento: cero escrituras PASS');
    console.log('PASS: 9 controles; cero llamadas reales a Gemini o Firestore.');
})().catch(err => { console.error(err); process.exitCode = 1; });
