import React, { useEffect, useState } from 'react';
import { loadAllQuestions, shuffle, shuffleOptions } from '../lib/content.js';
import { answer } from '../lib/srs.js';
import { notaTest } from '../lib/stats.js';

const SAVE = 'opo.simEnCurso';

export default function Simulacro({ ctx }) {
  const { opo } = ctx;
  const [exam, setExam] = useState(() => {
    try { const e = JSON.parse(localStorage.getItem(SAVE)); return e && e.opo === opo.id ? e : null; } catch { return null; }
  });
  const [result, setResult] = useState(null);
  useEffect(() => { if (exam) localStorage.setItem(SAVE, JSON.stringify(exam)); else localStorage.removeItem(SAVE); }, [exam]);

  if (result) return <Resultado ctx={ctx} r={result} onExit={() => setResult(null)} />;
  if (exam) return <Examen ctx={ctx} exam={exam} setExam={setExam} onFinish={(r) => { setExam(null); setResult(r); }} />;
  return <Setup ctx={ctx} onStart={setExam} />;
}

function Setup({ ctx, onStart }) {
  const { opo, data } = ctx;
  const f = opo.formato;
  const [msg, setMsg] = useState('');
  const start = async (tipo) => {
    const all = await loadAllQuestions(opo.id, opo.temas);
    let pool = all, n = 20, min = 24, reserva = 0, titulo = '';
    if (tipo === 'real') { n = f.preguntas; reserva = f.reserva; min = f.minutos; titulo = 'Simulacro completo'; }
    if (tipo === 'mini20') { n = 20; min = Math.round(f.minutos * 20 / f.preguntas); titulo = 'Mini-simulacro 20'; }
    if (tipo === 'mini40') { n = 40; min = Math.round(f.minutos * 40 / f.preguntas); titulo = 'Mini-simulacro 40'; }
    if (tipo === 'comunes' || tipo === 'especificos') {
      const set = new Set(opo.temas.filter((t) => t.bloque === tipo).map((t) => t.n));
      pool = all.filter((q) => set.has(q.tema)); n = 30; min = Math.round(f.minutos * 30 / f.preguntas);
      titulo = tipo === 'comunes' ? 'Test parte común' : 'Test parte específica';
    }
    if (pool.length < 5) { setMsg('Aún no hay suficientes preguntas cargadas para este test.'); return; }
    const qs = shuffle(pool).slice(0, n + reserva).map(shuffleOptions);
    const realN = Math.min(n, qs.length);
    onStart({ opo: opo.id, tipo, titulo, qs, n: realN, reserva: qs.length - realN, answers: {}, flags: {}, start: Date.now(), limit: min * 60000, cur: 0 });
  };
  const last = data.simulacros.slice(-5).reverse();
  return (
    <div className="stack">
      <section className="card accent">
        <h2>⏱️ Simulacro de examen</h2>
        <p>Formato real: <b>{f.preguntas} preguntas + {f.reserva} de reserva</b>, 4 opciones, <b>{f.minutos} minutos</b>. Cada error resta {f.penalizacion === 0.25 ? '¼' : '⅓'} de acierto; las preguntas en blanco no restan. Nota sobre {f.notaMax}; se aprueba con {f.aprobado}.</p>
        <button className="btn primary" onClick={() => start('real')}>Empezar simulacro completo</button>
      </section>
      <section className="grid2">
        <button className="card tile" onClick={() => start('mini20')}><b>Mini 20</b><span className="muted small">≈{Math.round(f.minutos * 20 / f.preguntas)} min</span></button>
        <button className="card tile" onClick={() => start('mini40')}><b>Mini 40</b><span className="muted small">≈{Math.round(f.minutos * 40 / f.preguntas)} min</span></button>
        <button className="card tile" onClick={() => start('comunes')}><b>Parte común</b><span className="muted small">30 preguntas</span></button>
        <button className="card tile" onClick={() => start('especificos')}><b>Parte específica</b><span className="muted small">30 preguntas</span></button>
      </section>
      {msg && <div className="card info">{msg}</div>}
      {last.length > 0 && (
        <section className="card">
          <h3>Últimos intentos</h3>
          {last.map((s) => (
            <div key={s.id} className="row between line">
              <span>{s.titulo} <span className="muted small">{new Date(s.fecha).toLocaleDateString('es-ES')}</span></span>
              <b className={s.nota >= s.notaMax / 2 ? 'ok' : 'ko'}>{s.nota.toFixed(2)}/{s.notaMax}</b>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function Examen({ ctx, exam, setExam, onFinish }) {
  const { opo, update } = ctx;
  const [now, setNow] = useState(Date.now());
  const [grid, setGrid] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'finish' | 'quit'
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, exam.limit - (now - exam.start));
  useEffect(() => { if (left === 0) finish(true); }, [left === 0]); // eslint-disable-line
  const q = exam.qs[exam.cur];
  const set = (patch) => setExam({ ...exam, ...patch });
  const choose = (k) => set({ answers: { ...exam.answers, [exam.cur]: exam.answers[exam.cur] === k ? undefined : k } });
  const answered = Object.values(exam.answers).filter((v) => v !== undefined).length;

  function finish(auto) {
    const f = opo.formato;
    let ok = 0, ko = 0, blank = 0; const porTema = {};
    exam.qs.slice(0, exam.n).forEach((q, i) => {
      const a = exam.answers[i];
      const pt = (porTema[q.tema] ||= { ok: 0, ko: 0, blank: 0 });
      if (a === undefined) { blank++; pt.blank++; } else if (a === q.ok) { ok++; pt.ok++; } else { ko++; pt.ko++; }
    });
    const nota = notaTest(ok, ko, f, exam.n);
    const sim = { id: 's' + Date.now(), fecha: Date.now(), tipo: exam.tipo, titulo: exam.titulo, total: exam.n, aciertos: ok, fallos: ko, blancos: blank, nota, notaMax: f.notaMax, porTema, minutos: Math.round((Date.now() - exam.start) / 60000) };
    update((d) => {
      d.simulacros.push(sim);
      exam.qs.forEach((q, i) => { const a = exam.answers[i]; if (a !== undefined) d.preguntas[q.id] = answer(d.preguntas[q.id], a === q.ok); });
      return d;
    });
    onFinish({ ...sim, qs: exam.qs, answers: exam.answers, n: exam.n });
  }

  const mm = Math.floor(left / 60000), ss = Math.floor((left % 60000) / 1000);
  return (
    <div className="stack">
      <div className="exam-head card">
        <span className={'timer' + (left < 600000 ? ' warn' : '')}>⏱ {mm}:{String(ss).padStart(2, '0')}</span>
        <span className="muted small">{answered}/{exam.qs.length} respondidas</span>
        <button className="btn ghost" onClick={() => setGrid(!grid)}>{grid ? 'Ocultar' : 'Ver todas'}</button>
        <button className="btn primary" onClick={() => setConfirm('finish')}>Entregar</button>
      </div>
      {grid && (
        <div className="card qgrid">
          {exam.qs.map((_, i) => (
            <button key={i} onClick={() => { set({ cur: i }); setGrid(false); }}
              className={(exam.answers[i] !== undefined ? 'done ' : '') + (exam.flags[i] ? 'flag ' : '') + (i === exam.cur ? 'cur ' : '') + (i >= exam.n ? 'res' : '')}>{i + 1}</button>
          ))}
        </div>
      )}
      <div className="card">
        <div className="row between">
          <div className="eyebrow">Pregunta {exam.cur + 1}{exam.cur >= exam.n ? ' · RESERVA' : ''}</div>
          <button className="btn ghost small" onClick={() => set({ flags: { ...exam.flags, [exam.cur]: !exam.flags[exam.cur] } })}>{exam.flags[exam.cur] ? '🚩 Marcada' : '🏳️ Marcar'}</button>
        </div>
        <p className="question">{q.q}</p>
        <div className="opts">
          {q.opts.map((o, k) => (
            <button key={k} className={'opt' + (exam.answers[exam.cur] === k ? ' chosen' : '')} onClick={() => choose(k)}>
              <span className="letter">{'abcd'[k]})</span> {o}
            </button>
          ))}
        </div>
        <p className="small muted">Toca otra vez la opción marcada para dejarla en blanco.</p>
      </div>
      <div className="row between">
        <button className="btn" disabled={exam.cur === 0} onClick={() => set({ cur: exam.cur - 1 })}>← Anterior</button>
        <button className="btn" disabled={exam.cur === exam.qs.length - 1} onClick={() => set({ cur: exam.cur + 1 })}>Siguiente →</button>
      </div>
      <button className="btn ghost small" onClick={() => setConfirm('quit')}>Abandonar simulacro</button>
      {confirm && (
        <div className="modal" onClick={() => setConfirm(null)}>
          <div className="card center" onClick={(e) => e.stopPropagation()}>
            <h3>{confirm === 'finish' ? '¿Entregar el examen?' : '¿Abandonar sin guardar?'}</h3>
            <p className="muted">{confirm === 'finish' ? `Has respondido ${answered} de ${exam.qs.length}. Verás la nota y la corrección.` : 'Se perderán las respuestas de este simulacro.'}</p>
            <div className="row gap center-row">
              <button className="btn" onClick={() => setConfirm(null)}>Cancelar</button>
              <button className={'btn ' + (confirm === 'finish' ? 'primary' : 'danger')} onClick={() => { const c = confirm; setConfirm(null); if (c === 'finish') finish(true); else setExam(null); }}>
                {confirm === 'finish' ? 'Entregar' : 'Abandonar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Resultado({ ctx, r, onExit }) {
  const { opo } = ctx;
  const [ver, setVer] = useState(false);
  const aprobado = r.nota >= opo.formato.aprobado * (r.notaMax / opo.formato.notaMax);
  const temas = Object.entries(r.porTema).sort((a, b) => (a[1].ok / (a[1].ok + a[1].ko + a[1].blank)) - (b[1].ok / (b[1].ok + b[1].ko + b[1].blank)));
  return (
    <div className="stack">
      <section className={'card center ' + (aprobado ? 'okbg' : 'kobg')}>
        <div className="eyebrow">{r.titulo}</div>
        <div className="huge">{r.nota.toFixed(2)} <span className="muted">/ {r.notaMax}</span></div>
        <p>{aprobado ? '✅ Aprobado' : '❌ Por debajo del aprobado'} · {r.aciertos} aciertos · {r.fallos} fallos · {r.blancos} en blanco · {r.minutos} min</p>
        <p className="small muted">Neto = aciertos − fallos × {opo.formato.penalizacion === 0.25 ? '¼' : '⅓'}{r.qs.length > r.n ? '. Las preguntas de reserva no puntúan.' : ''}</p>
      </section>
      <section className="card">
        <h3>Desglose por tema (peores primero)</h3>
        {temas.map(([n, s]) => {
          const tot = s.ok + s.ko + s.blank;
          return (
            <div key={n} className="row between line">
              <span className="small">Tema {n}. {opo.temas.find((t) => t.n === Number(n))?.titulo.slice(0, 60)}…</span>
              <b className={s.ok / tot >= 0.5 ? 'ok' : 'ko'}>{s.ok}/{tot}</b>
            </div>
          );
        })}
      </section>
      <button className="btn" onClick={() => setVer(!ver)}>{ver ? 'Ocultar corrección' : 'Ver corrección pregunta a pregunta'}</button>
      {ver && r.qs.slice(0, r.n).map((q, i) => {
        const a = r.answers[i];
        return (
          <div key={i} className="card">
            <div className="eyebrow">{i + 1}. Tema {q.tema} · {a === undefined ? 'En blanco' : a === q.ok ? '✓ Correcta' : '✗ Fallada'}</div>
            <p className="question">{q.q}</p>
            {q.opts.map((o, k) => <div key={k} className={'opt static' + (k === q.ok ? ' good' : k === a ? ' bad' : '')}>{'abcd'[k]}) {o}</div>)}
            {q.exp && <p className="small muted">{q.exp}</p>}
          </div>
        );
      })}
      <button className="btn primary" onClick={onExit}>Volver</button>
    </div>
  );
}
