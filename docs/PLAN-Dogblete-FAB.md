# PLAN: Jackpot → Dogblete FAB

## Zoom-Out: Dónde Estamos

### Home Page (`app/home/page.tsx`)

```
Navbar
  └─ JackpotDisplay (fixed right, colgante)     ← ESTO CAMBIA
  └─ WinnersHistory
  └─ CountdownTimer
  └─ AnimalRoulette
  └─ BettingBoard (dynamic)
  └─ WinnerModal (dynamic)
  └─ FooterLinks (dynamic)
```

El `JackpotDisplay` es el único componente `fixed` en la página. Está posicionado en el borde derecho con una pestaña colgante. Se renderiza siempre que el usuario está autenticado.

### Capas afectadas

```
┌─────────────────────────────────────────────────────────┐
│  app/home/page.tsx          ← import + uso             │
├─────────────────────────────────────────────────────────┤
│  components/game/           ← componente (FAB + Drawer) │
│    index.ts                 ← export                    │
├─────────────────────────────────────────────────────────┤
│  lib/hooks/                 ← useDraggable (NUEVO)     │
├─────────────────────────────────────────────────────────┤
│  lib/store/                 ← dogblete-position-store   │
├─────────────────────────────────────────────────────────┤
│  components/ui/             ← drawer.tsx (shadcn)      │
└─────────────────────────────────────────────────────────┘
```

### Dependencias entre capas

```
DogbleteFab (component/game/)
  ├── useDraggable (lib/hooks/)
  │     └── useDogbletePositionStore (lib/store/)
  ├── DogbleteDrawer (inline en mismo archivo)
  │     ├── Drawer (shadcn, components/ui/)
  │     ├── useExchangeRateStore (lib/store/)
  │     ├── usePausableInterval (lib/hooks/)
  │     └── currency utils (lib/utils/)
  └── Image de next/image
```

---

## Breakdown por Slices

### Slice 1: Position Store (store + tests) [#152]

**AFK** | **Bloquea**: Slice 2, Slice 4

Store Zustand simple, sin persistencia. Posición inicial = bottom-right.

```
Estado: { x: number, y: number }
Métodos: setPosition(x, y), resetPosition()
```

Tests:

- Posición inicial es bottom-right
- setPosition actualiza x e y
- resetPosition restaura posición inicial

---

### Slice 2: useDraggable Hook (hook + tests) [#153]

**AFK** | **Bloqueado por**: Slice 1 | **Bloquea**: Slice 4

Hook que encapsula toda la lógica de arrastre con pointer events.

```
Input:  { store: useDogbletePositionStore }
Output: { position: {x,y}, isDragging, handlers }
         handlers = { onPointerDown, onPointerMove, onPointerUp }
```

Lógica clave:

- Pointer down: registrar posición inicial, marcar isDragging=false
- Pointer move: calcular delta, si >5px → modo drag, actualizar posición clampeada, cerrar Drawer si abierto
- Pointer up: si delta <5px → tap (abrir Drawer), si no → fin drag
- Clampeo: `Math.max(0, Math.min(x, window.innerWidth - btnSize))`

Tests:

- Tap (<5px) → isDragging false, no mueve posición
- Drag (>5px) → isDragging true, posición actualizada
- Clampeo evita salir del viewport
- Reset después de drag vuelve posición

---

### Slice 3: Dogblete Drawer (shadcn + contenido + tests) [#154]

**AFK** | **Bloquea**: Slice 4

Instalar Drawer de shadcn (vaul) y crear componente de contenido.

Contenido del Drawer:

```
┌──────────────────────────────────────┐
│  [X]  Cerrar                        │
│                                      │
│        [logo LotoPetsPlay]           │
│         🐾  Dogblete                │
│                                      │
│   ┌──────────────────────────────┐   │
│   │  $150,000.00                 │   │
│   │  Bs. 543,750,000.00          │   │
│   └──────────────────────────────┘   │
│                                      │
│     ●  ¡En vivo ahora!               │
│                                      │
│  [Montos se actualizan cada 3s]      │
└──────────────────────────────────────┘
```

Tests:

- Drawer renderiza "Dogblete" + logo
- Drawer muestra monto USD
- Drawer muestra equivalente VES (cuando hay rate)
- Drawer muestra "en vivo"
- No contiene "Jackpot"
- Botón cerrar funciona

---

### Slice 4: DogbleteFab (FAB completo + tests) [#155]

**AFK** | **Bloqueado por**: Slice 1, 2, 3

Componente principal. Integra useDraggable + DogbleteDrawer.

```
DogbleteFab
  ├── estado: isDrawerOpen
  ├── posición: useDogbletePositionStore
  ├── drag: useDraggable
  ├── render: FAB circular + handlers en pointer events
  └── Drawer: DogbleteDrawer (abre/cierra)
```

Comportamiento FAB:

- Botón circular con imagen temporal (logo SVG)
- Posición: bottom-right (16px margen)
- Tap → abre Drawer
- Arrastre → cierra Drawer si abierto, mueve FAB
- Animaciones: pulse, shimmer, bolita verde cuando cerrado
- `touch-action: none` para Safari
- `position: fixed`, z-index alto

Tests:

- Renderiza FAB circular con imagen
- Tap abre Drawer
- Arrastre mueve FAB + cierra Drawer si abierto
- Animaciones presentes solo cuando Drawer cerrado
- No contiene "Jackpot"

---

### Slice 5: Integración Home + Limpieza [#156]

**HITL** | **Bloqueado por**: Slice 4

Reemplazar en `app/home/page.tsx`:

```diff
- import { JackpotDisplay } from '@/components/game/jackpot-display';
+ import { DogbleteFab } from '@/components/game/dogblete-fab';
...
- <JackpotDisplay />
+ <DogbleteFab />
```

Actualizar `components/game/index.ts`:

```diff
- export { JackpotDisplay } from './jackpot-display';
+ export { DogbleteFab } from './dogblete-fab';
```

Eliminar: `components/game/jackpot-display.tsx`

Verificar:

- `pnpm build` sin errores
- `pnpm test` sin errores
- No quedan referencias a `JackpotDisplay`
- Prueba visual: FAB aparece, arrastra, Drawer se abre

---

## Dependency Graph

```
Slice 1 ──→ Slice 2 ──→ Slice 4 ──→ Slice 5
                ↑           ↑
Slice 3 ────────┴───────────┘
```

Slices 1 y 3 son independientes y arrancan en paralelo.
Slice 2 depende de 1 (usa el store).
Slice 4 depende de 1, 2 y 3 (integra todo).
Slice 5 depende de 4 (solo reemplaza y limpia).

---

## Decision Log

| #   | Decisión         | Opción                     | Razón                               |
| --- | ---------------- | -------------------------- | ----------------------------------- |
| 1   | Forma FAB        | Circular (FAB)             | Compacto, familiar, no obstruye     |
| 2   | Arrastre         | Libre continuo             | Usuario decide posición exacta      |
| 3   | Persistencia     | Zustand (sin localStorage) | Simple, estado efímero es aceptable |
| 4   | Expansión al tap | Drawer bottom (vaul)       | Mejor UX móvil, drag-to-dismiss     |
| 5   | Posición inicial | Esquina inferior derecha   | Convención FAB estándar             |
| 6   | Drag impl        | Custom pointer events      | Sin dependencias, ~40 líneas        |
| 7   | Tap vs drag      | Umbral 5px                 | Simple, efectivo, Safari 13+        |
| 8   | Clampeo          | Al viewport                | No perder el FAB                    |
| 9   | Drag + Sheet     | Cerrar Sheet al drag       | Evitar interacciones simultáneas    |
| 10  | Store ubicación  | Store dedicado             | Responsabilidad única               |
| 11  | Nombre archivo   | `dogblete-fab.tsx`         | Refleja propósito + tipo            |
| 12  | Drawer lib       | shadcn Drawer (vaul)       | Drag-to-dismiss nativo              |

---

## Posibles Riesgos

1. **Safari pointer events**: Soporte desde Safari 13, pero `touch-action: none` es obligatorio para que no intercepte scroll
2. **Tap vs drag en móvil**: El umbral de 5px funciona bien, pero si hay mucho temblor (tremor) podría requerir ajuste a 8-10px
3. **Integración con Drawer**: Vaul es una dependencia nueva, verificar que el bundle no crece significativamente
4. **Z-index del FAB**: Podría quedar detrás de modals (WinnerModal). Asegurar z-index > 100
5. **usePausableInterval**: Al desmontar el componente (si se reemplaza condicionalmente), asegurar cleanup

---

## Archivos Finales Esperados

```
NUEVOS:
  lib/store/dogblete-position-store.ts
  lib/hooks/use-draggable.ts
  components/game/dogblete-fab.tsx
  components/ui/drawer.tsx       (via shadcn add)
  lib/store/__tests__/dogblete-position-store.test.ts
  lib/hooks/__tests__/use-draggable.test.ts
  components/game/__tests__/dogblete-fab.test.tsx

MODIFICADOS:
  components/game/index.ts       (cambiar export)
  app/home/page.tsx              (cambiar import + uso)

ELIMINADOS:
  components/game/jackpot-display.tsx

NUEVA DEPENDENCIA:
  vaul (via shadcn drawer)
```
