/* eslint-disable @typescript-eslint/no-require-imports -- Isolated CommonJS test. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const { NextRequest, NextResponse } = require('next/server');
const crypto = require('node:crypto');
const rows = new Map();
let seq = 0, reads = 0, clients = 0, failRead = false, failCommit = false, failAfterCommit = false;
class Timestamp {
  constructor(ms) { this.ms = ms; }
  toDate() { return new Date(this.ms); }
}
const stamp = Symbol('serverTimestamp');
class Query {
  constructor(owner, order, max, fields) { Object.assign(this, { owner, order, max, fields }); }
  where(field, op, owner) { assert.equal(field, 'userId'); assert.equal(op, '=='); return new Query(owner, this.order, this.max, this.fields); }
  orderBy(field, dir) { assert.equal(field, 'createdAt'); assert.equal(dir, 'desc'); return new Query(this.owner, dir, this.max, this.fields); }
  limit(max) { return new Query(this.owner, this.order, max, this.fields); }
  select(...fields) { return new Query(this.owner, this.order, this.max, fields); }
  async add(data) {
    assert.equal(data.createdAt, stamp);
    const id = `doc-${++seq}`;
    rows.set(id, { ...data, createdAt: new Timestamp(1700000000000 + seq) });
    return { id };
  }
  async get() {
    reads++;
    if (failRead) throw new Error('simulated read failure');
    assert.ok(this.owner, 'Query must filter owner');
    let selected = [...rows].filter(([, d]) => d.userId === this.owner);
    if (this.order) selected.sort((a, b) => b[1].createdAt.ms - a[1].createdAt.ms);
    const docs = selected.slice(0, this.max).map(([id, d]) => ({ id, ref: id, data: () => this.fields ? Object.fromEntries(this.fields.map(k => [k, d[k]])) : d }));
    return { docs, size: docs.length, empty: docs.length === 0 };
  }
}
class Firestore {
  constructor(options) { clients++; assert.equal(options.projectId, 'test-only'); }
  collection(name) { assert.equal(name, 'cartas'); return new Query(); }
  batch() {
    const ids = [];
    return { delete(id) { ids.push(id); }, async commit() {
      if (failCommit) throw new Error('simulated commit failure');
      assert.ok(ids.length <= 100);
      for (const id of ids) rows.delete(id);
      if (failAfterCommit) failRead = true;
    } };
  }
}
function load(file, imports) {
  const source = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(js, { exports: mod.exports, module: mod, Buffer, Date, console,
    process: { env: { NODE_ENV: 'development', GOOGLE_CLOUD_PROJECT: 'test-only' } },
    require(name) { if (Object.hasOwn(imports, name)) return imports[name]; throw new Error('Blocked import: ' + name); }
  }, { filename: file });
  return mod.exports;
}
const session = load('src/lib/session.ts', { 'node:crypto': crypto });
const db = load('src/lib/firestore.ts', { '@google-cloud/firestore': { Firestore, Timestamp, FieldValue: { serverTimestamp: () => stamp } } });
const imports = { 'next/server': { NextResponse }, '@/lib/session': session, '@/lib/firestore': db };
const get = load('src/app/api/cartas/route.ts', imports).GET;
const del = load('src/app/api/cartas/borrar/route.ts', imports).DELETE;
const origin = 'http://localhost:3000';
const tokenA = session.generateSessionToken(), tokenB = session.generateSessionToken();
const a = session.deriveUserId(tokenA), b = session.deriveUserId(tokenB);
const data = { nombre: 'Ficticio', ciudad: 'Ciudad', carta: 'Texto privado', respuesta: { saludo: 'Hola', cuerpo: 'Respuesta', despedida: 'Santa', posdata: 'Saludos', extra: 'No exponer' } };
function req(method, token, requestOrigin = origin) {
  const headers = {};
  if (token) headers.Cookie = 'santa-session=' + token;
  if (requestOrigin) headers.Origin = requestOrigin;
  return new NextRequest(origin + '/api/cartas' + (method === 'DELETE' ? '/borrar' : ''), { method, headers });
}
async function check(response, status) {
  assert.equal(response.status, status);
  assert.match(response.headers.get('cache-control') || '', /no-store/);
  return response.json();
}
async function save(owner) { assert.equal((await db.guardarCarta(owner, true, data)).success, true); }
(async () => {
  assert.deepEqual(await check(await get(req('GET')), 200), { cartas: [] });
  assert.deepEqual(await check(await get(req('GET', 'invalid')), 200), { cartas: [] });
  assert.equal(reads, 0); assert.equal(clients, 0);
  assert.equal((await db.guardarCarta(a, false, data)).success, false);
  assert.equal(clients, 0);
  console.log('Sin sesion o consentimiento: cero accesos PASS');
  await save(a); await save(b);
  const stored = [...rows.values()][0];
  assert.equal(stored.carta, data.carta); assert.equal(stored.nombre, data.nombre); assert.equal(stored.ciudad, data.ciudad);
  assert.equal(stored.userId, a); assert.equal(stored.consentimiento, true); assert.equal(stored.respuesta.extra, undefined);
  assert.equal(Object.hasOwn(stored, 'edad'), false); assert.ok(stored.createdAt instanceof Timestamp);
  console.log('Documento completo y timestamp PASS');
  for (let i = 0; i < 104; i++) await save(a);
  const history = await check(await get(req('GET', tokenA)), 200);
  assert.equal(history.cartas.length, 20); assert.equal(history.cartas[0].id, 'doc-106');
  assert.equal(history.cartas[19].id, 'doc-87');
  assert.deepEqual(Object.keys(history.cartas[0]).sort(), ['createdAt','ciudad','id','nombre','respuesta'].sort());
  assert.equal(history.cartas[0].respuesta.extra, undefined);
  assert.equal((await check(await get(req('GET', tokenB)), 200)).cartas[0].id, 'doc-2');
  console.log('Historial privado, limite 20, orden y proyeccion PASS');
  failRead = true; await check(await get(req('GET', tokenA)), 503); failRead = false;
  console.log('Fallo de lectura: HTTP 503 PASS');
  const before = rows.size;
  await check(await del(req('DELETE', tokenA, 'https://external.example')), 403);
  await check(await del(req('DELETE', tokenA, null)), 403);
  await check(await del(req('DELETE')), 401); assert.equal(rows.size, before);
  console.log('DELETE sin origen o sesion valida: sin borrado PASS');
  failCommit = true;
  let result = await check(await del(req('DELETE', tokenA)), 503);
  assert.equal(result.borradas, 0); assert.equal(result.parcial, true); assert.equal(rows.size, before); failCommit = false;
  console.log('Fallo de commit: no simular exito PASS');
  let response = await del(req('DELETE', tokenA)); result = await check(response, 200);
  assert.equal(result.ok, false); assert.equal(result.borradas, 100); assert.equal(result.parcial, true); assert.equal(response.headers.get('set-cookie'), null);
  assert.equal(rows.size, 6);
  console.log('Borrado acotado a 100: parcial y cookie conservada PASS');
  failAfterCommit = true; result = await check(await del(req('DELETE', tokenA)), 503);
  assert.equal(result.borradas, 5); assert.equal(result.parcial, true); failAfterCommit = false; failRead = false;
  console.log('Fallo posterior al commit: recuento conservado PASS');
  result = await check(await del(req('DELETE', tokenA)), 200);
  assert.equal(result.ok, true); assert.equal(result.borradas, 0); assert.equal(result.parcial, false);
  assert.deepEqual(await check(await get(req('GET', tokenA)), 200), { cartas: [] });
  assert.equal(rows.size, 1); assert.equal(rows.get('doc-2').userId, b);
  console.log('Reintento idempotente y otro propietario intacto PASS');
  console.log('PASS: 9 grupos; SDK Firestore simulado, cero llamadas cloud.');
})().catch(err => { console.error(err); process.exitCode = 1; });
