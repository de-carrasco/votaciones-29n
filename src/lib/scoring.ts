import type { Eje, Partido, Posicion, Pregunta, Respuestas } from './types';

export interface Compass { eco: number | null; soc: number | null; terr: number | null }

/**
 * Position on each axis in [-1, 1]. For every question tied to an axis, the value
 * (-2..2) times the question sign moves the score towards that axis' positive pole
 * (eco+ = right, soc+ = conservative, terr+ = centralist).
 */
export function compass(preguntas: Pregunta[], valores: Record<string, Posicion | undefined>, pesos?: Record<string, number>): Compass {
  const acc: Record<Eje, { s: number; n: number }> = { eco: { s: 0, n: 0 }, soc: { s: 0, n: 0 }, terr: { s: 0, n: 0 } };
  for (const q of preguntas) {
    const v = valores[q.id];
    if (!q.eje || v === null || v === undefined) continue;
    const w = pesos?.[q.id] ?? 1;
    acc[q.eje].s += v * q.signo * w;
    acc[q.eje].n += 2 * w;
  }
  const f = (e: Eje) => (acc[e].n ? acc[e].s / acc[e].n : null);
  return { eco: f('eco'), soc: f('soc'), terr: f('terr') };
}

export function compassPartido(preguntas: Pregunta[], p: Partido): Compass {
  return compass(preguntas, p.posiciones);
}

export function compassUsuario(preguntas: Pregunta[], r: Respuestas): Compass {
  const vals: Record<string, Posicion> = {};
  for (const [k, a] of Object.entries(r)) vals[k] = a.v;
  return compass(preguntas, vals);
}

export interface Afinidad {
  score: number;      // 0..100 (shrunk towards 50 when coverage is low)
  raw: number;        // 0..100 plain agreement over shared questions
  cobertura: number;  // share (by weight) of your answers on which the party has a known position
  comunes: number;
  acuerdos: { id: string; d: number }[];
  desacuerdos: { id: string; d: number }[];
}

const COBERTURA_PLENA = 0.5;

/** Agreement per question = 1 - |user - party| / 4, weighted by importance. */
export function afinidad(preguntas: Pregunta[], r: Respuestas, posiciones: Record<string, Posicion | undefined>): Afinidad | null {
  let sw = 0, sa = 0, swAll = 0, n = 0;
  const detalle: { id: string; d: number }[] = [];
  for (const q of preguntas) {
    const a = r[q.id];
    if (!a || a.v === null) continue;
    swAll += a.w;
    const p = posiciones[q.id];
    if (p === null || p === undefined) continue;
    const d = Math.abs(a.v - p);
    sw += a.w;
    sa += a.w * (1 - d / 4);
    n++;
    detalle.push({ id: q.id, d });
  }
  if (!sw || !swAll) return null;
  const raw = (sa / sw) * 100;
  const cobertura = sw / swAll;
  const k = Math.min(1, cobertura / COBERTURA_PLENA);
  const score = 50 + (raw - 50) * k;
  detalle.sort((x, y) => x.d - y.d);
  return {
    score, raw, cobertura, comunes: n,
    acuerdos: detalle.filter((x) => x.d <= 1).slice(0, 3),
    desacuerdos: detalle.filter((x) => x.d >= 2).slice(-3).reverse(),
  };
}

export function nombreCuadrante(c: Compass): { titulo: string; texto: string } {
  const x = c.eco ?? 0, y = c.soc ?? 0;
  const cerca = Math.abs(x) < 0.15 && Math.abs(y) < 0.15;
  if (cerca) return { titulo: 'Centro', texto: 'Tus respuestas se reparten entre ambos lados: eres de perfil moderado o pragmático.' };
  if (x < 0 && y < 0) return { titulo: 'Izquierda progresista', texto: 'Prefieres un Estado que redistribuya y regule el mercado, y das prioridad a los derechos civiles y la apertura social.' };
  if (x >= 0 && y < 0) return { titulo: 'Liberal progresista', texto: 'Confías en el mercado y en impuestos bajos, pero eres abierto en derechos civiles y cuestiones sociales.' };
  if (x < 0 && y >= 0) return { titulo: 'Izquierda soberanista / conservadora', texto: 'Defiendes la intervención económica y la protección del trabajador, con una visión más tradicional en orden, inmigración y soberanía.' };
  return { titulo: 'Derecha conservadora', texto: 'Prefieres menos impuestos y más mercado, junto con una visión tradicional en orden, inmigración e identidad nacional.' };
}

export interface PuntoCompass { x: number; y: number; label: string; color: string; tenue?: boolean; usuario?: boolean; href?: string }

/** SVG political compass. x = economy (-1 left .. 1 right), y = society (-1 progressive .. 1 conservative, drawn up). */
export function compassSVG(puntos: PuntoCompass[], size = 520): string {
  const pad = 46, inner = size - pad * 2, c = size / 2;
  const px = (v: number) => c + v * (inner / 2);
  const py = (v: number) => c - v * (inner / 2);
  const quad = (x: number, y: number, fill: string) => `<rect x="${x}" y="${y}" width="${inner / 2}" height="${inner / 2}" fill="${fill}"/>`;
  let s = `<svg viewBox="0 0 ${size} ${size}" class="compass" role="img" aria-label="Brújula política: eje económico horizontal, eje social vertical">`;
  s += `<defs><radialGradient id="ug" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
  s += quad(pad, pad, 'rgba(239,68,68,.10)') + quad(c, pad, 'rgba(59,130,246,.10)') + quad(pad, c, 'rgba(16,185,129,.10)') + quad(c, c, 'rgba(234,179,8,.10)');
  for (let i = 1; i < 8; i++) {
    const g = pad + (inner / 8) * i;
    s += `<line x1="${g}" y1="${pad}" x2="${g}" y2="${size - pad}" class="gl"/><line x1="${pad}" y1="${g}" x2="${size - pad}" y2="${g}" class="gl"/>`;
  }
  s += `<rect x="${pad}" y="${pad}" width="${inner}" height="${inner}" class="frame" rx="10"/>`;
  s += `<line x1="${c}" y1="${pad}" x2="${c}" y2="${size - pad}" class="axis"/><line x1="${pad}" y1="${c}" x2="${size - pad}" y2="${c}" class="axis"/>`;
  s += `<text x="${c}" y="${pad - 16}" class="ax">Conservador</text><text x="${c}" y="${size - pad + 28}" class="ax">Progresista</text>`;
  s += `<text x="${pad - 10}" y="${c}" class="ax" transform="rotate(-90 ${pad - 18} ${c})">Izquierda</text>`;
  s += `<text x="${size - pad + 18}" y="${c}" class="ax" transform="rotate(90 ${size - pad + 18} ${c})">Derecha</text>`;
  // Clamp to keep dots inside the frame, then place labels avoiding overlaps.
  const pts = puntos.map((p) => ({ ...p, cx: px(Math.max(-0.95, Math.min(0.95, p.x))), cy: py(Math.max(-0.95, Math.min(0.95, p.y))) }));
  type Box = { x1: number; y1: number; x2: number; y2: number };
  const boxes: Box[] = pts.map((p) => ({ x1: p.cx - 10, y1: p.cy - 10, x2: p.cx + 10, y2: p.cy + 10 }));
  const hit = (b: Box) => boxes.some((o) => b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1);
  const labels = new Map<PuntoCompass, { x: number; y: number; anchor: string }>();
  for (const p of pts.filter((p) => !p.usuario).sort((a, b) => a.cy - b.cy)) {
    const w = p.label.length * 8 + 4;
    const cands = [
      { x: p.cx + 13, y: p.cy + 4, anchor: 'start', b: { x1: p.cx + 12, y1: p.cy - 8, x2: p.cx + 12 + w, y2: p.cy + 7 } },
      { x: p.cx - 13, y: p.cy + 4, anchor: 'end', b: { x1: p.cx - 12 - w, y1: p.cy - 8, x2: p.cx - 12, y2: p.cy + 7 } },
      { x: p.cx, y: p.cy - 14, anchor: 'middle', b: { x1: p.cx - w / 2, y1: p.cy - 26, x2: p.cx + w / 2, y2: p.cy - 11 } },
      { x: p.cx, y: p.cy + 24, anchor: 'middle', b: { x1: p.cx - w / 2, y1: p.cy + 11, x2: p.cx + w / 2, y2: p.cy + 26 } },
      { x: p.cx + 13, y: p.cy + 18, anchor: 'start', b: { x1: p.cx + 12, y1: p.cy + 6, x2: p.cx + 12 + w, y2: p.cy + 21 } },
      { x: p.cx - 13, y: p.cy - 10, anchor: 'end', b: { x1: p.cx - 12 - w, y1: p.cy - 22, x2: p.cx - 12, y2: p.cy - 7 } },
      { x: p.cx, y: p.cy - 30, anchor: 'middle', b: { x1: p.cx - w / 2, y1: p.cy - 42, x2: p.cx + w / 2, y2: p.cy - 27 } },
      { x: p.cx, y: p.cy + 40, anchor: 'middle', b: { x1: p.cx - w / 2, y1: p.cy + 27, x2: p.cx + w / 2, y2: p.cy + 42 } },
      { x: p.cx + 13, y: p.cy - 10, anchor: 'start', b: { x1: p.cx + 12, y1: p.cy - 22, x2: p.cx + 12 + w, y2: p.cy - 7 } },
      { x: p.cx - 13, y: p.cy + 18, anchor: 'end', b: { x1: p.cx - 12 - w, y1: p.cy + 6, x2: p.cx - 12, y2: p.cy + 21 } },
    ].filter((c) => c.b.x1 >= 2 && c.b.x2 <= size - 2 && c.b.y1 >= 2 && c.b.y2 <= size - 2);
    // No free spot: leave the label out (the name shows on hover) instead of overlapping.
    const c = cands.find((c) => !hit(c.b));
    if (c) { boxes.push(c.b); labels.set(p, c); }
  }
  for (const p of [...pts].sort((a, b) => Number(!!a.usuario) - Number(!!b.usuario))) {
    const x = p.cx, y = p.cy;
    if (p.usuario) {
      s += `<g class="user"><circle cx="${x}" cy="${y}" r="26" fill="url(#ug)" class="pulse"/><circle cx="${x}" cy="${y}" r="11" fill="#fff" stroke="#0b1020" stroke-width="3"/><text x="${x}" y="${y - 20}" class="ulabel">TÚ</text></g>`;
    } else {
      const l = labels.get(p);
      const op = p.tenue ? ' opacity=".6"' : '';
      const txt = l ? `<text x="${l.x}" y="${l.y}" text-anchor="${l.anchor}" class="plabel">${p.label}</text>` : '';
      const dot = `<g class="pt"${op}><title>${p.label}</title><circle cx="${x}" cy="${y}" r="8.5" fill="${p.color}" stroke="rgba(255,255,255,.85)" stroke-width="2"/>${txt}</g>`;
      s += p.href ? `<a href="${p.href}">${dot}</a>` : dot;
    }
  }
  return s + '</svg>';
}
