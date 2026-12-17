# Oposiciones

App de estudio de oposiciones (iPad, móvil y ordenador) con login, progreso en la nube y dos oposiciones:

- **Defensa · TS Laboratorio Clínico y Biomédico** (Red Sanitaria Militar, OEP 2026, BOE 1-12-2026) — 45 temas.
- **SERMAS · TS Anatomía Patológica** — 40 temas.

Pantallas: Inicio, Temario (lector + test por tema), Repaso (repetición espaciada), Simulacro (formato real con cronómetro y penalización), Progreso (gráficas) y Ajustes.

## 1. Base de datos y login (Supabase, gratis)

1. Crea una cuenta en <https://supabase.com> y un proyecto nuevo (región *West EU*).
2. **SQL Editor → New query**: pega el contenido de `supabase/schema.sql` y pulsa **Run**.
3. **Authentication → Sign In / Providers → Email**: desactiva *Confirm email*. En **Authentication → Settings** desactiva *Allow new users to sign up* (nadie más podrá registrarse).
4. **Authentication → Users → Add user → Create new user**:
   - Email: `andrea@opo-andrea.app` (en la app se entra solo con `andrea`).
   - Contraseña: la que quieras (podrá cambiarla luego desde Ajustes).
   - Marca *Auto Confirm User*.
5. **Project Settings → API**: copia **Project URL** y la clave **anon public**.

> La clave *anon* es pública por diseño: la seguridad la dan las políticas RLS de `schema.sql` (cada usuaria solo ve su progreso).

## 2. Publicar en GitHub Pages (gratis)

1. Crea un repositorio (puede ser privado con GitHub Pro; si no, público: el progreso de Andrea **no** está en el repo, sino en Supabase).
2. Sube este proyecto a la rama `main`.
3. **Settings → Pages → Source: GitHub Actions**.
4. **Settings → Secrets and variables → Actions → Variables**: crea `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los valores del paso 1.5.
5. Cada `push` a `main` publica la app en `https://<tu-usuario>.github.io/<repo>/ (ahora: https://joalme98.github.io/oposicion_AGB/)`.

En el iPad: abrir la web en Safari → Compartir → **Añadir a pantalla de inicio**.

## 3. Desarrollo local

```bash
npm install
cp .env.example .env   # y rellena los dos valores (o déjalos vacíos para modo local)
npm run dev
```

Sin las variables de Supabase la app funciona en **modo local** (el progreso se guarda solo en ese navegador).

## 4. Contenido

- Teoría: `src/content/<oposición>/tNN.md` (Markdown).
- Preguntas: `src/content/<oposición>/tNN.json`, una lista de objetos:

```json
{ "q": "Enunciado", "opts": ["a", "b", "c", "d"], "ok": 1, "exp": "Explicación" }
```

`ok` es el índice (0–3) de la opción correcta. Las opciones se barajan solas en cada test. Para añadir o corregir un tema basta con editar o crear su archivo; la app lo detecta al recompilar.

El índice de temas y el formato de examen de cada oposición están en `src/data/oposiciones.js`.
