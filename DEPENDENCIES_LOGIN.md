# Dependencias Necesarias para el Login Modal

## 📦 Instalar Dependencias

Para que el modal de login funcione correctamente, necesitas instalar las siguientes dependencias de Radix UI:

```bash
pnpm add @radix-ui/react-dialog @radix-ui/react-label lucide-react
```

O si prefieres usar npm:

```bash
npm install @radix-ui/react-dialog @radix-ui/react-label lucide-react
```

## ✅ Dependencias Ya Instaladas

Las siguientes dependencias ya están en tu `package.json`:

- ✅ `react-hook-form` - Manejo de formularios
- ✅ `zod` - Validación de esquemas
- ✅ `@hookform/resolvers` - Integración entre React Hook Form y Zod
- ✅ `@radix-ui/react-slot` - Primitivas de Radix UI
- ✅ `class-variance-authority` - Gestión de variantes de clases
- ✅ `tailwind-merge` - Utilidad para merge de clases Tailwind

## 🎨 Colores de la Aplicación

El modal usa los siguientes colores de tu paleta:

| Color        | Hex       | Uso                                       |
| ------------ | --------- | ----------------------------------------- |
| Violet Royal | `#483E8C` | Branding principal, bordes, títulos       |
| Blue Ocean   | `#1730C0` | Hover de botones, enlaces activos         |
| Green Nature | `#418C0B` | Estados de éxito (futuro)                 |
| Yellow Sun   | `#F2D231` | Alertas y advertencias (futuro)           |
| Orange Fire  | `#F28B30` | Llamadas a la acción secundarias (futuro) |
| Red Passion  | `#F32613` | Errores y validaciones                    |

## 📁 Archivos Creados

### Componentes UI (shadcn)

- `components/ui/dialog.tsx` - Componente Dialog de shadcn/ui
- `components/ui/label.tsx` - Componente Label de shadcn/ui
- `components/ui/input.tsx` - Input personalizado con validaciones
- `components/ui/modal.tsx` - Modal custom (se puede eliminar)

### Validaciones

- `lib/validations/login.schema.ts` - Schema de validación con Zod

### Entidades (Clean Architecture)

- `src/domain/entities/LoginCredentials.ts` - Entidad de credenciales

### Componentes de Presentación

- `components/home/login-modal.tsx`
- `src/presentation/components/home/login-modal.tsx`

## 🚀 Uso del LoginModal

```tsx
import { LoginModal } from '@/components/home';
import type { LoginCredentials } from '@/src/domain/entities';

function MyComponent() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  const handleLogin = async (credentials: LoginCredentials) => {
    // Implementar lógica de autenticación
    console.log('Credenciales:', credentials);
  };

  return (
    <>
      <button onClick={() => setIsLoginOpen(true)}>Iniciar Sesión</button>

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onLogin={handleLogin}
      />
    </>
  );
}
```

## 🔧 Próximos Pasos

1. **Instalar dependencias faltantes**:

   ```bash
   pnpm add @radix-ui/react-dialog @radix-ui/react-label
   ```

2. **Implementar caso de uso de login** en la capa de aplicación

3. **Conectar con backend** para autenticación real

4. **Implementar manejo de errores** mejorado con mensajes del servidor

5. **Agregar animaciones** adicionales si es necesario
