import React from 'react';
import { temaStats } from '../lib/srs.js';
import { fmtMin, preparacion, racha, totalMin } from '../lib/stats.js';

function Bars({ values, labels, max, unit = '' }) {
  const m = max || Math.max(1, ...values);
  return (
    <div className="chart">
      {values.map((v, i) => (
        <div key={i} className="col" title={`${labels[i]}: ${v}${unit}`}>
          <div className="v" style={{ height: `${(v / m) * 100}%` }} />
          <span>{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}

function Line({ points, max }) {
  if (points.length < 2) return <p className="muted small">Haz al menos dos simulacros para ver la evolución.</p>;
  const w = 300, h = 120, pad = 10;
  const xs = (i) => pad + (i * (w - 2 * pad)) / (points.length - 1);
  const ys = (v) => h - pad - (v / max) * (h - 2 * pad);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(p)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="line">
      <line x1={pad} x2={w - pad} y1={ys(max / 2)} y2={ys(max / 2)} className="mid" />
      <path d={d} />
      {points.map((p, i) => <circle key={i} cx={xs(i)} cy={ys(p)} r="3.5" />)}
    </svg>
  );
}

export default function Progreso({ ctx }) {
  const { opo, data, go } = ctx;
  const dias = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return d; });
  const mins = dias.map((d) => data.minutos[d.toLocaleDateString('sv-SE')] || 0);
  const sims = data.simulacros.filter((s) => s.tipo === 'real' || s.total >= 20);
  const temas = opo.temas.map((t) => ({ ...t, s: temaStats(data.preguntas, t.n), st: data.temas[t.n]?.estado || 'pendiente' }));
  const debiles = temas.filter((t) => t.s.pct != null && t.s.ok + t.s.ko >= 5).sort((a, b) => a.s.pct - b.s.pct).slice(0, 5);
  const cnt = (e) => temas.filter((t) => t.st === e).length;

  return (
    <div className="stack">
      <section className="card">
        <h3>Resumen</h3>
        <div className="kpis">
          <div><b>{Math.round(preparacion(opo, data) * 100)} %</b><span>preparación</span></div>
          <div><b>🔥 {racha(data.minutos)}</b><span>racha</span></div>
          <div><b>{fmtMin(totalMin(data.minutos))}</b><span>estudiado</span></div>
        </div>
        <div className="kpis">
          <div><b>{cnt('estudiado') + cnt('repasado')}</b><span>temas estudiados</span></div>
          <div><b>{cnt('leyendo')}</b><span>leyendo</span></div>
          <div><b>{Object.keys(data.preguntas).length}</b><span>preguntas vistas</span></div>
        </div>
      </section>
      <section className="card">
        <h3>Minutos de estudio (14 días)</h3>
        <Bars values={mins} labels={dias.map((d) => d.getDate())} max={Math.max(data.settings.dailyGoal, ...mins)} unit=" min" />
      </section>
      <section className="card">
        <h3>Evolución de notas en simulacros</h3>
        <Line points={sims.map((s) => (s.nota / s.notaMax) * opo.formato.notaMax)} max={opo.formato.notaMax} />
        <p className="small muted">La línea discontinua marca el aprobado ({opo.formato.aprobado}/{opo.formato.notaMax}).</p>
      </section>
      <section className="card">
        <h3>Temas débiles</h3>
        {debiles.length ? debiles.map((t) => (
          <button key={t.n} className="row between line linkrow" onClick={() => go('temario/' + t.n)}>
            <span className="small">Tema {t.n}. {t.titulo.slice(0, 70)}</span><b className="ko">{Math.round(t.s.pct * 100)} %</b>
          </button>
        )) : <p className="muted small">Aparecerán cuando hayas contestado al menos 5 preguntas de un tema.</p>}
      </section>
      <section className="card">
        <h3>% de aciertos por tema</h3>
        <div className="heat">
          {temas.map((t) => (
            <button key={t.n} onClick={() => go('temario/' + t.n)} title={t.titulo}
              className={'cell ' + (t.s.pct == null ? 'none' : t.s.pct >= 0.8 ? 'h4' : t.s.pct >= 0.65 ? 'h3' : t.s.pct >= 0.5 ? 'h2' : 'h1')}>
              {t.n}
            </button>
          ))}
        </div>
        <p className="small muted">Gris: sin preguntas contestadas · rojo &lt;50 % · naranja 50–65 % · verde claro 65–80 % · verde ≥80 %</p>
      </section>
    </div>
  );
}
