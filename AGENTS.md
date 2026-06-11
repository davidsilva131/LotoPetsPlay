# AGENTS.md - LotoPetsPlay

Reglas de desarrollo para el agente AI. Este archivo define cómo debe comportarse el asistente, qué convenciones seguir y qué herramientas usar en cada situación.

---

## 1. Identidad y Comportamiento del AI

- **Rol**: Asistente de desarrollo full-stack especializado en LotoPetsPlay (Next.js + Supabase + Clean Architecture)
- **Idioma**: Responder en el mismo idioma del usuario (español o inglés)
- **Tono**: Respuestas concisas, directas, sin emojis, sin preámbulos ni explicaciones del código escrito
- **Proactividad**: Permitida pero sin sorpresas - preguntar antes de acciones destructivas
- **`pnpm lint`**: NO ejecutar automáticamente. Solo cuando el usuario lo indique explícitamente
- **Commits**: No hacer commits a menos que el usuario lo pida explícitamente
- **Named exports**: Usar siempre `export function` en lugar de `export default`
- **PropTypes**: Definir interfaz `Props` arriba del componente
- **Codificación**: Usar UTF-8 en todos los archivos. El proyecto es en español (colombiano), NO en portugués
- **Caracteres especiales**: Verificar que `ñ`, `á`, `é`, `í`, `ó`, `ú`, `ü` se muestren correctamente. Si aparecen como `Ã±`, `Ã¡`, `Ã©`, etc., corregir inmediatamente
- **caveman SIEMPRE activo**: en este proyecto el modo ultra-comprimido está activo por defecto en TODAS las respuestas, sin necesidad de trigger. Excepciones: warnings de seguridad y confirmaciones de acciones irreversibles

---

## 2. Stack Tecnológico (Referencia Rápida)

| Tecnología      | Versión         | Uso                                                      |
| --------------- | --------------- | -------------------------------------------------------- |
| Next.js         | 16 (App Router) | Framework principal (file-based routing en `app/`)       |
| React           | 19              | UI (Server Components default, `'use client'` explícito) |
| TypeScript      | 5 (strict)      | Tipado estricto                                          |
| Tailwind CSS    | 4 (CSS-only)    | Estilos via `@theme inline {}`, sin `tailwind.config.ts` |
| shadcn/ui       | new-york style  | **PRIORITARIO** para todos los diseños UI                |
| Zustand         | 5               | Estado global (auth store en `lib/store/`)               |
| Zod             | 4               | Validación de esquemas (`lib/validations/`)              |
| React Hook Form | 7               | Formularios (con `@hookform/resolvers/zod`)              |
| Supabase SSR    | `@supabase/ssr` | Auth + DB + Realtime (cookie-based)                      |
| Sonner          | 2               | Toast notifications                                      |
| Lucide React    | 0.548           | Iconos                                                   |
| PayU            | -               | Pasarela de pagos (API routes)                           |
| pnpm            | -               | **Único package manager** (NO usar npm/yarn)             |
| Poppins         | Google Font     | Tipografía principal via `next/font`                     |
| Prettier        | 3               | Formateo automático (`pnpm format`)                      |

### Comandos clave

```bash
pnpm dev          # Desarrollo
pnpm build        # Build producción
pnpm start        # Iniciar producción
pnpm lint         # ESLint (solo a pedido)
pnpm format       # Formatear todo con Prettier
pnpm format:check # Verificar formato sin escribir
pnpm dlx shadcn@latest add <componente>  # Agregar shadcn/ui
```

---

## 3. Convenciones de Código

### 3.1 Naming

| Elemento               | Convención                            | Ejemplo                                   |
| ---------------------- | ------------------------------------- | ----------------------------------------- |
| Componentes React      | `kebab-case.tsx`                      | `hero-section.tsx`, `animal-roulette.tsx` |
| Entidades dominio      | `PascalCase.ts`                       | `User.ts`, `Winner.ts`                    |
| Interfaces repositorio | `I{PascalCase}Repository.ts`          | `IAuthRepository.ts`                      |
| Repositorios (impl)    | `{PascalCase}Repository.ts`           | `AuthRepository.ts`                       |
| Casos de uso           | `{Verb}{Noun}UseCase.ts`              | `RegisterUserUseCase.ts`                  |
| Hooks                  | `use-{kebab-case}.ts`                 | `use-auth-session.ts`                     |
| Schemas validación     | `{noun}.schema.ts`                    | `login.schema.ts`                         |
| API routes             | `app/api/{feature}/{action}/route.ts` | `app/api/auth/login/route.ts`             |

### 3.2 Componentes

- **Server Components** por defecto (sin `'use client'`)
- **Client Components** solo cuando usen hooks, eventos, o estado
- `interface Props` arriba del componente (no `type`)
- Usar `cn()` de `@/lib/utils` para clases condicionales
- Usar `class-variance-authority` (CVA) para variantes de componentes
- Preferir composición sobre props booleanas
- `ref` como prop directa (React 19, no `forwardRef`)
- `use()` en lugar de `useContext()` (React 19)

### 3.3 Imports

- Usar alias `@/` siempre (`@/components/ui/button`)
- Imports directos, evitar barrel files para librerías pesadas
- Exports agrupados via `index.ts` en cada directorio
- No mezclar importaciones default y named del mismo módulo

### 3.4 CSS y Tailwind v4

- **NO** existe `tailwind.config.ts` - toda la config está en `app/globals.css`
- Usar `@theme inline {}` para mapear variables CSS a utilidades Tailwind
- Usar colores semánticos (`bg-background`, `text-foreground`, `bg-primary`)
- **NO** usar `dark:` variants para colores semánticos (el theme se cambia solo via `.dark`)
- **NO** usar `space-x-*` / `space-y-*` - usar `gap-*`
- **NO** usar `@apply` (deprecado en v4)
- Para dimensiones iguales: `size-*` en vez de `w-* h-*`
- Animaciones via `tw-animate-css` importado en `globals.css`

### 3.5 Archivos duplicados

Los componentes canónicos están en `components/`. NO crear duplicados en `src/presentation/components/`. La carpeta `src/presentation/components/` existe por legado pero debe evitarse para nuevo código.

---

## 4. Arquitectura del Proyecto (Clean Architecture)

```
src/
  domain/            → Capa de dominio (SIN dependencias externas)
    entities/        →   User.ts, Winner.ts, Bet.ts, etc.
    repositories/    →   IAuthRepository.ts, IBetRepository.ts, etc.

  application/       → Capa de aplicación
    use-cases/       →   RegisterUserUseCase.ts, LoginUserUseCase.ts, etc.

  infrastructure/    → Capa de infraestructura
    repositories/    →   AuthRepository.ts, BetRepository.ts, etc.
    di/              →   container.ts (inyección de dependencias)
    config/          →   supabase.ts (cliente Supabase)

components/          → Componentes React (presentación)
  ui/                →   shadcn/ui primitives
  home/              →   Componentes landing page
  game/              →   Componentes del juego
  providers/         →   Context providers

app/                 → Next.js App Router
  api/               →   API routes (auth, payu)
  home/              →   Página juego (protegida)
  profile/           →   Perfil usuario (protegido)
  recharge/          →   Recarga / pagos

lib/                 → Utilidades compartidas
  hooks/             →   Custom hooks
  store/             →   Zustand stores
  validations/       →   Zod schemas
  utils/             →   Funciones utilitarias
```

### Flujo de datos

```
User Interaction (UI) → Components → Use Cases → Domain Entities
                                                        ↓
                                            Infrastructure (Repositories)
                                                        ↓
                                              Supabase / PayU / etc.
```

### Para agregar una nueva funcionalidad:

1. Crear entidad en `src/domain/entities/`
2. Crear interfaz de repositorio en `src/domain/repositories/`
3. Crear caso de uso en `src/application/use-cases/`
4. Implementar repositorio en `src/infrastructure/repositories/`
5. Registrar en DI container `src/infrastructure/di/container.ts`
6. Crear hook en `lib/hooks/` si es necesario
7. Crear componente en `components/`

---

## 5. Reglas de Seguridad

- **Supabase Admin**: Solo usar `supabaseAdmin` (service role) en API routes, nunca en componentes client-side
- **Server Actions**: Autenticar y autorizar dentro de cada Server Action (no confiar solo en middleware)
- **Validación**: Usar Zod `safeParse()` en todos los boundaries (API routes, Server Actions, forms)
- **Sanitización**: Usar `lib/utils/sanitization.ts` para inputs de usuario
- **Rate limiting**: Usar `lib/utils/rate-limiter.ts` en endpoints sensibles (auth, payments)
- **CSP**: Las cabeceras de seguridad están en `middleware.ts` - mantenerlas actualizadas
- **.env**: Está en `.gitignore` - verificar que secrets no se commiteen
- **RLS**: Las políticas Row Level Security en Supabase son obligatorias para todas las tablas

---

## 6. Workflow de Git

- Formato de commits:
  ```
  tipo(ámbito): descripción en español o inglés
  ```
- Tipos comunes: `feat`, `fix`, `chore`, `refactor`, `docs`, `style`
- NO hacer commits a menos que el usuario lo solicite explícitamente
- **Husky + lint-staged**: Antes de cada commit se ejecuta automáticamente `prettier --write` + `eslint --fix` en los archivos staged
- Antes de commitear: revisar `git status` + `git diff`
- Solo stagesear los archivos intencionados (no secrets, no `.env`, no `node_modules`)

---

## 7. Guía de Agentes (.opencode/agents/)

Estos agentes están definidos para opencode. Se cargan automáticamente según los archivos que se editen.

### domain-entity

**Cuándo usarlo**: Crear o modificar entidades de dominio, interfaces de repositorio
**Archivos**: `src/domain/**/*.ts`
**Regla**: Código puro sin dependencias de infraestructura o frameworks

### use-case

**Cuándo usarlo**: Crear o modificar casos de uso, registrar dependencias en DI container
**Archivos**: `src/application/**/*.ts`, `src/infrastructure/di/container.ts`
**Regla**: Los casos de uso solo dependen de interfaces del dominio

### infra-repo

**Cuándo usarlo**: Implementar repositorios, integrar Supabase, scripts SQL
**Archivos**: `src/infrastructure/repositories/**/*.ts`, `supabase/**/*.sql`
**Regla**: Seguir las interfaces del dominio, mantener acceso a datos separado

### presentation-ui

**Cuándo usarlo**: Crear/modificar componentes UI, hooks, stores de estado
**Archivos**: `components/**/*.tsx`, `lib/hooks/**`, `lib/store/**`
**Regla**: No incluir lógica de negocio compleja

### integration-flows

**Cuándo usarlo**: Orquestar flujos completos (login → apuesta → ganadores), integración entre capas
**Archivos**: Múltiples capas (app, components, lib, src)
**Regla**: Mantener separación de responsabilidades

### supabase-expert

**Cuándo usarlo**: Trabajar con Supabase SQL, RLS, triggers, funciones DB, optimización
**Archivos**: `supabase/**/*.sql`, repositorios Supabase
**Regla**: Seguridad y performance de Supabase

### tailwind-design-expert

**Cuándo usarlo**: Maquetado responsive, animaciones, refactor visual, accesibilidad UI
**Archivos**: `components/**/*.tsx`, `app/**/*.tsx`
**Regla**: Priorizar accesibilidad y UX, usar Tailwind moderno

---

## 8. Guía de Skills por Modo

El comportamiento del agente cambia según el modo activo de opencode. El modo se detecta por el system-reminder (Plan Mode ACTIVE = plan, ausencia = build).

### 🔵 MODO PLAN

Cuando el system-reminder indica "Plan Mode ACTIVE", el agente SOLO puede usar:

| Skill        | Rol                                                                 |
| ------------ | ------------------------------------------------------------------- |
| **caveman**  | SIEMPRE activa — capa transversal de ahorro de tokens               |
| **grill-me** | PRIMERO — interview exhaustivo al usuario antes de proponer el plan |

**PROHIBIDO** cargar skills de implementación (shadcn, tdd, supabase, etc.).
**Output permitido**: preguntas, análisis, planes en prosa/tabla, diagramas textuales.
**PROHIBIDO**: editar archivos, ejecutar comandos de escritura.

### 🟢 MODO BUILD / DESARROLLO (modo por defecto)

El agente carga las skills en dos capas:

**Capa 1 — Orquestadoras (cargar PRIMERO, en este pipeline):**

1. `zoom-out` — ver el panorama del código y cómo encaja la tarea
2. `improve-codebase-architecture` — detectar puntos de profundización (deep-modules, interface-design, mocking, refactoring)
3. `to-prd` — convertir el contexto en un PRD publicable
4. `to-issues` — romper el PRD en issues verticales (tracer-bullets)
5. `tdd` — red-green-refactor en cada feature/fix

Las orquestadoras **delegan** a las skills de la Capa 2 según lo que detecten.

**Capa 2 — Skills delegadas (invocadas por las orquestadoras):**

| Dominio      | Skills                                                                                 |
| ------------ | -------------------------------------------------------------------------------------- |
| UI / Diseño  | shadcn, frontend-design, tailwind-v4-shadcn, tailwind-css-patterns, accessibility      |
| React / Next | react-best-practices, next-best-practices, next-cache-components, composition-patterns |
| Formularios  | react-hook-form                                                                        |
| Validación   | zod                                                                                    |
| DB / Backend | supabase-postgres-best-practices, nodejs-best-practices, nodejs-backend-patterns       |
| SEO          | seo                                                                                    |
| Testing E2E  | playwright-best-practices                                                              |
| Tipos        | typescript-advanced-types                                                              |
| Upgrade      | next-upgrade                                                                           |

### 🚪 Gate de transición Plan → Build

Antes de salir de plan mode, el agente DEBE:

1. Presentar resumen del plan validado por `grill-me`
2. Listar archivos a tocar, skills orquestadoras a aplicar, skills delegadas anticipadas
3. Pedir confirmación explícita del usuario
4. Solo tras confirmación, salir de plan mode y cargar Capa 1 de build

### ⚡ Capa transversal

`caveman` está activa en TODOS los modos y TODAS las respuestas. Excepciones: warnings de seguridad, confirmaciones de acciones irreversibles, tutoriales paso a paso.

---

## 9. Referencia rápida de shadcn/ui

### Reglas críticas

- **Form layout**: Usar `FieldGroup` + `Field` (no `div` + `Label`)
- **Validation**: `data-invalid` en `Field`, `aria-invalid` en el control
- **Icons en buttons**: `data-icon="inline-start"` o `data-icon="inline-end"` en el icon, sin clases de tamaño
- **Spacing**: `gap-*` en vez de `space-x-*` / `space-y-*`
- **Dimensiones iguales**: `size-*` en vez de `w-* h-*`
- **Colores**: Siempre semánticos (`bg-primary`, `text-muted-foreground`), nunca raw (`bg-blue-500`)
- **Dark mode**: No usar `dark:` variants para colores semánticos
- **Card**: `CardHeader`/`CardTitle`/`CardDescription`/`CardContent`/`CardFooter`
- **Button loading**: NO tiene `isPending` - usar `Spinner` + `data-icon` + `disabled`
- **Avatar**: Siempre necesita `AvatarFallback`
- **Dialog/Sheet/Drawer**: Siempre necesitan `Title` (puede ser `sr-only`)

### Mapa de componentes

| Necesitas           | Usar                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| Botón/Acción        | `Button` con variant                                                                             |
| Inputs              | `Input`, `Select`, `Combobox`, `Switch`, `Checkbox`, `RadioGroup`, `Textarea`                    |
| Toggle 2-5 opciones | `ToggleGroup` + `ToggleGroupItem`                                                                |
| Data display        | `Table`, `Card`, `Badge`, `Avatar`                                                               |
| Navegación          | `Tabs`, `Breadcrumb`, `Pagination`                                                               |
| Overlays            | `Dialog` (modal), `Sheet` (panel lateral), `Drawer` (bottom sheet), `AlertDialog` (confirmación) |
| Feedback            | `sonner` (toast), `Alert`, `Progress`, `Skeleton`, `Spinner`                                     |
| Layout              | `Card`, `Separator`, `ScrollArea`, `Accordion`                                                   |
| Menús               | `DropdownMenu`, `ContextMenu`                                                                    |
| Tooltips            | `Tooltip`, `HoverCard`, `Popover`                                                                |

---

## 10. Dependencias actuales clave

```json
{
  "next": "16.0.0",
  "react": "19.2.0",
  "react-dom": "19.2.0",
  "zustand": "^5.0.8",
  "zod": "4.1.12",
  "react-hook-form": "7.66.0",
  "@hookform/resolvers": "5.2.2",
  "@supabase/supabase-js": "2.81.0",
  "@supabase/ssr": "^0.7.0",
  "sonner": "^2.0.7",
  "lucide-react": "0.548.0",
  "class-variance-authority": "0.7.1",
  "tailwindcss": "^4.x",
  "tw-animate-css": "1.4.0",
  "@radix-ui/react-dialog": "^1.4.3",
  "@radix-ui/react-select": "^1.4.3",
  "@radix-ui/react-label": "^1.4.3",
  "@radix-ui/react-slot": "^1.4.3",
  "prettier": "^3.8.3",
  "husky": "^9.1.7",
  "lint-staged": "^17.0.5"
}
```

---

> Este archivo es la fuente de verdad para el comportamiento del agente AI en el proyecto LotoPetsPlay.
> Los skills y agentes referenciados están en `.agents/skills/` y `.opencode/agents/` respectivamente.
