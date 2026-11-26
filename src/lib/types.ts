export type Eje = 'eco' | 'soc' | 'terr';
export type Posicion = number | null;

export interface Pregunta {
  id: string;
  area: string;
  eje: Eje | null;
  signo: 1 | -1;
  texto: string;
  contexto: string;
  explicacion?: string;
  afavor?: string;
  encontra?: string;
  rapido?: boolean;
}

export interface Area { id: string; nombre: string; color: string }

export interface Partido {
  slug: string;
  nombre: string;
  siglas: string;
  color: string;
  candidato: string | null;
  ideologia: string;
  descripcion: string;
  ambito: 'estatal' | 'autonomico';
  confianza: 'alta' | 'media' | 'baja' | 'sin-datos';
  notaConfianza?: string;
  programa: { titulo: string | null; medidas: string | null; paginas: number | null };
  areas: Record<string, string[]>;
  posiciones: Record<string, Posicion>;
  /** Coalitions without own data: positions = mean of these parties. */
  posicionesDe?: string[];
  fuentes: { titulo: string; url: string }[];
}

export interface ListaProvincia { partido: string; nombre?: string }
export interface Provincia { id: string; nombre: string; comunidad: string; listas: ListaProvincia[] }

/** One answer: v = -2..2 (null = skipped), w = weight (1 normal, 2 important). */
export interface Respuesta { v: number | null; w: number }
export type Respuestas = Record<string, Respuesta>;
