import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getSession, logout } from './lib/auth.js';
import { CLOUD } from './lib/config.js';
import { createSync, fetchRemote, loadLocal, merge, prefs, today } from './lib/store.js';
import { OPOSICIONES, getOpo } from './data/oposiciones.js';
import Login from './screens/Login.jsx';
import Inicio from './screens/Inicio.jsx';
import Temario from './screens/Temario.jsx';
import Repaso from './screens/Repaso.jsx';
import Simulacro from './screens/Simulacro.jsx';
import Progreso from './screens/Progreso.jsx';
import Ajustes from './screens/Ajustes.jsx';

const TABS = [
  { id: 'inicio', label: 'Inicio', icon: '🏠' },
  { id: 'temario', label: 'Temario', icon: '📚' },
  { id: 'repaso', label: 'Repaso', icon: '🔁' },
  { id: 'simulacro', label: 'Simulacro', icon: '⏱️' },
  { id: 'progreso', label: 'Progreso', icon: '📈' },
  { id: 'ajustes', label: 'Ajustes', icon: '⚙️' },
];

// Navegación por hash (#/temario/12) para que funcione en GitHub Pages sin configurar nada
function useHashRoute() {
  const parse = () => (decodeURIComponent(window.location.hash.replace(/^#\/?/, '')) || 'inicio').split(/[-/]/);
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((path) => { window.location.hash = '#' + path.replace('/', '-'); window.scrollTo(0, 0); }, []);
  return [route, go];
}

export default function App() {
  const [session, setSession] = useState(undefined);
  const [opoId, setOpoId] = useState(() => prefs.get('opo', 'defensa-lab'));
  const [dark, setDark] = useState(() => prefs.get('dark', false));
  const [fontScale, setFontScale] = useState(() => prefs.get('font', 1));
  const [data, setData] = useState(null);
  const [sync, setSyncStatus] = useState(CLOUD ? 'saved' : 'local');
  const syncRef = useRef(null);
  const [route, go] = useHashRoute();
  const opo = getOpo(opoId);

  useEffect(() => { getSession().then(setSession); }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.style.setProperty('--font-scale', fontScale);
  }, [dark, fontScale]);

  // Cargar progreso de la oposición activa (local al instante + remoto fusionado)
  useEffect(() => {
    if (!session) return;
    const local = loadLocal(session.id, opo);
    setData(local);
    syncRef.current?.dispose();
    syncRef.current = createSync(session.id, opo.id, setSyncStatus);
    let cancelled = false;
    fetchRemote(session.id, opo.id)
      .then((remote) => {
        if (cancelled || !remote) return;
        setData((cur) => {
          const m = merge(cur, remote);
          return m;
        });
      })
      .catch(() => setSyncStatus('offline'));
    return () => { cancelled = true; };
  }, [session, opo.id]);

  useEffect(() => () => syncRef.current?.dispose(), []);

  const update = useCallback((fn) => {
    setData((cur) => {
      const next = { ...fn(structuredClone(cur)), updatedAt: Date.now() };
      syncRef.current?.save(next);
      return next;
    });
  }, []);

  // Cronómetro de estudio: suma minutos mientras la app está visible y se ha usado en los últimos 5 min
  const lastActivity = useRef(Date.now());
  useEffect(() => {
    const mark = () => { lastActivity.current = Date.now(); };
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((e) => window.addEventListener(e, mark, { passive: true }));
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible' || Date.now() - lastActivity.current > 5 * 60000) return;
      update((d) => { const day = today(); d.minutos[day] = (d.minutos[day] || 0) + 1; return d; });
    }, 60000);
    return () => { clearInterval(t); ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((e) => window.removeEventListener(e, mark)); };
  }, [update, session]);

  const ctx = useMemo(() => ({
    opo, data, update, go, route, session, dark, fontScale,
    setOpo: (id) => { prefs.set('opo', id); setOpoId(id); },
    setDark: (v) => { prefs.set('dark', v); setDark(v); },
    setFontScale: (v) => { prefs.set('font', v); setFontScale(v); },
    logout: async () => { await syncRef.current?.flushNow(); await logout(); setSession(null); setData(null); },
  }), [opo, data, update, go, route, session, dark, fontScale]);

  if (session === undefined) return <div className="splash">Cargando…</div>;
  if (!session) return <Login onLogin={setSession} />;
  if (!data) return <div className="splash">Cargando tu progreso…</div>;

  const tab = TABS.find((t) => t.id === route[0]) ? route[0] : 'inicio';
  const Screen = { inicio: Inicio, temario: Temario, repaso: Repaso, simulacro: Simulacro, progreso: Progreso, ajustes: Ajustes }[tab];
  const syncLabel = { saved: '✓ Guardado', saving: 'Guardando…', offline: 'Sin conexión · se guarda al volver', error: 'Error al guardar · reintentando', local: 'Modo local' }[sync];

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <div className="brand">Oposiciones</div>
          <select className="opo-select" value={opo.id} onChange={(e) => ctx.setOpo(e.target.value)} aria-label="Oposición activa">
            {OPOSICIONES.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
          </select>
        </div>
        <span className={'sync sync-' + sync}>{syncLabel}</span>
      </header>
      <main className="content"><Screen ctx={ctx} /></main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={t.id === tab ? 'on' : ''} onClick={() => go(t.id)}>
            <span className="ti">{t.icon}</span><span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
