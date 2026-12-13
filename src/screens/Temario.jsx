import React, { useEffect, useMemo, useState } from 'react';
import { marked } from 'marked';
import { hasQuestions, hasTheory, loadQuestions, loadTheory, shuffle, shuffleOptions } from '../lib/content.js';
import { temaStats } from '../lib/srs.js';
import Quiz from '../components/Quiz.jsx';

const ESTADOS = [
  ['pendiente', 'Pendiente'], ['leyendo', 'Leyendo'], ['estudiado', 'Estudiado'], ['repasado', 'Repasado'],
];
const COLOR = { pendiente: '', leyendo: 'st-leyendo', estudiado: 'st-estudiado', repasado: 'st-repasado' };

export default function Temario({ ctx }) {
  const n = Number(ctx.route[1]);
  if (n) return <Tema ctx={ctx} n={n} />;
  return <Lista ctx={ctx} />;
}

function Lista({ ctx }) {
  const { opo, data, go } = ctx;
  const [filtro, setFiltro] = useState('todos');
  const temas = opo.temas.filter((t) => filtro === 'todos' || t.bloque === filtro || (filtro === 'fav' && data.favoritos[t.n]));
  return (
    <div className="stack">
      <div className="chips">
        {[['todos', 'Todos'], ['comunes', 'Comunes'], ['especificos', 'Específicos'], ['fav', '★ Favoritos']].map(([id, l]) => (
          <button key={id} className={'chip' + (filtro === id ? ' on' : '')} onClick={() => setFiltro(id)}>{l}</button>
        ))}
      </div>
      {temas.map((t) => {
        const st = data.temas[t.n]?.estado || 'pendiente';
        const s = temaStats(data.preguntas, t.n);
        const sinContenido = !hasTheory(opo.id, t.n);
        return (
          <button key={t.n} className="card tema-row" onClick={() => go('temario/' + t.n)}>
            <span className={'num ' + COLOR[st]}>{t.n}</span>
            <span className="tema-title">
              {t.titulo}
              <span className="small muted">
                {ESTADOS.find((e) => e[0] === st)[1]}
                {s.pct != null && ` · ${Math.round(s.pct * 100)} % aciertos`}
                {sinContenido && ' · contenido en preparación'}
                {data.favoritos[t.n] && ' · ★'}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Tema({ ctx, n }) {
  const { opo, data, update, go } = ctx;
  const t = opo.temas.find((x) => x.n === n);
  const [md, setMd] = useState(undefined);
  const [quiz, setQuiz] = useState(null);
  const [nq, setNq] = useState(0);

  useEffect(() => {
    setMd(undefined);
    loadTheory(opo.id, n).then(setMd);
    loadQuestions(opo.id, n).then((q) => setNq(q.length));
    update((d) => {
      d.actual = n;
      if (!d.temas[n] || d.temas[n].estado === 'pendiente') d.temas[n] = { estado: 'leyendo', at: Date.now() };
      return d;
    });
  }, [opo.id, n]);

  const html = useMemo(() => (md ? marked.parse(md) : ''), [md]);
  if (!t) return <p>Tema no encontrado.</p>;

  if (quiz) return <Quiz ctx={ctx} preguntas={quiz} titulo={'Test tema ' + n} onExit={() => setQuiz(null)} />;

  const estado = data.temas[n]?.estado || 'pendiente';
  const setEstado = (e) => update((d) => { d.temas[n] = { estado: e, at: Date.now() }; return d; });
  const startQuiz = async () => setQuiz(shuffle(await loadQuestions(opo.id, n)).map(shuffleOptions));
  const idx = opo.temas.findIndex((x) => x.n === n);

  return (
    <div className="stack">
      <div className="row between">
        <button className="btn ghost" onClick={() => go('temario')}>← Temario</button>
        <button className="btn ghost" onClick={() => update((d) => { d.favoritos[n] = !d.favoritos[n]; return d; })}>
          {data.favoritos[n] ? '★ Favorito' : '☆ Favorito'}
        </button>
      </div>
      <div className="card">
        <div className="eyebrow">Tema {n} · {t.bloque === 'comunes' ? 'Parte común' : 'Parte específica'}</div>
        <h2>{t.titulo}</h2>
        <div className="seg">
          {ESTADOS.map(([id, l]) => <button key={id} className={estado === id ? 'on' : ''} onClick={() => setEstado(id)}>{l}</button>)}
        </div>
        <button className="btn primary" disabled={!nq} onClick={startQuiz}>
          {nq ? `Test de este tema (${nq} preguntas)` : 'Preguntas en preparación'}
        </button>
      </div>
      <article className="card reader">
        {md === undefined ? <p className="muted">Cargando…</p>
          : md ? <div dangerouslySetInnerHTML={{ __html: html }} />
          : <p className="muted">El desarrollo de este tema está en preparación. Mientras tanto puedes marcar su estado y estudiarlo con tu material.</p>}
      </article>
      <div className="row between">
        {idx > 0 ? <button className="btn" onClick={() => go('temario/' + opo.temas[idx - 1].n)}>← Tema {opo.temas[idx - 1].n}</button> : <span />}
        {idx < opo.temas.length - 1 && <button className="btn" onClick={() => go('temario/' + opo.temas[idx + 1].n)}>Tema {opo.temas[idx + 1].n} →</button>}
      </div>
      {!hasQuestions(opo.id, n) && null}
    </div>
  );
}
