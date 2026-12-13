import React, { useState } from 'react';
import { OPOSICIONES } from '../data/oposiciones.js';
import { changePassword } from '../lib/auth.js';
import { CLOUD } from '../lib/config.js';
import { emptyProgress } from '../lib/store.js';

export default function Ajustes({ ctx }) {
  const { opo, data, update, session } = ctx;
  const [pw, setPw] = useState({ a: '', b: '', c: '' });
  const [msg, setMsg] = useState('');

  const doPw = async (e) => {
    e.preventDefault(); setMsg('');
    if (pw.b !== pw.c) return setMsg('Las contraseñas nuevas no coinciden.');
    try { await changePassword(session, pw.a, pw.b); setMsg('✓ Contraseña cambiada.'); setPw({ a: '', b: '', c: '' }); } catch (x) { setMsg(x.message); }
  };
  const exportar = () => {
    const blob = new Blob([JSON.stringify({ opo: opo.id, data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `progreso-${opo.id}-${new Date().toLocaleDateString('sv-SE')}.json`;
    a.click();
  };
  const importar = (e) => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then((t) => {
      try {
        const j = JSON.parse(t);
        if (j.opo !== opo.id) { setMsg('Este archivo es de otra oposición: cambia primero a ella.'); return; }
        update(() => ({ ...emptyProgress(opo), ...j.data }));
        setMsg('✓ Progreso importado.');
      } catch { setMsg('Archivo no válido.'); }
    });
  };

  return (
    <div className="stack">
      <section className="card">
        <h3>Oposición activa</h3>
        {OPOSICIONES.map((o) => (
          <label key={o.id} className="radio">
            <input type="radio" checked={o.id === opo.id} onChange={() => ctx.setOpo(o.id)} />
            <span><b>{o.nombre}</b><br /><span className="small muted">{o.convocatoria}</span></span>
          </label>
        ))}
        <p className="small muted">El progreso de cada oposición se guarda por separado.</p>
      </section>
      <section className="card">
        <h3>Planificación</h3>
        <label>Fecha del examen
          <input type="date" value={data.settings.examDate} onChange={(e) => update((d) => { d.settings.examDate = e.target.value; return d; })} />
        </label>
        <label>Objetivo diario (minutos)
          <input type="number" min="10" step="10" value={data.settings.dailyGoal} onChange={(e) => update((d) => { d.settings.dailyGoal = Number(e.target.value) || 60; return d; })} />
        </label>
      </section>
      <section className="card">
        <h3>Lectura</h3>
        <label className="row between"><span>Modo oscuro</span><input type="checkbox" checked={ctx.dark} onChange={(e) => ctx.setDark(e.target.checked)} /></label>
        <label>Tamaño de letra
          <input type="range" min="0.9" max="1.4" step="0.05" value={ctx.fontScale} onChange={(e) => ctx.setFontScale(Number(e.target.value))} />
        </label>
      </section>
      <section className="card">
        <h3>Cuenta</h3>
        <p className="small muted">Usuario: <b>{session.username}</b> · {CLOUD ? 'Progreso sincronizado en la nube' : 'Modo local (solo este dispositivo)'}</p>
        <form onSubmit={doPw} className="stack tight">
          <input type="password" placeholder="Contraseña actual" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} autoComplete="current-password" />
          <input type="password" placeholder="Nueva contraseña (mín. 8)" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} autoComplete="new-password" />
          <input type="password" placeholder="Repite la nueva contraseña" value={pw.c} onChange={(e) => setPw({ ...pw, c: e.target.value })} autoComplete="new-password" />
          <button className="btn">Cambiar contraseña</button>
        </form>
        {msg && <p className="small">{msg}</p>}
      </section>
      <section className="card">
        <h3>Copia de seguridad</h3>
        <div className="row gap">
          <button className="btn" onClick={exportar}>Exportar progreso</button>
          <label className="btn">Importar<input type="file" accept="application/json" hidden onChange={importar} /></label>
        </div>
      </section>
      <button className="btn danger" onClick={ctx.logout}>Cerrar sesión</button>
    </div>
  );
}
