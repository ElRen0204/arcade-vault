# SPEC 01 — MVP de Arcade Vault: las cinco pantallas del prototipo

> **Status:** implemented
> **Depends on:** None (parte del scaffold con el tema global de la rama `01-styles`)
> **Date:** 2026-11-30
> **Objective:** Portar a Next.js (App Router, rutas reales) las pantallas Biblioteca, Detalle, Reproductor, Auth y Salón de la Fama de `references/templates/`, con datos mock y persistencia en localStorage.

---

## Por qué existe esta spec

El prototipo de `references/templates/` es un SPA con React por CDN, router por `location.hash` y datos en `window.*`. Esta spec lo convierte en una app Next.js real manteniendo el aspecto y el comportamiento del prototipo, sin añadir backend ni juegos reales. Es la base sobre la que se apoyarán las specs futuras (juegos jugables, backend, etc.).

---

## Alcance

**Dentro:**

- Rutas del App Router: `/` (Biblioteca), `/juegos/[id]` (Detalle), `/juegos/[id]/jugar` (Reproductor), `/auth` (Auth) y `/salon` (Salón de la Fama).
- Navegación (`Nav`) con menú móvil, y pie de página, ambos en `app/layout.tsx`.
- Biblioteca: hero, búsqueda por nombre, chips de categoría, grilla de tarjetas con efecto tilt, estado vacío "NO HAY RESULTADOS".
- Detalle: portada, etiquetas, descripción larga, franja de estadísticas, botones JUGAR AHORA / VOLVER AL VAULT y ranking lateral.
- Reproductor: HUD (jugador, puntuación, vidas, nivel), pausa/reanudar, FIN, SALIR, arena decorativa dentro del marco CRT, modal de fin de juego con guardado de puntuación, JUGAR DE NUEVO y VOLVER AL VAULT. La puntuación es **simulada** (suma aleatoria por intervalo), igual que el prototipo.
- Auth: pestañas INICIAR SESIÓN / CREAR CUENTA, formulario sin validación de credenciales, JUGAR COMO INVITADO.
- Salón de la Fama: pestañas por juego, podio top 3, tabla de 12 filas y bloque "TU MEJOR MARCA" para el usuario logueado.
- Datos mock en módulos TypeScript (`GAMES`, `CATS`, `seededScores`) con tipos.
- Sesión mock y puntuaciones guardadas en `localStorage` (`av_user`, `av_scores`).
- Fusión de las puntuaciones guardadas con el ranking sembrado en Detalle y Salón.
- Textos en español, tal como en el prototipo.

**Fuera de alcance (para futuras specs):**

- Juegos reales y jugables (los 8 juegos siguen simulados).
- Backend, base de datos, autenticación real, validación de contraseña, OAuth con Google/GitHub (los botones quedan inertes).
- Ranking compartido entre usuarios o dispositivos.
- Sistema real de créditos (el contador `CRÉDITOS · 03` es un texto fijo).
- Tests automatizados (el repo no tiene framework de tests).
- Cambios al tema: `app/globals.css` ya está aplicado y no se modifica salvo que falte una clase del prototipo.
- Página 404 personalizada, SEO/metadata más allá del título básico, i18n.

---

## Modelo de datos

Los tipos nacen de las estructuras del prototipo. Ubicación: `lib/`.

```ts
// lib/games.ts
export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type GameColor = "cyan" | "magenta" | "yellow" | "green";

export type Game = {
  id: string;          // slug: "bloque-buster", "caida", ...
  title: string;
  short: string;
  long: string;
  cat: GameCategory;
  cover: string;       // clase CSS: "cover-bricks", "cover-tetro", ...
  color: GameColor;
  best: number;        // mejor puntuación global (mock)
  plays: string;       // "12.4K" (mock, texto)
};

export const GAMES: Game[];                               // los 8 juegos de data.jsx
export const CATS: ("TODOS" | GameCategory)[];            // ["TODOS","ARCADE","PUZZLE","SHOOTER","VERSUS"]
export function getGame(id: string): Game | undefined;
```

```ts
// lib/scores.ts
export type ScoreRow = { rank: number; name: string; score: number; date: string }; // date "dd/mm/yyyy"
export type SavedScore = { game: string; score: number; name: string; at: number };  // at = Date.now()

export function seededScores(seed: number, count?: number): ScoreRow[]; // determinista, copia de data.jsx
export function readSavedScores(): SavedScore[];                        // lee "av_scores", tolera JSON inválido
export function saveScore(entry: Omit<SavedScore, "at">): void;         // añade { ...entry, at: Date.now() }
export function mergeScores(seeded: ScoreRow[], saved: SavedScore[], limit: number): ScoreRow[];
export function bestFor(saved: SavedScore[], playerName: string): { score: number; at: number } | null;
```

```ts
// lib/session.tsx  (client)
export type User = { name: string }; // máx. 10 caracteres, mayúsculas
// <SessionProvider> expone { user: User | null, login(u: User | null), signOut() }
```

Convenciones:

- Claves de localStorage: `av_user` (JSON de `User`) y `av_scores` (JSON de `SavedScore[]`), idénticas al prototipo.
- Semillas del ranking sembrado, idénticas al prototipo: Detalle `id.length * 17 + 3` con 10 filas; Salón `id.length * 23 + 7` con 12 filas.
- Números con `toLocaleString("es-ES")`.
- `mergeScores` ordena de mayor a menor, recorta a `limit` y recalcula `rank` desde 1. Las filas guardadas usan `date` derivado de `at` en formato `dd/mm/yyyy`.
- "TU MEJOR MARCA": mayor `score` de `av_scores` del juego activo cuyo `name` coincide con `user.name`. Su rango se calcula contra la lista completa (sembrada + guardadas). Si no hay ninguna, el bloque no se muestra.
- Los datos sembrados son deterministas y renderizables en servidor; todo lo que lee `localStorage` se hidrata en cliente tras montar para evitar errores de hidratación.

---

## Plan de implementación

1. **Datos.** Crear `lib/games.ts` y `lib/scores.ts` (`seededScores`, `mergeScores`, `bestFor`, helpers de localStorage con `try/catch`). Verificación: `npx tsc --noEmit` pasa.
2. **Sesión y layout.** Crear `lib/session.tsx` (`SessionProvider`, hook `useSession`, lectura de `av_user` tras montar). Crear `components/nav.tsx` (enlaces, `CRÉDITOS · 03`, botón de sesión, panel móvil, estado activo con `usePathname`) y `components/footer.tsx`. Montarlos en `app/layout.tsx` dentro de `.av-app`. Verificación: `npm run dev` muestra nav y pie en `/` sin errores de consola.
3. **Biblioteca.** Crear `components/game-card.tsx` (tilt) y `components/library.tsx` (búsqueda + chips + estado vacío). Reemplazar `app/page.tsx` por hero + `Library`. Verificación: filtrar por texto y categoría cambia la grilla; clic en tarjeta navega a `/juegos/[id]`.
4. **Detalle.** Crear `app/juegos/[id]/page.tsx` (con `generateStaticParams`, `notFound()` si el id no existe) y `components/leaderboard.tsx` (cliente, fusiona puntuaciones guardadas). Verificación: `/juegos/caida` muestra datos del juego y 10 filas; un id inválido da 404.
5. **Reproductor.** Crear `app/juegos/[id]/jugar/page.tsx` y `components/game-player.tsx` (HUD, intervalo de 220 ms, pausa, FIN, SALIR, modal, guardado con `saveScore`). Verificación: la puntuación sube; PAUSA la detiene; FIN abre el modal; guardar escribe en `av_scores`.
6. **Auth.** Crear `app/auth/page.tsx` y `components/auth-form.tsx` (pestañas, campo de correo solo en CREAR CUENTA, submit → `login`, invitado → `login(null)`, redirección a `/`). Verificación: tras entrar, la nav muestra el nombre en mayúsculas; al pulsarlo se cierra sesión.
7. **Salón de la Fama.** Crear `app/salon/page.tsx` y `components/hall-of-fame.tsx` (pestañas por juego, podio, tabla de 12, bloque "TU MEJOR MARCA", botón VOLVER A LA BIBLIOTECA). Verificación: una puntuación guardada en el paso 5 aparece en el ranking del juego correspondiente.
8. **Actualizar `CLAUDE.md`.** Reflejar en la sección Status que las pantallas están portadas y la estructura de `components/` y `lib/`.

---

## Criterios de aceptación

- [ ] `npm run build` termina sin errores de TypeScript ni de Next.
- [ ] `npm run lint` no reporta errores.
- [ ] La consola del navegador no muestra errores ni avisos de hidratación en ninguna de las 5 rutas.
- [ ] `/` muestra las 8 tarjetas; escribir "caí" deja solo CAÍDA; elegir el chip SHOOTER deja INVASORES y ROCAS.
- [ ] Una búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
- [ ] Clic en una tarjeta o en su botón JUGAR navega a `/juegos/<id>`.
- [ ] `/juegos/<id>` muestra título, categoría, descripción larga, partidas, mejor global y 10 filas de ranking con #01–#03 resaltadas.
- [ ] `/juegos/inexistente` devuelve la página 404 de Next.
- [ ] JUGAR AHORA navega a `/juegos/<id>/jugar`; VOLVER AL VAULT navega a `/`.
- [ ] En el reproductor la puntuación aumenta cada ~220 ms; PAUSA la congela y muestra "EN PAUSA"; REANUDAR la reactiva.
- [ ] FIN abre el modal con la puntuación final; GUARDAR PUNTUACIÓN muestra "PUNTUACIÓN GUARDADA_" y añade una entrada a `localStorage["av_scores"]` con `game`, `score`, `name` y `at`.
- [ ] JUGAR DE NUEVO reinicia puntuación, vidas (3) y nivel (01); SALIR vuelve a `/juegos/<id>`.
- [ ] Un jugador sin sesión aparece como "INVITADO" en el HUD.
- [ ] En `/auth`, la pestaña CREAR CUENTA muestra el campo de correo y INICIAR SESIÓN no.
- [ ] Enviar el formulario con usuario "px_kai" guarda `{"name":"PX_KAI"}` en `av_user`, redirige a `/` y la nav muestra "PX_KAI ▾".
- [ ] Enviar con usuario vacío guarda "PLAYER1".
- [ ] JUGAR COMO INVITADO redirige a `/` sin sesión y la nav muestra "Iniciar Sesión".
- [ ] Pulsar el nombre de usuario en la nav cierra sesión y elimina `av_user`.
- [ ] Recargar la página conserva la sesión.
- [ ] `/salon` muestra una pestaña por cada uno de los 8 juegos, podio con 3 posiciones y tabla de 12 filas.
- [ ] Una puntuación guardada superior a la 5.ª fila del ranking sembrado aparece en `/juegos/<id>` y `/salon` para ese juego, con rangos recalculados.
- [ ] Con sesión y una puntuación guardada con el mismo nombre, "TU MEJOR MARCA" muestra la mayor de ellas; sin ninguna, el bloque no aparece; sin sesión, tampoco.
- [ ] En ancho ≤ 768 px aparece el botón `≡` y el panel móvil abre y cierra con su fondo.
- [ ] El enlace activo de la nav se resalta: Biblioteca en `/`, `/juegos/*` y `/juegos/*/jugar`; Salón en `/salon`.
- [ ] Con `av_scores` o `av_user` corruptos (JSON inválido) la app carga sin errores.

---

## Decisiones

- **Sí:** rutas reales del App Router en lugar de router por hash. URLs compartibles, 404 nativo y mejor encaje con Next y `cacheComponents`.
- **No:** SPA con hash como el prototipo. Desaprovecha el framework.
- **Sí:** slugs en español para las rutas (`/juegos`, `/jugar`, `/salon`, `/auth`), coherentes con el idioma de la interfaz.
- **Sí:** reproductor simulado como en el prototipo. El MVP valida el flujo completo; cada juego real es una spec propia.
- **No:** incluir un juego real en el MVP. Aumenta mucho el alcance y mezcla dos objetivos.
- **Sí:** auth y puntuaciones mock en `localStorage` con las mismas claves del prototipo. No hay backend que justificar todavía.
- **No:** backend/BD/auth real. Requiere decisiones propias (proveedor, esquema, seguridad) y va en otra spec.
- **Sí:** mezclar puntuaciones guardadas con el ranking sembrado, y calcular "TU MEJOR MARCA" desde datos reales. Así guardar una puntuación tiene efecto visible y se puede verificar el flujo.
- **No:** replicar la marca ficticia del prototipo (`rows[5].score - 2400`, fecha fija). Mostraría datos que no existen.
- **Sí:** el estado de sesión vive en un `SessionProvider` de cliente en el layout, para que Nav, Auth, Reproductor y Salón lo compartan sin pasar props.
- **Sí (decisión de implementación, no confirmada explícitamente):** conservar el comportamiento del prototipo donde un clic en el nombre de usuario cierra sesión, y mantener `CRÉDITOS · 03` como texto fijo.
- **Sí:** la lectura de `localStorage` ocurre tras montar el componente, no durante el render del servidor, para evitar discrepancias de hidratación.
- **Sí:** reutilizar las clases de `app/globals.css` (`.btn`, `.card`, `.av-nav`, `.crt`, `.modal`, `.leaderboard`, ...) en lugar de reescribir estilos con utilidades.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Errores de hidratación por leer `localStorage` o `Math.random` en el render | Lecturas en `useEffect`/tras montar; `seededScores` es determinista y no usa `Math.random`; el azar solo vive en el intervalo del reproductor. |
| `cacheComponents` exige envolver en `<Suspense>` el acceso dinámico (p. ej. `params`) | Usar `generateStaticParams` para los 8 ids y consultar `node_modules/next/dist/docs/01-app` antes de usar `params` como `Promise`. |
| `localStorage` no disponible o JSON corrupto | Helpers con `try/catch` que devuelven valores por defecto; la app funciona sin persistir. |
| Alguna clase del prototipo no esté en `app/globals.css` | Comparar con `references/templates/styles.css`; si falta, sincronizar ambos archivos (regla del CLAUDE.md). |
| El efecto de nivel del prototipo (`score % 2500 < 100`) puede incrementar el nivel varias veces seguidas | Mantenerlo tal cual al portar; si resulta errático, corregirlo en una spec posterior sin cambiar la API de datos. |

---

## Qué **no** está en esta spec

- Juegos reales y jugables.
- Backend, base de datos, autenticación real y OAuth.
- Ranking compartido entre usuarios.
- Créditos funcionales.
- Tests automatizados.
- Modificaciones al tema visual.

Cada uno de estos puntos, si se aborda, va en su propia spec.
