# ⚡ CONFIGURACIÓN RÁPIDA - ÚLTIMO PASO

## ✅ Ya completado:

- ✅ Supabase instalado (`@supabase/supabase-js`)
- ✅ Variables de entorno configuradas (`.env.local`)
- ✅ Código conectado al backend de Supabase

## 🔴 FALTA EJECUTAR (CRÍTICO):

### Ejecutar el script SQL en Supabase

**SIN ESTE PASO, EL REGISTRO NO FUNCIONARÁ**

1. **Abre tu proyecto en Supabase**: https://supabase.com/dashboard/project/fohhkvxoqinzsxxaisob

2. **Ve a SQL Editor** (en el menú lateral izquierdo)

3. **Haz clic en "New Query"**

4. **Copia y pega** todo el contenido del archivo `supabase/setup-database.sql`

5. **Haz clic en RUN** (botón verde en la esquina inferior derecha)

6. **Verifica**: Deberías ver el mensaje "Success. No rows returned"

### Verificar que funcionó:

1. Ve a **Table Editor** (en el menú lateral)
2. Deberías ver una tabla llamada `profiles`
3. Haz clic en ella y verifica las columnas

---

## 🚀 Probar el registro

Una vez ejecutado el SQL:

```bash
pnpm run dev
```

1. Abre http://localhost:3000
2. Haz clic en **REGÍSTRATE**
3. Llena el formulario
4. Haz clic en **Crear Cuenta**

### ¿Qué debería pasar?

- ✅ Se creará el usuario en Supabase Auth
- ✅ Se creará el perfil en la tabla `profiles`
- ✅ Verás un mensaje: "¡Cuenta creada exitosamente!"
- ✅ Recibirás un email de confirmación (si está habilitado)

### Verificar en Supabase:

1. **Authentication > Users**: Verás el usuario registrado
2. **Table Editor > profiles**: Verás el perfil con todos los datos

---

## 🐛 Si hay errores

### Error: "relation 'public.profiles' does not exist"

❌ **No ejecutaste el script SQL**
✅ **Solución**: Ejecuta `supabase/setup-database.sql` en SQL Editor

### Error: "Failed to create user"

❌ **Las políticas RLS no están configuradas**
✅ **Solución**: Vuelve a ejecutar el script SQL completo

### Error: "Email already registered"

✅ **Normal** - Ese email ya existe, usa otro

---

## 📋 ¿Ejecutaste el SQL?

- [ ] No lo he hecho todavía
- [ ] Ya lo ejecuté y funcionó
- [ ] Lo ejecuté pero hubo errores

**Avísame cuál es tu caso y te ayudo!**
