// Validates the data "database" in src/data before building.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../src/data/', import.meta.url).pathname;
const load = (f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));
const errors = [];
const { preguntas, areas, ejes } = load('preguntas.json');
const qids = new Set(preguntas.map((q) => q.id));
const areaIds = new Set(areas.map((a) => a.id));

if (qids.size !== preguntas.length) errors.push('duplicate question ids');
for (const q of preguntas) {
  if (!areaIds.has(q.area)) errors.push(`${q.id}: unknown area ${q.area}`);
  if (q.eje !== null && !(q.eje in ejes)) errors.push(`${q.id}: unknown axis ${q.eje}`);
  if (![1, -1].includes(q.signo)) errors.push(`${q.id}: signo must be 1 or -1`);
  for (const f of ['explicacion', 'afavor', 'encontra']) if (!q[f]) errors.push(`${q.id}: missing ${f}`);
}

const partidos = {};
for (const f of readdirSync(join(dir, 'partidos'))) {
  const p = load(join('partidos', f));
  if (`${p.slug}.json` !== f) errors.push(`${f}: slug ${p.slug} does not match file name`);
  partidos[p.slug] = p;
  for (const [k, v] of Object.entries(p.posiciones)) {
    if (!qids.has(k)) errors.push(`${p.slug}: unknown question ${k}`);
    if (v !== null && !(Number.isInteger(v) && v >= -2 && v <= 2)) errors.push(`${p.slug}.${k}: invalid value ${v}`);
  }
  if (p.confianza !== 'sin-datos' && !p.posicionesDe) {
    const missing = [...qids].filter((id) => !(id in p.posiciones));
    if (missing.length) errors.push(`${p.slug}: missing positions ${missing.join(',')} (use null if unknown)`);
  }
  for (const a of Object.keys(p.areas)) if (!areaIds.has(a)) errors.push(`${p.slug}: unknown area ${a}`);
}
const cand = load('candidaturas.json');
if (cand.provincias.length !== 52) errors.push(`expected 52 provinces, got ${cand.provincias.length}`);
const running = new Set();
for (const pr of cand.provincias) for (const l of pr.listas) {
  if (!partidos[l.partido]) errors.push(`${pr.nombre}: unknown party ${l.partido}`);
  running.add(l.partido);
}
for (const s of Object.keys(partidos)) if (!running.has(s)) errors.push(`${s}: does not run in any province`);
for (const p of Object.values(partidos)) {
  if (!['estatal', 'autonomico'].includes(p.ambito)) errors.push(`${p.slug}: invalid ambito ${p.ambito}`);
  for (const s of p.posicionesDe ?? []) if (!partidos[s]) errors.push(`${p.slug}: posicionesDe unknown ${s}`);
}
if (errors.length) { console.error('Data validation failed:\n - ' + errors.join('\n - ')); process.exit(1); }
console.log(`Data OK: ${preguntas.length} preguntas, ${Object.keys(partidos).length} partidos, ${cand.provincias.length} provincias.`);
