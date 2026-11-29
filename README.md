# FormAI Web App

## Summary

**FormAI** es una plataforma de seguimiento de entrenamientos personalizados en gimnasios que conecta
a **entrenadores personales** con sus **clientes**. Centraliza la gestión de la cartera de atletas, la
prescripción de rutinas y el seguimiento de lo que se ejecuta, y reemplaza las hojas de
cálculo y los chats informales. La web incorpora la administración del catálogo de máquinas, sus guías
y los reportes del reconocimiento por IA de la app móvil.

Este repositorio es la **aplicación web (SPA)**. En esta entrega la usa:

- **Entrenadores**: gestionan clientes, ejercicios y rutinas, vinculan máquinas y supervisan el progreso y el uso del reconocimiento.
- **Administradores**: registran y retiran máquinas, revisan y publican guías, configuran el reconocimiento y consultan su precisión.

### Ecosistema FormAI

| Repositorio | Qué es | Quién lo usa |
|---|---|---|
| `formai-web-app` (este) | SPA React servida por Caddy | Entrenador / administrador |
| `formai-mobile-app` | App React Native (iOS/Android) | Cliente / atleta |
| `formai-api` | Backend Spring Boot (monolito modular DDD) | Ambas apps vía `/api` |

## Stack

| Capa | Tecnología | Versión |
|---|---|---|
| UI | React + React DOM | **19.3.0** |
| Build / dev server | Vite (`@vitejs/plugin-react`) | 8.3 |
| Estilos | Tailwind CSS (`@tailwindcss/vite`, configuración CSS-first) | **4.3.3** |
| Lenguaje | TypeScript | 6.0 |
| Lint | oxlint | 1.x |
| Tests | Vitest + Testing Library (entorno jsdom) | 5.0 / 16.3 |
| Tipografía | Plus Jakarta Sans Variable (`@fontsource-variable`) | 5.3 |
| Íconos | Material Symbols Rounded, peso 400 (`@material-symbols/font-400`) | 0.47 |
| Utilidades de clases | `clsx` + `tailwind-merge` | 2.1 / 3.7 |
| Backend (contexto) | Spring Boot · PostgreSQL · Caddy (HTTPS, `/api`, `/media`) | — |

## Features

**Rol Entrenador**

- Registro, inicio de sesión y recuperación de contraseña por correo. La sesión usa cookies `httpOnly`: el token de acceso dura 30 minutos y se renueva de forma transparente. Se restaura tras recargar la página o abrir otra pestaña; también se puede cerrar sesión.
- Gestión de clientes: alta solo con nombre y código de activación válido por 72 horas (el cliente elige su correo al activar la cuenta en la app móvil). El código se puede regenerar para cualquier cliente invitado. Listado con búsqueda y filtro por estado, hasta 100 clientes por carga y sin paginación en la interfaz; cambio de nombre y desactivación conservando el historial.
- Ficha física del cliente: objetivo, estatura, peso con historial y restricciones o lesiones; días de entrenamiento e historial de asignaciones.
- Catálogo global compartido y ejercicios propios: filtros por origen y grupo muscular estándar, uso en rutinas y distintivos Global/Propio. Solo se pueden archivar, restaurar y eliminar los propios; los duplicados contra globales o propios se rechazan.
- Rutinas: creación con sesiones y ejercicios prescritos (series, repeticiones, carga objetivo, descansos), duplicado, edición como nueva versión e historial de versiones. Asignación a clientes activos con fecha de inicio y días de entrenamiento; reemplazo de una rutina vigente y reasignación de una cerrada.
- Personalización por cliente desde su ficha: carga objetivo y descanso por ejercicio, nota opcional de hasta 500 caracteres y eliminación de ajustes para volver a la plantilla. El descanso exige un entero; cero es válido. Los errores conservan el formulario y permiten reintentar.
- Seguimiento de entrenamientos por cliente: sesiones con detalle por serie, informe de adherencia y gráfico de carga y volumen por ejercicio.

- Vinculación de ejercicios propios a máquinas publicadas mediante búsqueda y selección; los globales siguen siendo de solo lectura.
- Reconocimiento de máquinas: periodos inclusivos de 7 días, 4 o 12 semanas, reconocimientos, máquinas usadas, guías reproducidas y estabilidad; permite reportar inestabilidad sin mostrar aciertos.

**Rol Administrador**

- Shell exclusivo para cuentas con `ADMINISTRATOR` (tiene prioridad sobre `TRAINER`), con Máquinas y Ajustes; las rutas del otro rol redirigen a su inicio.
- Catálogo con estados En revisión, Publicada y Retirada; registro multipart con al menos 8 JPEG y animación MP4 de hasta 30 segundos, duración medida y vistas previas locales.
- Guía editable con máximo 4 pasos, supervisión y 2 errores comunes. Borrador IA privado, recuperación de 503 mediante edición manual, descarte y publicación después de guardar la revisión. Retiro con confirmación conserva el historial.
- Umbral de confianza entre 0 y 1 (acepta coma decimal), modelo activo y métricas Top-1/Top-3; precisión por máquina con candidatas a mejora, registro de versiones con fecha real y activación sujeta al gate del servidor.

### Contrato e integración TF

- Base `/api/v1`, cookie JWT; `apiClient.postForm` conserva cookies, renovación y reintento sin imponer `Content-Type` a `FormData`.
- Servicios nuevos: `machines.service.ts` y `recognition.service.ts`; consumen los endpoints y payloads del `DESIGN_BRIEF.md` aprobado. No se agregaron dependencias ni se modificaron los tokens.
- Adaptación necesaria al contrato: generar IA desde el alta primero registra la máquina en revisión y luego llama `POST /machines/{id}/guide-drafts`; el ID se conserva para evitar duplicados ante errores. El borrador admite contenido inicial vacío; publicar exige al menos un paso válido.
- El reporte de uso no incluye clientes activos: la leyenda cuenta toda la cartera activa con el endpoint paginado existente de clientes. No equivale a clientes únicos que escanearon durante el periodo.
- Recursos alineados con la sección autoritativa `Exact JSON resources`: `referencePhotoUrls`, animación/duración y revisión dentro de `usageGuide`, fechas y borrador anulables, estabilidad del catálogo seleccionable y porcentajes de 0 a 100. Los servicios resuelven las rutas `/media/...` contra el origen de `API_URL` y envían únicamente los campos permitidos en las escrituras.
- Los pasos del borrador IA son textos: se convierten a pasos editables con supervisión desactivada para que el administrador la marque explícitamente. La duración medida se valida y se redondea hacia arriba a segundos enteros, según `RegisterMachineResource`.
- Validación de este incremento: **368 pruebas en 58 archivos**, typecheck, lint y build. Las pruebas simulan HTTP e incluyen el flujo completo de alta con archivos → borrador IA → revisión → publicación, descarte, recuperación manual de 503, roles, vinculación, retiro, gate 422 y rutas de medios. Las 13 PNG web del brief fueron leídas. La verificación visual de la app quedó limitada por el entorno: el navegador integrado no estaba disponible y el control de Brave fue denegado. Los flujos se verificaron en DOM con servicios reales y HTTP simulado; el E2E con el backend paralelo corresponde a la fase C.

## User Stories Coverage

| Historias | Cobertura web |
|---|---|
| US-001, US-002, US-005 | Registro, acceso, renovación de sesión y recuperación de contraseña |
| US-003, US-006, US-007 | Alta, cartera, ficha física y gestión de clientes |
| US-008, US-010, US-011, US-034 | Rutinas, asignación con días y nota, versiones y reasignación |
| US-009, US-033 | Catálogo global y propio, filtros, validación de duplicados y restauración solo de propios |
| US-016, US-017, US-018 | Entrenamientos por serie, adherencia y gráficos |
| US-037, US-038 | Personalización de carga y descanso por cliente; nota multilínea visible en la ficha y en la app |

Validación del incremento anterior (2026-10-08): 254 tests, typecheck, lint y build correctos; auditoría QS sin errores ni avisos. Flujo web–API–Android confirmado con una serie real de prueba. Pantallas y modal revisados en 360, 768 y 1280 px, incluidos errores de carga, reintentos y guardado fallido.

## Arquitectura

```
src/
├── components/   ui/ (design system) + layout/ (AppShell, Sidebar, Table…) + una carpeta por funcionalidad
├── pages/        páginas completas
├── hooks/        estado y casos de uso de la UI
├── services/     acceso al backend (apiClient)
├── context/      estado global (sesión)
├── navigation/   rutas (ROUTES), guards y árbol de rutas
├── utils/        funciones puras (cn, format, validation…)
├── types/        tipos compartidos
├── assets/       imágenes estáticas (isotipo)
├── tokens.css    design tokens de FormAI (idéntico en web y mobile)
├── global.css    Tailwind + tokens + fuentes
├── main.tsx      punto de entrada (createRoot)
└── App.tsx
```

```
App ──► Pages ──► Components
          │
          ▼
        Hooks ──► Services ──► Backend/API
```

Cada carpeta tiene un `README.md` que explica para qué sirve la capa, qué va y qué no, y un ejemplo:
[components](src/components/README.md) · [pages](src/pages/README.md) · [hooks](src/hooks/README.md) ·
[services](src/services/README.md) · [context](src/context/README.md) · [utils](src/utils/README.md) ·
[types](src/types/README.md) · [navigation](src/navigation/README.md).

## Design system

- Fuente: Figma **FormAI › `formai_design_system`** (Foundations + Components).
- `src/tokens.css` define los tokens como variables `@theme` de Tailwind v4: colores (`bg-primary`, `text-content-secondary`, `border-line-subtle`…), tipografía (`text-title`, `text-body-l`…), radios (`rounded-md`), espaciado (`p-xl`, `gap-md`) y elevación (`shadow-card`, `shadow-glow-primary`). Se reinicia la paleta por defecto de Tailwind: solo existen los colores de FormAI.
- Los componentes de `components/ui` tienen **la misma API que en la app móvil** y usan **`primary` como color por defecto**; el texto, el tono y el ícono se cambian por props.
- Los íconos son Material Symbols Rounded por ligadura: `<Icon name="fitness_center" />`.

## Convenciones de código

- **Mobile-first:** los estilos base son los de la pantalla pequeña y se amplían con `md:` / `lg:`. Sin variantes `max-*`.
- **Documentación TSDoc en inglés:** cada archivo lleva una cabecera con `@packageDocumentation` y `@author`, y todo lo exportado tiene su comentario. `@author` está declarado como tag propio en `tsdoc.json`.
- **Tests junto al archivo** (`*.test.ts(x)`): utilidades, services, hooks, contexto, guards, primitivos con interacción y la página de clientes.

## Primeros pasos

Requisitos: Node.js ≥ 22.

```bash
npm install
cp .env.example .env     # ajusta VITE_API_URL
npm run dev              # http://localhost:5173
```

Al iniciar verás la página de **inicio de sesión**. Con el backend (`formai-api`) en `http://localhost:8080`
puedes crear una cuenta de entrenador y recorrer clientes, ejercicios y rutinas.

`npm run build` usa la URL pública de producción de `src/services/config.ts`: `https://formai-api.quedena.studio/api/v1`. No se versionan archivos `.env` con configuración de entorno.
Los servicios agregan solo la ruta del recurso. `VITE_API_URL` puede sobrescribirse en el entorno
de build si cambia el dominio del backend; Vite incorpora ese valor al bundle, no en tiempo de ejecución.

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con HMR. |
| `npm run build` | Typecheck (`tsc -b`) + build de producción en `dist/`. |
| `npm run preview` | Sirve el build de producción. |
| `npm run lint` | Lint con oxlint. |
| `npm run typecheck` | Typecheck (`tsc -b`). |
| `npm test` | Tests con Vitest (`npm run test:watch` para modo interactivo). |

### Integración continua

`.github/workflows/ci.yml` ejecuta con Node 22 `npm ci`, `npm run lint`, `npm test` y `npm run build`.
