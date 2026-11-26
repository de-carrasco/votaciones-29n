import preguntasData from '../data/preguntas.json';
import eleccionData from '../data/eleccion.json';
import candidaturasData from '../data/candidaturas.json';
import type { Area, Partido, Posicion, Pregunta, Provincia } from './types';

const files = import.meta.glob<Partido>('../data/partidos/*.json', { eager: true, import: 'default' });

export const preguntas = preguntasData.preguntas as Pregunta[];
export const areas = preguntasData.areas as Area[];
export const ejes = preguntasData.ejes;
export const escala = preguntasData.escala;
export const eleccion = eleccionData;
export const provincias = candidaturasData.provincias as Provincia[];
export const fuenteCandidaturas = candidaturasData.fuente;

const raw: Partido[] = Object.values(files);
const bySlug = Object.fromEntries(raw.map((p) => [p.slug, p])) as Record<string, Partido>;

/** Resolve coalition positions (mean of member parties) so every party has `posiciones`. */
for (const p of raw) {
  if (!p.posicionesDe?.length) continue;
  const out: Record<string, Posicion> = {};
  for (const q of preguntas) {
    const vs = p.posicionesDe.map((s) => bySlug[s]?.posiciones[q.id]).filter((v): v is number => typeof v === 'number');
    out[q.id] = vs.length ? Math.round((vs.reduce((a, b) => a + b, 0) / vs.length) * 2) / 2 : null;
  }
  p.posiciones = out;
}

/** Provinces where each party runs (by slug). */
export const provinciasDe: Record<string, Provincia[]> = {};
for (const pr of provincias) for (const l of pr.listas) (provinciasDe[l.partido] ??= []).push(pr);

export const conDatos = (p: Partido) => p.confianza !== 'sin-datos';
const nProv = (p: Partido) => provinciasDe[p.slug]?.length ?? 0;

/** Sorted: parties with data first, then by number of provinces, then name. */
export const partidos: Partido[] = raw
  .filter((p) => nProv(p) > 0)
  .sort((a, b) => Number(conDatos(b)) - Number(conDatos(a)) || nProv(b) - nProv(a) || a.nombre.localeCompare(b.nombre, 'es'));
export const partidoPorSlug = bySlug;
export const totalCandidaturas = provincias.reduce((n, p) => n + p.listas.length, 0);
