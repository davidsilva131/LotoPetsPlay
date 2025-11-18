-- ============================================
-- CONFIGURACIÓN DE SEGURIDAD PARA SUPABASE
-- Ejecuta este script en el SQL Editor de Supabase
-- ============================================

-- 1. CONFIGURAR CONFIRMACIÓN DE EMAIL OBLIGATORIA
-- Ve a: Authentication → Settings → Email Auth
-- Activa: "Enable email confirmations"
-- Esto enviará un email de confirmación antes de permitir el login

-- 2. CONFIGURAR POLÍTICAS DE CONTRASEÑA
-- Ve a: Authentication → Settings → Password
-- Configura:
-- - Minimum password length: 8
-- - Require uppercase: true
-- - Require lowercase: true  
-- - Require numbers: true
-- - Require special characters: true

-- 3. CONFIGURAR RATE LIMITING EN SUPABASE
-- Ve a: Authentication → Rate Limits
-- Configura:
-- - Per hour: 10 (registros por hora por IP)
-- - Per minute: 2 (registros por minuto por IP)

-- 4. HABILITAR CAPTCHA (Opcional pero recomendado)
-- Ve a: Authentication → Settings
-- Integra con hCaptcha o reCAPTCHA para prevenir bots

-- 5. CREAR FUNCIÓN PARA LOGGING DE INTENTOS DE REGISTRO
CREATE TABLE IF NOT EXISTS public.auth_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL,
  user_id UUID,
  email TEXT,
  ip_address TEXT,
  user_agent TEXT,
  success BOOLEAN DEFAULT false,
  error_message TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear índices para mejorar consultas
CREATE INDEX IF NOT EXISTS idx_auth_logs_created_at ON public.auth_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_logs_event_type ON public.auth_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_auth_logs_user_id ON public.auth_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_logs_email ON public.auth_logs(email);

-- Habilitar RLS
ALTER TABLE public.auth_logs ENABLE ROW LEVEL SECURITY;

-- Solo service_role puede insertar y leer logs
CREATE POLICY "Service role can manage auth logs"
  ON public.auth_logs
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- 6. CREAR FUNCIÓN PARA VALIDAR EMAILS DESECHABLES
CREATE OR REPLACE FUNCTION public.is_disposable_email(email_address TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  domain TEXT;
  disposable_domains TEXT[] := ARRAY[
    'tempmail.com',
    'throwaway.email',
    '10minutemail.com',
    'guerrillamail.com',
    'mailinator.com',
    'yopmail.com',
    'temp-mail.org',
    'fakeinbox.com'
  ];
BEGIN
  domain := LOWER(SPLIT_PART(email_address, '@', 2));
  RETURN domain = ANY(disposable_domains);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 7. AGREGAR VERIFICACIÓN DE EMAIL DESECHABLE AL TRIGGER
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$ 
BEGIN
  -- Verificar si es un email desechable
  IF public.is_disposable_email(NEW.email) THEN
    RAISE EXCEPTION 'No se permiten correos electrónicos desechables';
  END IF;

  -- Crear perfil
  INSERT INTO public.profiles (
    id,
    email,
    first_name,
    last_name,
    phone_number,
    document_type,
    document_number,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone_number', ''),
    COALESCE(NEW.raw_user_meta_data->>'document_type', ''),
    COALESCE(NEW.raw_user_meta_data->>'document_number', ''),
    NOW(),
    NOW()
  );
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Error creando perfil: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- 8. CREAR ÍNDICE ÚNICO EN DOCUMENT_NUMBER PARA PREVENIR DUPLICADOS
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_document_number_unique 
  ON public.profiles(document_number) 
  WHERE document_number IS NOT NULL AND document_number != '';

-- 9. AGREGAR CONSTRAINT PARA VALIDAR FORMATO DE EMAIL
ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_email_format_check;
  
ALTER TABLE public.profiles 
  ADD CONSTRAINT profiles_email_format_check 
  CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

-- 10. AGREGAR CONSTRAINT PARA VALIDAR TELÉFONO
ALTER TABLE public.profiles 
  DROP CONSTRAINT IF EXISTS profiles_phone_format_check;
  
ALTER TABLE public.profiles 
  ADD CONSTRAINT profiles_phone_format_check 
  CHECK (phone_number ~ '^[0-9+\-() ]+$' AND LENGTH(REGEXP_REPLACE(phone_number, '[^0-9]', '', 'g')) >= 10);

COMMENT ON TABLE public.auth_logs IS 'Registro de eventos de autenticación para auditoría y seguridad';
COMMENT ON FUNCTION public.is_disposable_email IS 'Verifica si un email pertenece a un servicio de correo desechable';
