// Repetición espaciada tipo Leitner: 6 cajas. Acertar sube de caja (más días hasta el repaso),
// fallar devuelve a la caja 1 (repaso mañana).
const INTERVALOS = [0, 1, 3, 7, 14, 30, 60]; // días por caja (índice = caja)
const DAY = 86400000;

export function answer(prev, correct, now = Date.now()) {
  const p = prev || { box: 0, ok: 0, ko: 0 };
  const box = correct ? Math.min((p.box || 0) + 1, 6) : 1;
  const startOfToday = new Date(new Date(now).toDateString()).getTime();
  return { box, ok: (p.ok || 0) + (correct ? 1 : 0), ko: (p.ko || 0) + (correct ? 0 : 1), last: now, due: startOfToday + INTERVALOS[box] * DAY };
}

export const isDue = (p, now = Date.now()) => p && p.due != null && p.due <= now;

// Nivel de dominio de un tema (0..1) a partir de sus preguntas contestadas
export function temaStats(preguntas, temaN) {
  let ok = 0, ko = 0, vistas = 0, dominio = 0;
  for (const [id, p] of Object.entries(preguntas)) {
    if (!id.startsWith(temaN + '-')) continue;
    vistas++; ok += p.ok || 0; ko += p.ko || 0; dominio += Math.min(p.box || 0, 4) / 4;
  }
  return { vistas, ok, ko, pct: ok + ko ? ok / (ok + ko) : null, dominio: vistas ? dominio / vistas : 0 };
}
