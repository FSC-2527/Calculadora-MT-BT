# Calculadora de Ingeniería Eléctrica (BT y MT/AT)

Aplicación web progresiva (PWA, funciona sin conexión) para cálculos eléctricos de
baja y media tensión conforme a la normativa española. Cada resultado muestra la
fórmula, la sustitución de valores, el resultado y la referencia normativa, con
indicación **CUMPLE / NO CUMPLE**.

> ⚠️ Herramienta de apoyo al cálculo. Los valores marcados como **VERIFICAR** están
> pendientes de contrastar con la norma original. El técnico firmante es
> responsable de revisar los resultados.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Estructura, motor BT 1–5 (magnitudes, sección, caída de tensión, cortocircuito, protecciones), interfaz básica, PWA mínima | ✅ |
| 2 | BT 6–10 (conductor de protección y neutro, previsión de cargas ITC-BT-10, reactiva, puesta a tierra, tubos ITC-BT-21) + memoria PDF (pdfmake) y Excel (ExcelJS); tablas ITC-BT-07/10/14/18/21 contrastadas con el texto oficial | ✅ |
| 3 | MT/AT: intensidad admisible de cables subterráneos (ITC-LAT 06), caída de tensión y pérdidas (ITC-LAT 07), cortocircuito (UNE-EN 60909), solicitación térmica de conductor y pantalla, transformadores, puesta a tierra de CT (UNESA, ITC-RAT 13, criterios FYZ30000 de e-distribución) y sistema por unidad | ✅ |
| 5 | Líneas aéreas MT: cálculo mecánico de conductores (ITC-LAT 07 ap. 3): hipótesis de la tabla 4 por zona, EDS/CHS, vano de regulación, flechas máximas y tabla de tendido; conductores normalizados de e-distribución (GdI AYZ10000) y validación contra sus tablas | ✅ |
| 4 | Proyectos e historial en IndexedDB (reabrir y editar cálculos), memoria PDF/Excel del proyecto completo, copia de seguridad JSON, PWA offline completa (precaché de exportadores, aviso de versión nueva, instalación, iconos), buscador de módulos, página de estado de la normativa | ✅ |

## Requisitos

- Node.js ≥ 20 (probado con Node 22)
- npm ≥ 10

## Instalación y ejecución

```bash
npm install
npm run dev          # servidor de desarrollo en http://localhost:5173
npm test             # tests del motor de cálculo (Vitest)
npm run coverage     # cobertura del motor
npm run typecheck    # comprobación de tipos
npm run lint         # análisis estático (oxlint; TypeScript 7 no es compatible con typescript-eslint)
npm run e2e          # pruebas de navegador y accesibilidad (Playwright + axe) sobre la build
npm run verificar    # tipos + lint + tests + build
npm run build        # compilación de producción en dist/
npm run preview      # sirve dist/ en http://localhost:4173
npm run normativa:pendientes   # lista de valores normativos a VERIFICAR
```

## Uso personal (sin publicación)

La aplicación es estática (no tiene servidor ni envía datos a ninguna parte) y **no se publica
automáticamente**: el flujo `.github/workflows/ci.yml` solo verifica tipos, lint, tests, build,
pruebas de navegador y accesibilidad, y guarda la build (`dist/`) como artefacto privado del
repositorio («aplicacion-dist», 30 días).

- **Versión de un solo archivo HTML (la más sencilla):** `npm run build:html` genera
  `dist-html/Calculadora-MT-BT.html` (≈ 5 MB) con todo dentro. Se abre con doble clic en Chrome o
  Edge, sin instalar nada ni conexión. Los proyectos se guardan en el navegador de ese PC.
  También se genera en cada cambio como artefacto privado «Calculadora-MT-BT-html» del CI.
- **En el ordenador:** `npm install` y después `npm run build && npm run preview`; abrir
  `http://localhost:4173`. Funciona sin conexión.
- **En el móvil, solo para el titular:** publicar `dist/` en un hosting con control de acceso,
  por ejemplo Cloudflare Pages (build `npm run build`, salida `dist`) protegido con
  Cloudflare Access (inicio de sesión limitado a tu correo). Las rutas usan `#/` (HashRouter) y
  la build usa base relativa (`base: './'`), así que no hace falta configurar redirecciones.

Para instalarla en el móvil: abrir la URL en Chrome (botón «Instalar» de la cabecera) o en
Safari → Compartir → «Añadir a pantalla de inicio». Tras la primera visita todo funciona sin
conexión, incluidas las memorias PDF y Excel. Cuando se publica una versión nueva aparece el
aviso «Hay una versión nueva» con el botón *Actualizar*.

Los iconos PNG se regeneran desde `public/icon.svg` con `node scripts/generar-iconos.cjs`.

## Proyectos, historial y copia de seguridad

- **Historial**: cada cálculo realizado se guarda automáticamente (últimos 50).
- **Proyectos**: «Guardar en proyecto» en cualquier resultado. Se guarda el formulario y el
  resultado completo, de modo que el cálculo se reabre tal cual, se puede modificar y
  «Actualizar». El proyecto genera la **memoria PDF completa** (portada, índice-resumen con
  CUMPLE/NO CUMPLE y un capítulo por cálculo) y un **Excel** con una hoja por cálculo.
- **Los datos solo están en el navegador del dispositivo** (IndexedDB). La aplicación pide
  almacenamiento persistente, pero conviene exportar la **copia de seguridad (JSON)** de cada
  proyecto e importarla en otro equipo cuando haga falta. Borrar los datos del sitio en el
  navegador elimina los proyectos.

## Arquitectura

```
src/
  core/                 MOTOR DE CÁLCULO — funciones puras, sin React ni navegador
    comun/              tipos Resultado/Paso/Comprobación, traza, unidades, formato, validación (Zod)
    bt/<módulo>/        <módulo>.ts + <módulo>.test.ts
    mt/<módulo>/        intensidad admisible, caída, cortocircuito, solicitación térmica, transformador, tierra CT, p.u.
  data/normativa/       TABLAS NORMATIVAS revisables (con fuente y estado)
    comun/              conductores (UNE-EN 60228, k, temperaturas), factor c (UNE-EN 60909)
    bt/                 intensidades admisibles, factores de corrección, ITC-BT-07, límites ΔU, protecciones
    mt/                 ITC-LAT 06/07, ITC-RAT 13, criterios Endesa (FYZ30000)
  features/<módulo>/    páginas de la interfaz (sólo formulario y presentación)
    comun/registro.tsx  useEstado/useFormulario/useLista: estado de formulario guardable y restaurable
    proyectos/          páginas Proyectos, Proyecto e Historial
    normativa/          catálogo de tablas normativas y su estado
  export/               memoria PDF (pdfmake) y Excel (ExcelJS), por cálculo y por proyecto
  components/           campos con unidad, panel de resultados, fórmulas KaTeX
  store/                Zustand: preferencias y datos encadenados entre cálculos
    proyectos/          repositorio IndexedDB (idb): proyectos, cálculos, historial, importar/exportar
  app/                  rutas, menú, tema claro/oscuro
scripts/                normativa-pendientes.ts, generar-iconos.cjs
```

### Contrato del motor

Todas las funciones de cálculo tienen la forma `calcularX(entrada) → Resultado<O>`:

```ts
interface Resultado<O> {
  valores: O;                    // resultados numéricos tipados
  pasos: Paso[];                 // símbolo, fórmula y sustitución (LaTeX), valor, unidad, referencia
  comprobaciones: Comprobacion[];// valor, operador, límite, cumple, referencia
  avisos: Aviso[];               // info | advertencia | verificar
  cumple: boolean;
  normativa: string[];           // normas y tablas usadas
}
```

Las páginas guardan su estado con `useEstado(clave, inicial)` (en lugar de `useState`),
`useFormulario` y `useLista`: así cualquier módulo nuevo se puede guardar en proyectos sin código adicional.

La entrada se valida con el esquema Zod del módulo (mensajes en español); la misma
validación se usa en la interfaz. El motor trabaja en unidades SI (V, A, W, Ω, m, s; secciones en mm²).

### Datos normativos

Cada tabla de `src/data/normativa` es un `TablaNormativa<T>` con `fuente`, `apartado`,
`estado` (`'confirmado' | 'VERIFICAR'`) y `notas`. Si un cálculo usa una tabla en estado
`VERIFICAR`, el resultado muestra un aviso. Al revisar una tabla, cambie su estado a
`'confirmado'` y rellene `revision: { por, fecha }`.

### Encadenado de cálculos

Desde *Sección* y *Cortocircuito* se pueden enviar Ib, Iz, la sección, la Icc máxima y la Icc mínima
a *Protecciones* («Usar en Protecciones →»). Los datos enviados se muestran con su origen.

## Tests

Cada módulo incluye al menos un caso resuelto a mano, documentado en el propio test
con su desarrollo. Además, `src/core/latex.test.ts` comprueba que todo el LaTeX que genera el
motor se renderiza sin errores.

Pruebas de navegador (`e2e/`, Playwright, perfiles móvil y escritorio en modo oscuro):
carga de todos los módulos, cálculo y memorias PDF/Excel, encadenado MT → transformador → BT,
ciclo completo de proyectos (guardar, reabrir, actualizar, exportar, importar), funcionamiento
sin conexión y auditoría WCAG 2.1 AA con axe-core. Si el Chromium no está en la caché de
Playwright, indique su ruta con `PW_CHROMIUM=/ruta/a/chromium npm run e2e`.
