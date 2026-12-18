/* eslint-disable @typescript-eslint/no-require-imports -- Prueba aislada CommonJS. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const localRequire = createRequire(path.join(process.cwd(), 'package.json'));
const ts = localRequire('typescript');
const { NextRequest, NextResponse } = localRequire('next/server');
const crypto = require('node:crypto');
const origin = 'http://localhost:3000';
const calls = [];
const writes = [];
let failWrite = false;
function load(file, imports, env = 'development') {
  const source = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(js, {
    exports: mod.exports, module: mod, Date, TextDecoder, Buffer,
    process: { env: { NODE_ENV: env } },
    require(name) {
      if (Object.hasOwn(imports, name)) return imports[name];
      throw new Error('Importacion no permitida: ' + name);
    },
  }, { filename: file });
  return mod.exports;
}
const session = load('src/lib/session.ts', { 'node:crypto': crypto });
const prodSession = load('src/lib/session.ts', { 'node:crypto': crypto }, 'production');
function freshApi() {
  return load('src/app/api/carta/route.ts', {
    'next/server': { NextResponse }, 'node:crypto': crypto, '@/lib/session': session,
    '@/lib/santa': { generarRespuesta: async input => {
      calls.push(input);
      return { saludo: `Hola ${input.nombre}`, cuerpo: 'Respuesta simulada', despedida: 'Santa', posdata: 'Felices fiestas' };
    } },
    '@/lib/firestore': { guardarCarta: async (owner, consent, data) => {
      writes.push({ owner, consent, data });
      return failWrite ? { success: false, error: 'firestore_error' } : { success: true, docId: `doc-${writes.length}` };
    } },
  });
}
let api = freshApi();
const base = { nombre: 'Persona ficticia A', ciudad: 'Ciudad ficticia', carta: 'Carta ficticia A' };
function post(data, cookie) {
  const headers = { 'Content-Type': 'application/json', Origin: origin };
  if (cookie) headers.Cookie = cookie;
  return api.POST(new NextRequest(origin + '/api/carta', { method: 'POST', headers, body: JSON.stringify(data) }));
}
const noStore = res => assert.match(res.headers.get('Cache-Control') || '', /\bno-store\b/i);
async function emptyHistory() {
  const res = await api.GET();
  assert.equal(res.status, 200);
  noStore(res);
  assert.deepEqual(await res.json(), { cartas: [] });
}
async function accepted(data, cookie) {
  const before = calls.length;
  const res = await post(data, cookie);
  assert.equal(res.status, 201);
  noStore(res);
  const body = await res.json();
  assert.equal(calls.length, before + 1);
  assert.equal(calls[before].edad, data.edad);
  assert.equal(body.ok, true);
  assert.equal(body.publicada, false);
  assert.equal(body.postal.nombre, data.nombre);
  assert.equal(body.cartaReciente.nombre, data.nombre);
  assert.equal(body.cartaReciente.carta, data.carta);
  assert.equal(body.postal.id, body.cartaReciente.id);
  assert.equal(Object.hasOwn(body.postal, 'edad'), false);
  assert.equal(Object.hasOwn(body.cartaReciente, 'edad'), false);
  return { body, res };
}
(async () => {
  await emptyHistory();
  console.log('SEC-03 GET inicial: historial vacio PASS');
  const { body: a } = await accepted({ ...base, publicar: true, edad: 9 });
  await emptyHistory();
  const { body: b } = await accepted({ ...base, nombre: 'Persona ficticia B', carta: 'Carta ficticia B', publicar: true });
  assert.notEqual(a.postal.id, b.postal.id);
  assert.equal(JSON.stringify(b).includes(base.nombre), false);
  assert.equal(JSON.stringify(b).includes(base.carta), false);
  await emptyHistory();
  console.log('SEC-04 Publicacion forzada: sin historial compartido PASS');
  const before = calls.length;
  for (const edad of [0, -1, 121, 9.5, '9', null, true, {}, []]) {
    const res = await post({ ...base, edad });
    assert.equal(res.status, 400, `Edad invalida: ${JSON.stringify(edad)}`);
    noStore(res);
  }
  assert.equal(calls.length, before);
  console.log('SEC-05 Nueve edades invalidas: HTTP 400, sin invocaciones PASS');
  await accepted({ ...base, edad: 1 });
  await accepted({ ...base, edad: 120 });
  console.log('SEC-06 Edades validas 1, 9 y 120: HTTP 201 PASS');
  assert.equal(calls[1].edad, undefined);
  console.log('SEC-07 Edad ausente: HTTP 201 PASS');
  await emptyHistory();
  assert.equal(calls.length, 4);
  assert.equal(writes.length, 0);
  console.log('SEC-08 Cache-Control no-store y ausencia de escrituras PASS');

  // Fresh instance to keep independent tests below the global rate limit.
  api = freshApi();
  const { body: no, res: noRes } = await accepted({ ...base, guardarCarta: 'true' });
  assert.equal(no.guardada, false);
  assert.equal(noRes.headers.get('set-cookie'), null);
  assert.equal(writes.length, 0);
  console.log('Consentimiento no booleano: sin escritura ni cookie PASS');
  const { body: saved, res } = await accepted({ ...base, guardarCarta: true, edad: 9, userId: 'fake-owner' });
  assert.equal(saved.guardada, true);
  assert.equal(saved.firestoreError, false);
  const header = res.headers.get('set-cookie') || '';
  assert.match(header, /^santa-session=[A-Za-z0-9_-]{43}(?:;|$)/);
  assert.match(header, /;\s*HttpOnly(?:;|$)/i);
  assert.match(header, /;\s*SameSite=Lax(?:;|$)/i);
  assert.match(header, /;\s*Path=\/(?:;|$)/i);
  assert.doesNotMatch(header, /;\s*(Domain=|Secure(?:;|$))/i);
  const cookie = header.split(';')[0];
  const token = cookie.split('=')[1];
  const owner = crypto.createHash('sha256').update(Buffer.from(token, 'base64url')).digest('hex');
  assert.equal(writes.length, 1);
  assert.equal(writes[0].owner, owner);
  assert.equal(writes[0].consent, true);
  assert.equal(writes[0].data.carta, base.carta);
  assert.equal(writes[0].data.nombre, base.nombre);
  assert.equal(writes[0].data.ciudad, base.ciudad);
  assert.equal(writes[0].data.respuesta.saludo, `Hola ${base.nombre}`);
  assert.equal(Object.hasOwn(writes[0].data, 'edad'), false);
  assert.equal(JSON.stringify(saved).includes(owner), false);
  assert.equal(JSON.stringify(saved).includes(token), false);
  assert.equal(saved.postal.id, 'doc-1');
  console.log('Consentimiento explicito: escritura simulada, cookie y hash de propietario PASS');
  const { res: reused } = await accepted({ ...base, guardarCarta: true }, cookie);
  assert.equal(reused.headers.get('set-cookie'), null);
  assert.equal(writes[1].owner, owner);
  const { res: other } = await accepted({ ...base, guardarCarta: true });
  assert.notEqual(writes[2].owner, owner);
  assert.notEqual(other.headers.get('set-cookie'), header);
  console.log('Reutilizacion de sesion y propietarios distintos PASS');
  failWrite = true;
  const { body: failed } = await accepted({ ...base, guardarCarta: true }, cookie);
  assert.equal(failed.guardada, false);
  assert.equal(failed.firestoreError, true);
  assert.equal(typeof failed.firestoreErrorMessage, 'string');
  assert.ok(failed.postal.respuesta);
  console.log('Fallo de persistencia: postal disponible y aviso correcto PASS');

  const prodResponse = NextResponse.json({ ok: true });
  prodSession.setSessionCookie(prodResponse, token);
  const prodCookie = prodResponse.headers.get('set-cookie') || '';
  assert.match(prodCookie, /^__Host-santa-session=/);
  assert.match(prodCookie, /;\s*Secure(?:;|$)/i);
  assert.match(prodCookie, /;\s*HttpOnly(?:;|$)/i);
  assert.match(prodCookie, /;\s*SameSite=Lax(?:;|$)/i);
  assert.match(prodCookie, /;\s*Path=\/(?:;|$)/i);
  assert.doesNotMatch(prodCookie, /;\s*Domain=/i);
  assert.equal(prodSession.readSessionToken(new NextRequest('https://example.invalid', { headers: { Cookie: cookie } })), null);
  assert.equal(session.readSessionToken(new NextRequest(origin, { headers: { Cookie: prodCookie.split(';')[0] } })), null);
  assert.equal(session.deriveUserId(token + '='), null);
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const noncanonical = token.slice(0, -1) + alphabet[alphabet.indexOf(token.at(-1)) + 1];
  assert.equal(session.deriveUserId(noncanonical), null);
  console.log('Cookies por entorno y formato canonico del token PASS');
  console.log('PASS: 11 grupos de privacidad; cero llamadas reales a Gemini o Firestore.');
})().catch(err => { console.error(err); process.exitCode = 1; });
