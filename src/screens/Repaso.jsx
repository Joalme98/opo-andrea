import React, { useState } from 'react';
import Quiz from '../components/Quiz.jsx';
import { loadAllQuestions, shuffle, shuffleOptions } from '../lib/content.js';
import { pendientesRepaso } from '../lib/stats.js';

export default function Repaso({ ctx }) {
  const { opo, data } = ctx;
  const [quiz, setQuiz] = useState(null);
  const due = pendientesRepaso(data);
  const falladas = Object.entries(data.preguntas).filter(([, p]) => (p.ko || 0) > 0 && (p.box || 0) <= 2).map(([id]) => id);

  const start = async (ids, titulo) => {
    const all = await loadAllQuestions(opo.id, opo.temas);
    const set = new Set(ids);
    setQuiz({ titulo, qs: shuffle(all.filter((q) => set.has(q.id))).slice(0, 40).map(shuffleOptions) });
  };
  const aleatorio = async () => {
    const all = await loadAllQuestions(opo.id, opo.temas);
    const vistos = Object.keys(data.temas).map(Number);
    const pool = all.filter((q) => vistos.includes(q.tema));
    setQuiz({ titulo: 'Repaso aleatorio', qs: shuffle(pool.length ? pool : all).slice(0, 20).map(shuffleOptions) });
  };

  if (quiz) return <Quiz ctx={ctx} preguntas={quiz.qs} titulo={quiz.titulo} onExit={() => setQuiz(null)} />;

  return (
    <div className="stack">
      <section className="card">
        <h2>🔁 Repaso espaciado</h2>
        <p className="muted">Cada pregunta vuelve cuando toca: al fallarla, al día siguiente; al acertarla, cada vez más tarde (1, 3, 7, 14, 30 y 60 días).</p>
        <button className="btn primary" disabled={!due.length} onClick={() => start(due, 'Repaso de hoy')}>
          {due.length ? `Empezar repaso de hoy (${due.length})` : 'Nada pendiente hoy'}
        </button>
      </section>
      <section className="card">
        <h3>❌ Preguntas falladas</h3>
        <p className="muted">{falladas.length} preguntas que todavía no dominas.</p>
        <button className="btn" disabled={!falladas.length} onClick={() => start(falladas, 'Falladas')}>Practicar falladas</button>
      </section>
      <section className="card">
        <h3>🎲 Repaso aleatorio</h3>
        <p className="muted">20 preguntas al azar de los temas que ya has empezado.</p>
        <button className="btn" onClick={aleatorio}>Empezar</button>
      </section>
    </div>
  );
}
