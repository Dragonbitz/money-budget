# Money Budget

App para llevar la economía **personal** y la del estudio **DOME**. Es una **PWA**: una web
que se instala en el iPhone desde Safari y luego funciona como una app normal, incluso sin internet.

**Tus datos viven solo en el teléfono.** Cloudflare solo guarda el programa (la "libreta en
blanco"); lo que escribes en ella no sale nunca del iPhone. Por eso es importante la **copia
semanal** en iCloud.

---

## Instalarla en el iPhone

1. Abre la dirección de la app en **Safari** (no en Chrome).
2. Pulsa el botón **Compartir** (el cuadrado con la flecha hacia arriba).
3. Elige **«Añadir a pantalla de inicio»** → **Añadir**.
4. Abre siempre la app desde ese icono, no desde Safari: los datos de la app instalada y
   los de Safari son cajones distintos.

> ⚠️ **Si borras el icono de la pantalla de inicio, se borran los datos.** Haz copia antes.

## Copia de seguridad (cada semana)

1. **Ajustes → Hacer copia ahora.**
2. En el menú que aparece, elige **«Guardar en Archivos» → iCloud Drive** (por ejemplo, en una
   carpeta "Money Budget").
3. Si llevas 7 días sin copia, la pantalla de inicio te lo recuerda.

**Restaurar** (por ejemplo, en un iPhone nuevo): instala la app, ve a **Ajustes → Restaurar
desde una copia** y elige el archivo más reciente de iCloud Drive. Ojo: sustituye todo lo que
haya en la app en ese momento.

> La copia va atada a la dirección web de la app. Si algún día cambia la dirección, la app
> aparecerá vacía: instálala de nuevo y restaura la última copia.

---

## Publicar en Cloudflare (solo la primera vez)

Igual que la web del estudio: Cloudflare se conecta a este repositorio y, cada vez que se
suben cambios, construye la app y la publica en un par de minutos.

1. Entra en **dash.cloudflare.com → Workers & Pages → Create → Import a repository**.
2. Elige el repositorio **money-budget**.
3. Ajustes:

| Ajuste en Cloudflare | Valor |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Variable de compilación | `NODE_VERSION` = `22` |

4. Al terminar te dará una dirección gratuita del tipo `money-budget.TU-NOMBRE.workers.dev`.
   **Esa es la dirección de tu app: no la cambies después.**

Cuando haya una versión nueva, la app te mostrará el aviso **«Hay una versión nueva»**:
pulsa **Actualizar** cuando no estés a mitad de apuntar algo.

---

## Para el que programe

```bash
npm install
npm run dev       # versión de prueba en http://localhost:5173
npm run build     # genera la app final en dist/
npm run preview   # sirve la app final (con service worker) en http://localhost:4173
npm run icons     # vuelve a generar los iconos desde scripts/generar-iconos.mjs
```

Stack: Vite + React + TypeScript + Tailwind, `vite-plugin-pwa` (service worker) y **Dexie**
(base de datos IndexedDB dentro del navegador). Sin servidor, sin cuentas, sin claves.

| Carpeta / archivo | Qué hay |
|---|---|
| `src/db/db.ts` | La base de datos del teléfono (tablas y primera carga) |
| `src/db/semilla.ts` | Cuentas y categorías por defecto |
| `src/db/acciones.ts` | Crear, editar y borrar movimientos; saldo inicial |
| `src/db/resumen.ts` | Cálculo de ingresos, gastos, saldo y disponible |
| `src/db/copia.ts` | Exportar e importar la copia de seguridad (.json) |
| `src/db/fijos.ts` | Gastos fijos: se apuntan al abrir la app, sin duplicar (tabla `generados`) |
| `src/screens/` | Pantallas: Inicio, Movimientos, Categorías, Ajustes |
| `src/components/GastosFijos.tsx` | Lista y editor de gastos fijos |
| `src/components/EditorCategorias.tsx` | Crear, renombrar, ordenar y borrar categorías |
| `src/components/HojaSueldo.tsx` | Pasar dinero de DOME a Personal |
| `src/components/HojaMovimiento.tsx` | Añadir/editar gasto o ingreso |
| `src/lib/money.ts` | Formato `1.234,56 €` (el dinero se guarda en céntimos) |

### Reglas de cálculo

- **Saldo** = ingresos − gastos hasta hoy (incluye el saldo inicial).
- **Disponible** = saldo − lo apartado en huchas (objetivos, impuestos, inversiones; fase 3).
- El **saldo inicial** suma al saldo pero no cuenta como ingreso del mes.
- En el total conjunto, el **salario del estudio** (transferencia) no cuenta doble.
- **Sueldo** = dos movimientos con la misma `transferencia` (gasto "Sueldo" en DOME e ingreso
  "Salario" en Personal). Se editan y se borran juntos. Esas dos categorías no se pueden borrar.
- **Gastos fijos**: cada regla + mes se apunta una sola vez (tabla `generados`). Si borras un
  movimiento apuntado por una regla, no vuelve a aparecer. Al reactivar una regla en pausa no
  se rellenan los meses en pausa. Días 29–31 en meses cortos → último día del mes.

---

## Decisiones (cambios respecto al briefing inicial)

- **Todo en el teléfono**, sin login ni Supabase. Copia semanal manual a iCloud.
- **Hosting en Cloudflare** (no Vercel), con dirección gratuita `workers.dev`.
- **Inversiones sin precios en directo**: funcionan como una hucha. Se apunta cada aportación
  (acción, fecha, importe). Al vender: lo recibido y la ganancia/pérdida que indique el broker;
  lo aportado sale de la hucha y la ganancia entra como ingreso (o la pérdida como gasto).
- **Pagado a Hacienda** con concepto (**IVA, IRPF u Otro**): baja la hucha y crea a la vez el
  gasto en la categoría Impuestos de DOME, sin duplicar.
- Cuentas: **Personal** y **DOME**, con categorías propias para cada una. **Suscripciones**
  existe en las dos: en Personal para ocio (Netflix, Spotify…) y en DOME para apps de trabajo
  (Claude, Adobe…).
- **Empezar de cero**: no se importa el historial de la app anterior. Cada cuenta arranca con
  su saldo inicial real del banco. Las inversiones ya hechas se añadirán en la fase 3 como
  "ya invertido antes de empezar".

## Estado

- [x] Fase 1: app instalable, cuentas, categorías, añadir/editar/borrar movimientos,
      inicio con resumen por cuenta, saldo inicial, copia de seguridad.
- [x] Fase 2: pestaña Categorías (reparto del mes y editor), gastos fijos automáticos,
      sueldo DOME → Personal (automático y puntual) y rodajes con nombre.
- [ ] Fase 3: objetivos de ahorro, hucha de impuestos (IVA/IRPF), hucha de inversiones
      (con lo ya invertido antes de empezar).
- [ ] Fase 4: estadísticas y pulido.
