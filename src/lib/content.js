// Carga perezosa del contenido: cada tema es un .md (teoría) y un .json (preguntas) en src/content/<opo>/
const md = import.meta.glob('../content/*/t*.md', { query: '?raw', import: 'default' });
const qs = import.meta.glob('../content/*/t*.json', { import: 'default' });

const pad = (n) => String(n).padStart(2, '0');
const mdPath = (opo, n) => `../content/${opo}/t${pad(n)}.md`;
const qPath = (opo, n) => `../content/${opo}/t${pad(n)}.json`;

export const hasTheory = (opo, n) => Boolean(md[mdPath(opo, n)]);
export const hasQuestions = (opo, n) => Boolean(qs[qPath(opo, n)]);

export async function loadTheory(opo, n) {
  const f = md[mdPath(opo, n)];
  return f ? f() : null;
}

const cache = new Map();
// Devuelve preguntas normalizadas: { id, tema, q, opts[4], ok (índice), exp }
export async function loadQuestions(opo, n) {
  const key = opo + n;
  if (cache.has(key)) return cache.get(key);
  const f = qs[qPath(opo, n)];
  const raw = f ? await f() : [];
  const list = raw.map((x, i) => ({ id: `${n}-${x.id ?? i + 1}`, tema: n, q: x.q, opts: x.opts, ok: x.ok, exp: x.exp || '' }));
  cache.set(key, list);
  return list;
}

export async function loadAllQuestions(opo, temas) {
  const all = await Promise.all(temas.map((t) => loadQuestions(opo, t.n)));
  return all.flat();
}

export function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Baraja las opciones de una pregunta manteniendo cuál es la correcta
export function shuffleOptions(q) {
  const idx = shuffle([0, 1, 2, 3].slice(0, q.opts.length));
  return { ...q, opts: idx.map((i) => q.opts[i]), ok: idx.indexOf(q.ok) };
}
