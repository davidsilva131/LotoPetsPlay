# 🚀 Guía de Configuración - Backend de Registro con Supabase

## ✅ Lo que ya está hecho (código implementado)

He creado toda la infraestructura backend para el registro de usuarios siguiendo Clean Architecture:

### Archivos creados/modificados:

1. **Configuración de Supabase**
   - `src/infrastructure/config/supabase.ts` - Cliente de Supabase
   - `.env.local` - Variables de entorno (necesitas completarlas)

2. **Capa de Dominio**
   - `src/domain/entities/User.ts` - Actualizado con nuevos campos
   - `src/domain/repositories/IAuthRepository.ts` - Interface del repositorio

3. **Capa de Aplicación**
   - `src/application/use-cases/RegisterUserUseCase.ts` - Caso de uso de registro
   - `src/application/use-cases/LoginUserUseCase.ts` - Caso de uso de login

4. **Capa de Infraestructura**
   - `src/infrastructure/repositories/AuthRepository.ts` - Implementación con Supabase
   - `src/infrastructure/di/container.ts` - Actualizado con dependencias de auth

5. **Scripts SQL**
   - `supabase/setup-database.sql` - Script para crear las tablas y políticas
   - `supabase/README.md` - Documentación completa

---

## 📋 PASOS QUE DEBES SEGUIR

### Paso 1: Instalar dependencias

```bash
# Si solucionaste el problema de PowerShell:
pnpm add @supabase/supabase-js

# O usando npm:
npm install @supabase/supabase-js
```

### Paso 2: Crear proyecto en Supabase

1. Ve a **https://supabase.com** e inicia sesión
2. Crea un nuevo proyecto:
   - **Name**: LotoPetsPlay
   - **Database Password**: (guárdala de manera segura)
   - **Region**: Selecciona la más cercana (ej: South America)
   - **Plan**: Free (para desarrollo)

3. Espera a que el proyecto se cree (toma 1-2 minutos)

### Paso 3: Obtener credenciales

1. En tu proyecto de Supabase, ve a **Settings** (icono de engranaje)
2. Ve a **API** en el menú lateral
3. Copia estos dos valores:
   - **Project URL** (algo como: `https://xxxxx.supabase.co`)
   - **anon public** (una clave larga que empieza con `eyJ...`)

### Paso 4: Configurar variables de entorno

Abre el archivo `.env.local` (ya lo creé en la raíz del proyecto) y reemplaza:

```env
NEXT_PUBLIC_SUPABASE_URL=pega_aqui_tu_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=pega_aqui_tu_anon_key
```

**Ejemplo:**

```env
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijk.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Paso 5: Ejecutar el script SQL en Supabase

1. En Supabase, ve a **SQL Editor** (en el menú lateral izquierdo)
2. Haz clic en **New Query**
3. Abre el archivo `supabase/setup-database.sql` que creé
4. Copia TODO el contenido del archivo
5. Pégalo en el SQL Editor de Supabase
6. Haz clic en **Run** (o presiona `Ctrl + Enter`)
7. Verifica que diga "Success. No rows returned"

### Paso 6: Verificar la configuración

1. Ve a **Table Editor** en Supabase
2. Deberías ver una tabla llamada `profiles` con estas columnas:
   - id, email, first_name, last_name, phone_number
   - document_type, document_number, username
   - avatar_url, is_online, created_at, updated_at

3. Ve a **Authentication** > **Policies**
4. Deberías ver 3 políticas para la tabla `profiles`

### Paso 7: (Opcional) Configurar email para desarrollo

Por defecto, Supabase requiere confirmación de email. Para desarrollo:

1. Ve a **Authentication** > **Providers** > **Email**
2. Desactiva temporalmente "Confirm email"
3. Guarda los cambios

### Paso 8: Probar el registro

Inicia tu aplicación:

```bash
pnpm run dev
```

---

## 🎯 Cómo usar el registro en tu aplicación

Ahora puedes usar el caso de uso de registro en tus componentes:

```typescript
import { registerUserUseCase } from '@/infrastructure/di/container';
import { RegisterData } from '@/domain/entities/RegisterData';

// En tu componente o función
const handleRegister = async (formData: RegisterData) => {
  const result = await registerUserUseCase.execute(formData);

  if (result.error) {
    console.error('Error al registrar:', result.error);
    // Mostrar mensaje de error al usuario
  } else {
    console.log('Usuario registrado:', result.user);
    // Redirigir o mostrar mensaje de éxito
  }
};
```

---

## 🔍 Verificar que todo funciona

Después de registrar un usuario:

1. **En Supabase Authentication**:
   - Ve a **Authentication** > **Users**
   - Deberías ver el usuario registrado

2. **En la tabla profiles**:
   - Ve a **Table Editor** > **profiles**
   - Deberías ver el perfil del usuario

---

## ❓ Solución de problemas

### Error: "Missing Supabase environment variables"

- Verifica que el archivo `.env.local` existe en la raíz
- Verifica que las variables estén correctamente configuradas
- Reinicia el servidor de desarrollo

### Error: "relation 'public.profiles' does not exist"

- No ejecutaste el script SQL en Supabase
- Ve a SQL Editor y ejecuta `supabase/setup-database.sql`

### Error: "Failed to create user"

- Revisa los logs en Supabase (ve a **Logs** en el menú)
- Verifica que las políticas RLS estén habilitadas

---

## 📚 Próximos pasos

Una vez que el registro funcione, puedes:

1. Implementar el login en el componente `LoginModal`
2. Implementar el registro en el componente `RegisterModal`
3. Agregar manejo de sesiones con Supabase
4. Agregar recuperación de contraseña
5. Implementar perfiles de usuario

---

## 🎉 ¡Listo!

Siguiendo estos pasos tendrás un backend completo de autenticación con:

- ✅ Registro de usuarios
- ✅ Login
- ✅ Logout
- ✅ Gestión de sesiones
- ✅ Seguridad con RLS
- ✅ Arquitectura limpia y escalable

¿Necesitas ayuda con algún paso? ¡Avísame!
