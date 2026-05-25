# Sistema de Gestión de Estado con Zustand

## 📋 Descripción

Se ha implementado **Zustand** como sistema de gestión de estado global para controlar y persistir la información de autenticación del usuario. Esto soluciona los problemas de navegación y persistencia de sesión.

## 🎯 Características

### 1. **Store de Autenticación** (`lib/store/auth-store.ts`)

- ✅ Persistencia automática en `localStorage`
- ✅ Estado global reactivo
- ✅ Sincronización con Supabase Auth
- ✅ Manejo de carga inicial

**Estados:**

- `user`: Información del usuario autenticado
- `isAuthenticated`: Boolean que indica si hay sesión activa
- `isLoading`: Estado de carga durante verificación de sesión

**Acciones:**

- `setUser(user)`: Guardar usuario en el store
- `logout()`: Limpiar sesión del usuario
- `setLoading(loading)`: Controlar estado de carga
- `hydrate()`: Hidratar store después de SSR

### 2. **Hook de Sesión** (`lib/hooks/use-auth-session.ts`)

- ✅ Sincroniza automáticamente con Supabase
- ✅ Escucha cambios en el estado de autenticación
- ✅ Obtiene información del perfil desde la base de datos
- ✅ Maneja renovación de tokens

**Eventos escuchados:**

- `SIGNED_IN`: Usuario inicia sesión
- `SIGNED_OUT`: Usuario cierra sesión
- `TOKEN_REFRESHED`: Token actualizado

### 3. **Provider de Store** (`components/providers/auth-store-provider.tsx`)

- ✅ Envuelve la aplicación
- ✅ Hidrata el store en el cliente
- ✅ Sincroniza sesión automáticamente

### 4. **Componente de Rutas Protegidas** (`components/providers/protected-route.tsx`)

- ✅ Protege rutas que requieren autenticación
- ✅ Redirige a landing si no hay sesión
- ✅ Muestra loading mientras verifica sesión

## 🔄 Flujo de Autenticación

### Login:

1. Usuario completa formulario de login
2. `LoginModal` llama a `loginUserUseCase.execute()`
3. Si es exitoso, guarda usuario en Zustand store
4. Store persiste en localStorage automáticamente
5. `useAuthSession` detecta el cambio y sincroniza con Supabase
6. Usuario es redirigido a `/home`

### Registro:

1. Usuario completa formulario de registro
2. `RegisterModal` llama a `registerUserUseCase.execute()`
3. Si es exitoso, guarda usuario en Zustand store
4. Store persiste en localStorage
5. Sesión se mantiene activa

### Verificación de Sesión:

1. Al cargar la app, `AuthStoreProvider` ejecuta `useAuthSession`
2. Hook verifica sesión en Supabase
3. Si hay sesión válida, obtiene datos del perfil
4. Actualiza el store con la información del usuario
5. Usuario puede navegar por rutas protegidas

### Logout:

1. Usuario hace clic en "Cerrar Sesión"
2. Se llama a `supabase.auth.signOut()`
3. Store ejecuta `logout()` para limpiar estado
4. LocalStorage se limpia automáticamente
5. Usuario es redirigido a landing page

## 📦 Estructura de Datos

### User Entity:

```typescript
interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  documentType: DocumentType;
  documentNumber: string;
  createdAt: Date;
}
```

### Auth State:

```typescript
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  hydrate: () => void;
}
```

## 🔧 Uso en Componentes

### Obtener estado de autenticación:

```typescript
import { useAuthStore } from '@/lib/store/auth-store';

function MyComponent() {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return <Loading />;
  if (!isAuthenticated) return <Login />;

  return <div>Hola {user?.firstName}</div>;
}
```

### Proteger una ruta:

```typescript
import { ProtectedRoute } from '@/components/providers/protected-route';

export default function PrivatePage() {
  return (
    <ProtectedRoute redirectTo="/">
      <div>Contenido privado</div>
    </ProtectedRoute>
  );
}
```

### Cerrar sesión:

```typescript
import { useAuthStore } from '@/lib/store/auth-store';
import { supabase } from '@/src/infrastructure/config/supabase';

function LogoutButton() {
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logout();
  };

  return <button onClick={handleLogout}>Cerrar Sesión</button>;
}
```

## 🎨 Componentes Actualizados

### 1. `auth-buttons.tsx`

- ✅ Muestra botones de login/registro si no hay sesión
- ✅ Muestra nombre de usuario y botón de logout si hay sesión
- ✅ Reactivo al estado global

### 2. `login-modal.tsx`

- ✅ Guarda usuario en store después de login exitoso
- ✅ Muestra toast de bienvenida

### 3. `register-modal.tsx`

- ✅ Guarda usuario en store después de registro exitoso
- ✅ Muestra toast de éxito

### 4. `app/home/page.tsx`

- ✅ Protegida con `ProtectedRoute`
- ✅ Usa datos del usuario desde Zustand
- ✅ Maneja logout correctamente

### 5. `app/layout.tsx`

- ✅ Envuelve toda la app con `AuthStoreProvider`

## ✅ Ventajas de esta Implementación

1. **Persistencia Automática**: La sesión se mantiene incluso después de recargar la página
2. **Sincronización Real-Time**: Cambios en Supabase se reflejan automáticamente en el store
3. **Tipo Seguro**: TypeScript garantiza tipo de datos correcto
4. **Performance**: Zustand es muy ligero (< 1KB) y rápido
5. **DevTools**: Compatible con Redux DevTools para debugging
6. **SSR/CSR Compatible**: Maneja correctamente la hidratación
7. **Centralizado**: Un solo punto de verdad para el estado de autenticación

## 🚀 Próximos Pasos

- [ ] Agregar más información al store (preferencias, configuración, etc.)
- [ ] Implementar middleware para analytics
- [ ] Agregar store para carrito de compras
- [ ] Crear store para juegos activos
- [ ] Implementar optimistic updates

## 📝 Notas Importantes

- **No manipular localStorage directamente**: Zustand lo maneja automáticamente
- **Usar selectores específicos**: `useAuthStore((state) => state.user)` en lugar de `useAuthStore()` para mejor performance
- **El provider debe estar en el layout raíz**: Ya está configurado en `app/layout.tsx`
- **Las rutas protegidas verifican automáticamente**: No es necesario verificar manualmente en cada página

## 🔗 Referencias

- [Zustand Documentation](https://zustand-demo.pmnd.rs/)
- [Persist Middleware](https://docs.pmnd.rs/zustand/integrations/persisting-store-data)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
