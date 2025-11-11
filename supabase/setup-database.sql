-- ============================================
-- CONFIGURACIÓN DE BASE DE DATOS PARA REGISTRO DE USUARIOS
-- Ejecuta este script en el SQL Editor de Supabase
-- ============================================

-- 1. Crear tabla de perfiles de usuario
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  document_type TEXT NOT NULL,
  document_number TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE,
  avatar_url TEXT,
  is_online BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Habilitar Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. Políticas de seguridad para la tabla profiles

-- Política: Los usuarios pueden ver su propio perfil
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Política: Los usuarios pueden actualizar su propio perfil
CREATE POLICY "Users can update their own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- Política: Permitir insertar perfiles durante el registro (CRITICAL FIX)
-- Esta política permite que cualquier usuario autenticado pueda insertar su perfil
-- siempre y cuando el ID coincida con su UID de autenticación
CREATE POLICY "Users can insert their own profile during registration"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Política adicional: Permitir que el sistema cree perfiles (para service role)
-- Esto permite que triggers automáticos o funciones de servicio creen perfiles
CREATE POLICY "Enable insert for service role"
  ON public.profiles
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- 4. Crear función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. Crear trigger para actualizar updated_at
CREATE TRIGGER on_profile_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 6. Crear índices para mejorar el rendimiento
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_document_number ON public.profiles(document_number);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- 7. Comentarios para documentación
COMMENT ON TABLE public.profiles IS 'Perfiles de usuarios registrados en la plataforma';
COMMENT ON COLUMN public.profiles.id IS 'UUID del usuario (referencia a auth.users)';
COMMENT ON COLUMN public.profiles.email IS 'Correo electrónico del usuario';
COMMENT ON COLUMN public.profiles.first_name IS 'Nombres del usuario';
COMMENT ON COLUMN public.profiles.last_name IS 'Apellidos del usuario';
COMMENT ON COLUMN public.profiles.phone_number IS 'Número de teléfono del usuario';
COMMENT ON COLUMN public.profiles.document_type IS 'Tipo de documento (CC, TI, CE, PP)';
COMMENT ON COLUMN public.profiles.document_number IS 'Número de documento de identidad';
