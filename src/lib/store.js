// Progreso de la usuaria: se guarda al instante en este dispositivo y se sincroniza con Supabase
// (tabla public.progress) en cuanto hay conexión. Si dos dispositivos se usan a la vez, se fusiona:
// por pregunta gana el último intento, por día se queda el máximo de minutos, y los simulacros se suman.
import { supabase } from './auth.js';
import { CLOUD } from './config.js';

export const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD en hora local

export function emptyProgress(opo) {
  return {
    settings: { examDate: opo?.examenPorDefecto || '', dailyGoal: 60 },
    temas: {},        // n -> { estado, at }
    preguntas: {},    // qid -> { box, due, ok, ko, last }
    simulacros: [],   // { id, fecha, tipo, total, aciertos, fallos, blancos, nota, notaMax, porTema }
    minutos: {},      // 'YYYY-MM-DD' -> minutos
    favoritos: {},    // n -> true
    actual: 1,        // tema en curso
    updatedAt: 0,
  };
}

const k = (userId, opoId) => `opo.progress.${userId}.${opoId}`;
const kDirty = (userId, opoId) => `opo.dirty.${userId}.${opoId}`;

export function loadLocal(userId, opo) {
  try {
    const raw = localStorage.getItem(k(userId, opo.id));
    if (raw) return { ...emptyProgress(opo), ...JSON.parse(raw) };
  } catch { /* nada */ }
  return emptyProgress(opo);
}

function saveLocal(userId, opoId, data, dirty) {
  try {
    localStorage.setItem(k(userId, opoId), JSON.stringify(data));
    if (dirty) localStorage.setItem(kDirty(userId, opoId), '1');
  } catch { /* nada */ }
}

export function merge(a, b) {
  if (!a) return b;
  if (!b) return a;
  const newer = (a.updatedAt || 0) >= (b.updatedAt || 0) ? a : b;
  const out = { ...newer };
  out.preguntas = { ...b.preguntas, ...a.preguntas };
  for (const id of Object.keys(b.preguntas || {})) {
    const x = a.preguntas?.[id], y = b.preguntas[id];
    out.preguntas[id] = !x ? y : (x.last || 0) >= (y.last || 0) ? x : y;
  }
  out.temas = { ...b.temas, ...a.temas };
  for (const n of Object.keys(b.temas || {})) {
    const x = a.temas?.[n], y = b.temas[n];
    out.temas[n] = !x ? y : (x.at || 0) >= (y.at || 0) ? x : y;
  }
  out.minutos = { ...b.minutos };
  for (const [d, m] of Object.entries(a.minutos || {})) out.minutos[d] = Math.max(m, out.minutos[d] || 0);
  const sims = new Map();
  [...(b.simulacros || []), ...(a.simulacros || [])].forEach((s) => sims.set(s.id, s));
  out.simulacros = [...sims.values()].sort((x, y) => x.fecha - y.fecha);
  out.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
  return out;
}

export async function fetchRemote(userId, opoId) {
  if (!CLOUD) return null;
  const { data, error } = await supabase.from('progress').select('data').eq('user_id', userId).eq('opo_id', opoId).maybeSingle();
  if (error) throw error;
  return data?.data || null;
}

async function pushRemote(userId, opoId, data) {
  if (!CLOUD) return true;
  const { error } = await supabase.from('progress').upsert({ user_id: userId, opo_id: opoId, data, updated_at: new Date().toISOString() });
  if (error) throw error;
  return true;
}

// Sincronizador con cola: guarda local siempre y sube con retardo; si falla, reintenta al volver la red.
export function createSync(userId, opoId, onStatus) {
  let timer = null;
  let latest = null;
  const flush = async () => {
    if (!latest) return;
    if (!CLOUD) { onStatus?.('local'); return; }
    if (!navigator.onLine) { onStatus?.('offline'); return; }
    try {
      onStatus?.('saving');
      const remote = await fetchRemote(userId, opoId);
      const merged = merge(latest, remote);
      await pushRemote(userId, opoId, merged);
      localStorage.removeItem(kDirty(userId, opoId));
      onStatus?.('saved');
    } catch (e) {
      console.warn('Sync error', e);
      onStatus?.('error');
    }
  };
  const onOnline = () => flush();
  window.addEventListener('online', onOnline);
  const interval = setInterval(() => {
    if (localStorage.getItem(kDirty(userId, opoId))) flush();
  }, 30000);
  return {
    save(data) {
      latest = data;
      saveLocal(userId, opoId, data, true);
      clearTimeout(timer);
      timer = setTimeout(flush, 1500);
    },
    flushNow: flush,
    dispose() { clearTimeout(timer); clearInterval(interval); window.removeEventListener('online', onOnline); flush(); },
  };
}

// Preferencias globales del dispositivo (oposición activa, modo oscuro, tamaño de letra)
export const prefs = {
  get(key, def) { try { const v = localStorage.getItem('opo.pref.' + key); return v == null ? def : JSON.parse(v); } catch { return def; } },
  set(key, v) { try { localStorage.setItem('opo.pref.' + key, JSON.stringify(v)); } catch { /* nada */ } },
};
