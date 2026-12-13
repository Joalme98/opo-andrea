import React, { useState } from 'react';
import { answer } from '../lib/srs.js';

// Test interactivo pregunta a pregunta con corrección inmediata y explicación.
// Registra cada respuesta en el progreso (repetición espaciada).
export default function Quiz({ ctx, preguntas, titulo, onExit }) {
  const { update } = ctx;
  const [i, setI] = useState(0);
  const [sel, setSel] = useState(null);
  const [res, setRes] = useState({ ok: 0, ko: 0 });
  const q = preguntas[i];

  if (!preguntas.length) return (
    <div className="card"><p>No hay preguntas disponibles todavía.</p><button className="btn" onClick={onExit}>Volver</button></div>
  );

  if (!q) {
    const total = res.ok + res.ko;
    return (
      <div className="card center">
        <h2>¡Terminado!</h2>
        <p className="big">{res.ok}/{total} aciertos ({total ? Math.round((res.ok / total) * 100) : 0} %)</p>
        <p className="muted">Las falladas volverán mañana en Repaso.</p>
        <button className="btn primary" onClick={onExit}>Volver</button>
      </div>
    );
  }

  const pick = (k) => {
    if (sel != null) return;
    setSel(k);
    const correct = k === q.ok;
    setRes((r) => ({ ok: r.ok + (correct ? 1 : 0), ko: r.ko + (correct ? 0 : 1) }));
    update((d) => { d.preguntas[q.id] = answer(d.preguntas[q.id], correct); return d; });
  };

  return (
    <div className="stack">
      <div className="row between">
        <button className="btn ghost" onClick={onExit}>← Salir</button>
        <span className="muted">{titulo} · {i + 1}/{preguntas.length}</span>
      </div>
      <div className="card">
        <div className="eyebrow">Tema {q.tema}</div>
        <p className="question">{q.q}</p>
        <div className="opts">
          {q.opts.map((o, k) => (
            <button key={k} onClick={() => pick(k)}
              className={'opt' + (sel != null ? (k === q.ok ? ' good' : k === sel ? ' bad' : ' dim') : '')}>
              <span className="letter">{'abcd'[k]})</span> {o}
            </button>
          ))}
        </div>
        {sel != null && (
          <div className={'feedback ' + (sel === q.ok ? 'good' : 'bad')}>
            <b>{sel === q.ok ? '✓ Correcta' : '✗ Incorrecta'}</b>{q.exp && <p>{q.exp}</p>}
          </div>
        )}
      </div>
      {sel != null && <button className="btn primary" onClick={() => { setSel(null); setI(i + 1); }}>Siguiente →</button>}
    </div>
  );
}
