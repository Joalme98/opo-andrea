// Configuración de Supabase. Rellena estos dos valores (o crea un archivo .env con
// VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY) con los datos de tu proyecto:
// Supabase → Project Settings → API → "Project URL" y "anon public key".
// Si se dejan vacíos, la app funciona en MODO LOCAL: guarda el progreso solo en este navegador.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://qikdksbjzbdzwfqcugda.supabase.co';
// Clave publicable (pública por diseño: la seguridad la dan las políticas RLS de supabase/schema.sql)
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_HsFFsuW2RDd62rPJjtp_dQ_RrEz8Abp';

// Dominio ficticio para convertir el usuario ("andrea") en el email que pide Supabase.
export const USER_EMAIL_DOMAIN = 'opo-andrea.app';

// VITE_LOCAL=1 fuerza el modo local (vista previa sin base de datos)
export const CLOUD = !import.meta.env.VITE_LOCAL && Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
