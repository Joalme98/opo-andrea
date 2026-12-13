import { isDue, temaStats } from './srs.js';
import { today } from './store.js';

const PESO = { pendiente: 0, leyendo: 0.25, estudiado: 0.6, repasado: 1 };

export function preparacion(opo, data) {
  let s = 0;
  for (const t of opo.temas) {
    const est = PESO[data.temas[t.n]?.estado || 'pendiente'];
    const dom = temaStats(data.preguntas, t.n).dominio;
    s += est * 0.4 + dom * 0.6;
  }
  return opo.temas.length ? s / opo.temas.length : 0;
}

export function racha(minutos) {
  let n = 0;
  const d = new Date();
  if (!minutos[today()]) d.setDate(d.getDate() - 1); // si hoy aún no ha estudiado, la racha sigue viva desde ayer
  for (;;) {
    const key = d.toLocaleDateString('sv-SE');
    if (!minutos[key]) break;
    n++; d.setDate(d.getDate() - 1);
  }
  return n;
}

export const totalMin = (minutos) => Object.values(minutos).reduce((a, b) => a + b, 0);

export function pendientesRepaso(data) {
  return Object.entries(data.preguntas).filter(([, p]) => isDue(p)).map(([id]) => id);
}

export function plan(opo, data) {
  const restantes = opo.temas.filter((t) => !['estudiado', 'repasado'].includes(data.temas[t.n]?.estado)).length;
  const exam = data.settings.examDate ? new Date(data.settings.examDate + 'T09:00:00') : null;
  if (!exam) return { restantes, semanas: null, porSemana: null, dias: null };
  const dias = Math.ceil((exam - Date.now()) / 86400000);
  const semanas = Math.max((dias - 21) / 7, 0.5);
  return { restantes, dias, semanas, porSemana: restantes / semanas };
}

export const fmtMin = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`);

export function notaTest(aciertos, fallos, formato, total) {
  const neto = aciertos - fallos * formato.penalizacion;
  return Math.max(0, (neto / total) * formato.notaMax);
}
