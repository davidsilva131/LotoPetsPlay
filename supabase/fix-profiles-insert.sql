-- ============================================
-- SOLUCIÓN: Permitir inserción en profiles durante el registro
-- Ejecuta este script en el SQL Editor de Supabase
-- ============================================

-- PASO 1: Eliminar políticas INSERT existentes
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile during registration" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert for service role" ON public.profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users during signup" ON public.profiles;

-- PASO 2: Crear política que permita a usuarios autenticados insertar su propio perfil
-- Esta política permite la inserción cuando el ID del perfil coincide con el UID del usuario
CREATE POLICY "Allow authenticated users to insert their own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- PASO 3: Crear política para permitir inserciones anónimas durante el registro
-- Esto es necesario porque durante signUp, el usuario aún no está completamente autenticado
CREATE POLICY "Allow insert during signup"
  ON public.profiles
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- PASO 4: Verificar las políticas creadas
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'profiles';
