# Configuración de Supabase para LotoPetsPlay

## 📋 Pasos para configurar Supabase

### 1. Crear proyecto en Supabase

1. Ve a [https://supabase.com](https://supabase.com)
2. Crea una nueva organización o usa una existente
3. Haz clic en "New Project"
4. Completa:
   - **Name**: LotoPetsPlay
   - **Database Password**: (guarda esta contraseña de manera segura)
   - **Region**: Selecciona la más cercana a tus usuarios
   - **Pricing Plan**: Free (para desarrollo)

### 2. Obtener las credenciales del proyecto

Una vez creado el proyecto:

1. Ve a **Project Settings** (ícono de engranaje en el sidebar)
2. Ve a la sección **API**
3. Copia los siguientes valores:
   - **Project URL** (ejemplo: `https://xxxxxxxxxxxxx.supabase.co`)
   - **anon/public key** (es la clave pública)

### 3. Configurar variables de entorno

Abre el archivo `.env.local` en la raíz del proyecto y reemplaza:

```env
NEXT_PUBLIC_SUPABASE_URL=tu_project_url_aqui
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_aqui
```

### 4. Ejecutar el script SQL

1. En tu proyecto de Supabase, ve a **SQL Editor** (en el sidebar izquierdo)
2. Haz clic en "New Query"
3. Copia y pega todo el contenido del archivo `supabase/setup-database.sql`
4. Haz clic en **Run** (o presiona Ctrl/Cmd + Enter)
5. Verifica que se ejecutó sin errores

### 5. Verificar la configuración

Después de ejecutar el script, verifica en Supabase:

1. Ve a **Table Editor**
2. Deberías ver la tabla `profiles` con las siguientes columnas:
   - id (uuid)
   - email (text)
   - first_name (text)
   - last_name (text)
   - phone_number (text)
   - document_type (text)
   - document_number (text)
   - username (text)
   - avatar_url (text)
   - is_online (boolean)
   - created_at (timestamp)
   - updated_at (timestamp)

3. Ve a **Authentication > Policies**
4. Verifica que existen las políticas RLS para la tabla `profiles`

## 🔧 Configuración de Email (Opcional pero recomendado)

Por defecto, Supabase usa un servicio de email limitado. Para producción, configura un proveedor:

1. Ve a **Authentication > Email Templates**
2. Personaliza las plantillas de email (confirmación, recuperación de contraseña, etc.)

Para configurar un proveedor SMTP personalizado:

1. Ve a **Project Settings > Auth**
2. Desactiva "Enable email confirmations" temporalmente para desarrollo
3. Para producción, configura SMTP en **Settings > Auth > SMTP Settings**

## 🚀 Probar el registro

Una vez configurado todo:

```bash
pnpm run dev
```

Prueba registrar un usuario desde tu aplicación. Si todo está bien:

- El usuario aparecerá en **Authentication > Users**
- El perfil aparecerá en **Table Editor > profiles**

## 📝 Notas importantes

- **RLS está habilitado**: Solo los usuarios autenticados pueden ver/editar su propio perfil
- **Email único**: No se pueden registrar dos usuarios con el mismo email
- **Documento único**: No se pueden registrar dos usuarios con el mismo número de documento
- **Confirmación de email**: Por defecto está habilitada. Puedes deshabilitarla en desarrollo

## 🔍 Debugging

Si tienes problemas:

1. **Revisa los logs en Supabase**: Ve a **Logs** en el sidebar
2. **Verifica las políticas RLS**: Asegúrate que las políticas permitan las operaciones
3. **Revisa la consola del navegador**: Busca errores de autenticación
4. **Verifica las variables de entorno**: Asegúrate que estén correctamente configuradas

## 📚 Estructura de autenticación implementada

```
src/
├── domain/
│   ├── entities/
│   │   ├── User.ts (actualizado)
│   │   ├── RegisterData.ts
│   │   └── LoginCredentials.ts
│   └── repositories/
│       └── IAuthRepository.ts (nuevo)
├── application/
│   └── use-cases/
│       ├── RegisterUserUseCase.ts (nuevo)
│       └── LoginUserUseCase.ts (nuevo)
└── infrastructure/
    ├── config/
    │   └── supabase.ts (nuevo)
    ├── repositories/
    │   └── AuthRepository.ts (nuevo)
    └── di/
        └── container.ts (actualizado)
```
