import { createClient } from '@supabase/supabase-js';
import { CLOUD, SUPABASE_URL, SUPABASE_ANON_KEY, USER_EMAIL_DOMAIN } from './config.js';

export const supabase = CLOUD
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;

const toEmail = (u) => (u.includes('@') ? u.trim().toLowerCase() : `${u.trim().toLowerCase()}@${USER_EMAIL_DOMAIN}`);
export const toUsername = (email) => (email || '').replace(`@${USER_EMAIL_DOMAIN}`, '');

// ---------- Modo local (sin Supabase): un usuario con contraseña guardada como hash en este navegador ----------
const LOCAL_USERS = 'opo.localUsers';
const LOCAL_SESSION = 'opo.localSession';
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const readJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

export async function getSession() {
  if (CLOUD) {
    const { data } = await supabase.auth.getSession();
    const u = data.session?.user;
    return u ? { id: u.id, username: toUsername(u.email) } : null;
  }
  return readJSON(LOCAL_SESSION, null);
}

export async function login(username, password) {
  if (!username || !password) throw new Error('Escribe usuario y contraseña.');
  if (CLOUD) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: toEmail(username), password });
    if (error) throw new Error(error.message.includes('Invalid') ? 'Usuario o contraseña incorrectos.' : error.message);
    return { id: data.user.id, username: toUsername(data.user.email) };
  }
  const users = readJSON(LOCAL_USERS, {});
  const key = username.trim().toLowerCase();
  const hash = await sha256(key + ':' + password);
  if (!users[key]) {
    // Primer acceso en modo local: se crea el usuario con esa contraseña.
    users[key] = hash;
    writeJSON(LOCAL_USERS, users);
  } else if (users[key] !== hash) throw new Error('Usuario o contraseña incorrectos.');
  const s = { id: 'local-' + key, username: key };
  writeJSON(LOCAL_SESSION, s);
  return s;
}

export async function logout() {
  if (CLOUD) await supabase.auth.signOut();
  localStorage.removeItem(LOCAL_SESSION);
}

export async function changePassword(session, current, next) {
  if (!next || next.length < 8) throw new Error('La nueva contraseña debe tener al menos 8 caracteres.');
  if (CLOUD) {
    const { error: e1 } = await supabase.auth.signInWithPassword({ email: toEmail(session.username), password: current });
    if (e1) throw new Error('La contraseña actual no es correcta.');
    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) throw new Error(error.message);
    return;
  }
  const users = readJSON(LOCAL_USERS, {});
  if (users[session.username] !== (await sha256(session.username + ':' + current))) throw new Error('La contraseña actual no es correcta.');
  users[session.username] = await sha256(session.username + ':' + next);
  writeJSON(LOCAL_USERS, users);
}
