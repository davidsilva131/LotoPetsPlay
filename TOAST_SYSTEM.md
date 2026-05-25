# 🎉 Sistema de Notificaciones Toast

## Implementación Completa con Sonner

Se ha implementado un sistema de notificaciones toast moderno usando **Sonner**, integrado con shadcn/ui.

## 📦 Componentes Creados

### 1. `components/ui/toaster.tsx`

Componente de Toaster con estilos personalizados para cada tipo de notificación.

### 2. `lib/utils/toast.ts`

Utilidades helper para usar toasts de forma consistente en toda la aplicación.

## 🎨 Tipos de Toast Disponibles

### Notificaciones Básicas

```typescript
import { showToast } from '@/lib/utils/toast';

// Toast de éxito
showToast.success('Título', 'Descripción opcional');

// Toast de error
showToast.error('Error', 'Mensaje de error');

// Toast de advertencia
showToast.warning('Atención', 'Mensaje de advertencia');

// Toast de información
showToast.info('Información', 'Mensaje informativo');

// Toast de loading
const toastId = showToast.loading('Cargando...', 'Por favor espera');
// Luego puedes cerrarlo con:
showToast.dismiss(toastId);
```

### Notificaciones Específicas de Autenticación

```typescript
// Registro exitoso
showToast.registerSuccess('Juan');
// Muestra: "¡Registro exitoso! Bienvenido Juan. Por favor, verifica tu correo..."

// Login exitoso
showToast.loginSuccess('María');
// Muestra: "¡Bienvenido! Hola María, has iniciado sesión exitosamente."

// Error de autenticación
showToast.authError('Email o contraseña incorrectos');

// Sesión expirada
showToast.sessionExpired();

// Email de verificación enviado
showToast.verificationEmailSent();
```

### Otras Notificaciones

```typescript
// Perfil actualizado
showToast.profileUpdated();

// Contraseña actualizada
showToast.passwordUpdated();

// Error de validación
showToast.validationError('Por favor completa todos los campos');

// Error de red
showToast.networkError();

// Operación exitosa genérica
showToast.operationSuccess('El archivo se subió correctamente');
```

### Toast con Promise (Loading → Success/Error)

```typescript
import { showToast } from '@/lib/utils/toast';

const uploadFile = async (file: File) => {
  return showToast.promise(fetch('/api/upload', { method: 'POST', body: file }), {
    loading: 'Subiendo archivo...',
    success: 'Archivo subido exitosamente',
    error: 'Error al subir el archivo',
  });
};
```

## 🎯 Integración en Componentes

### Ejemplo: Formulario de Registro

```tsx
'use client';

import { showToast } from '@/lib/utils/toast';

export function RegisterForm() {
  const handleSubmit = async (data: FormData) => {
    try {
      const result = await registerUser(data);

      if (result.error) {
        showToast.authError(result.error);
        return;
      }

      showToast.registerSuccess(result.user.firstName);
      router.push('/dashboard');
    } catch (error) {
      showToast.networkError();
    }
  };

  return <form onSubmit={handleSubmit}>{/* Tu formulario */}</form>;
}
```

### Ejemplo: Validación de Formulario

```tsx
import { showToast } from '@/lib/utils/toast';
import { zodResolver } from '@hookform/resolvers/zod';

export function MyForm() {
  const {
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    // Mostrar toast cuando hay errores de validación
    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0]?.message;
      if (firstError) {
        showToast.validationError(firstError as string);
      }
    }
  }, [errors]);

  return <form>{/* ... */}</form>;
}
```

## 🎨 Personalización de Estilos

Los toasts están estilizados con las siguientes clases:

- **Success**: Fondo verde claro, texto verde oscuro
- **Error**: Fondo rojo claro, texto rojo oscuro
- **Warning**: Fondo amarillo claro, texto amarillo oscuro
- **Info**: Fondo azul claro, texto azul oscuro

### Posición del Toast

Por defecto está en `top-right`. Para cambiarla, edita `components/ui/toaster.tsx`:

```tsx
<Sonner
  position="top-right" // Opciones: top-left, top-center, top-right, bottom-left, bottom-center, bottom-right
  // ... resto de props
/>
```

## 🔧 Configuración Avanzada

### Duración Personalizada

```typescript
import { toast } from 'sonner';

toast.success('Mensaje', {
  description: 'Descripción',
  duration: 10000, // 10 segundos
});
```

### Toast con Acción

```typescript
import { toast } from 'sonner';

toast.success('Cambios guardados', {
  description: 'Tu perfil ha sido actualizado',
  action: {
    label: 'Deshacer',
    onClick: () => console.log('Deshacer'),
  },
});
```

### Toast con ID Único

```typescript
import { toast } from 'sonner';

const toastId = toast.loading('Cargando...');

// Más tarde...
toast.success('¡Completado!', { id: toastId });
```

## 📊 Estado Actual de Implementación

### ✅ Implementado

- ✅ Componente Toaster integrado en layout
- ✅ Utilidades helper en `lib/utils/toast.ts`
- ✅ Notificaciones de registro exitoso
- ✅ Notificaciones de login exitoso
- ✅ Notificaciones de errores de autenticación
- ✅ Notificaciones de rate limiting
- ✅ Estilos personalizados para cada tipo

### 🎯 Casos de Uso Actuales

1. **Registro de usuario**:
   - ✅ Toast de éxito con mensaje de verificación de email
   - ✅ Toast de error si ya existe el usuario
   - ✅ Toast de rate limiting si excede intentos

2. **Login de usuario**:
   - ✅ Toast de bienvenida con nombre del usuario
   - ✅ Toast de error si credenciales incorrectas
   - ✅ Toast de advertencia si email no confirmado

3. **Validaciones**:
   - ✅ Mensajes de error de formulario inline
   - ✅ Toast adicional para límite de intentos

## 🚀 Próximas Mejoras Sugeridas

1. **Notificaciones de Depósitos/Retiros**:

```typescript
showToast.depositSuccess(amount: number)
showToast.withdrawalSuccess(amount: number)
```

2. **Notificaciones de Juego**:

```typescript
showToast.gameWin(amount: number)
showToast.gameLose()
```

3. **Notificaciones de Sistema**:

```typescript
showToast.maintenance()
showToast.newFeature(featureName: string)
```

## 💡 Mejores Prácticas

1. **Usa mensajes claros y concisos**

   ```typescript
   // ❌ Malo
   showToast.error('Error');

   // ✅ Bueno
   showToast.authError('El email ingresado no está registrado');
   ```

2. **Evita múltiples toasts simultáneos**

   ```typescript
   // Cierra el anterior antes de mostrar uno nuevo
   showToast.dismiss();
   showToast.success('Nueva operación');
   ```

3. **Usa el tipo correcto para cada situación**
   - `success`: Operaciones completadas exitosamente
   - `error`: Errores que el usuario debe conocer
   - `warning`: Advertencias que requieren atención
   - `info`: Información general sin urgencia

4. **Provee contexto útil**

   ```typescript
   // ❌ Malo
   showToast.error('Error al guardar');

   // ✅ Bueno
   showToast.error('Error al guardar', 'Verifica tu conexión a internet e intenta nuevamente');
   ```

## 📱 Compatibilidad

- ✅ Desktop
- ✅ Mobile
- ✅ Tablets
- ✅ Todos los navegadores modernos

---

**Documentación de Sonner**: https://sonner.emilkowal.ski/
