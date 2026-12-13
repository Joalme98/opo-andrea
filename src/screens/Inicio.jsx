import React from 'react';
import { fmtMin, pendientesRepaso, plan, preparacion, racha, totalMin } from '../lib/stats.js';
import { today } from '../lib/store.js';

const SIGUIENTE = { pendiente: 'leer el tema', leyendo: 'terminar de leerlo', estudiado: 'hacer el test del tema', repasado: 'repasar fallos' };

export default function Inicio({ ctx }) {
  const { opo, data, go } = ctx;
  const due = pendientesRepaso(data).length;
  const actual = opo.temas.find((t) => t.n === data.actual) || opo.temas[0];
  const estado = data.temas[actual.n]?.estado || 'pendiente';
  const prep = Math.round(preparacion(opo, data) * 100);
  const hoy = data.minutos[today()] || 0;
  const p = plan(opo, data);

  return (
    <div className="stack">
      <section className="card clickable" onClick={() => go('repaso')}>
        <h2>🔁 Repaso de hoy: {due} {due === 1 ? 'pregunta' : 'preguntas'}</h2>
        <p className="muted">{due ? 'Toca para empezar el repaso espaciado.' : 'No tienes repasos pendientes. ¡Bien!'}</p>
      </section>

      <section className="card accent clickable" onClick={() => go('temario/' + actual.n)}>
        <div className="eyebrow">TEMA EN CURSO</div>
        <h2>Tema {actual.n}. {actual.titulo}</h2>
        <p className="muted">Siguiente: {SIGUIENTE[estado]}</p>
      </section>

      <section className="card">
        <div className="row between"><h3>Nivel de preparación</h3><strong className="big">{prep} %</strong></div>
        <div className="bar"><div style={{ width: prep + '%' }} /></div>
        <div className="kpis">
          <div><b>🔥 {racha(data.minutos)}</b><span>días seguidos</span></div>
          <div><b>{hoy}/{data.settings.dailyGoal}</b><span>min hoy</span></div>
          <div><b>{fmtMin(totalMin(data.minutos))}</b><span>en total</span></div>
        </div>
        <button className="btn" onClick={() => go('progreso')}>Ver progreso completo</button>
      </section>

      {p.porSemana != null && (
        <section className="card info">
          {p.dias > 0 ? (
            <p>Quedan <b>{p.dias} días</b> para el examen. Para terminar los {p.restantes} temas pendientes a tiempo necesitas <b>{p.porSemana.toFixed(1)} temas por semana</b>, dejando 3 semanas solo para repasar.</p>
          ) : <p>La fecha de examen ya ha pasado. Cámbiala en Ajustes.</p>}
          <p className="small muted">Fecha de examen: {new Date(data.settings.examDate).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })} (provisional; cámbiala en Ajustes).</p>
        </section>
      )}

      <section className="grid2">
        <button className="card tile" onClick={() => go('simulacro')}>⏱️<b>Simulacro</b><span className="muted small">{opo.formato.preguntas} preguntas · {opo.formato.minutos} min</span></button>
        <button className="card tile" onClick={() => go('temario')}>📚<b>Temario</b><span className="muted small">{opo.temas.length} temas</span></button>
      </section>
    </div>
  );
}
