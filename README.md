# 🎰 Loto Pets Play

**Plataforma de Lotería de Animales Online | Juega, Apuesta y Gana**

[![Next.js](https://img.shields.io/badge/Next.js-16.0-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.0-38B2AC)](https://tailwindcss.com/)
[![SEO Optimized](https://img.shields.io/badge/SEO-Optimized-green)]()

---

## 🎯 Sobre el Proyecto

Loto Pets Play es una plataforma de lotería online innovadora donde los usuarios pueden:

- 🎮 **Jugar a la ruleta de animales** - Cada número está asociado a un animal específico
- 💰 **Apostar y ganar premios** - Sistema de apuestas con premios en efectivo
- 🔐 **Registro seguro** - Proceso de registro rápido y verificado
- 💳 **Depósitos y retiros** - Sistema de pagos seguro e instantáneo
- 📊 **Historial de juegos** - Seguimiento completo de tus apuestas y ganancias

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- pnpm (recomendado) o npm

### Installation

```bash
# Clonar el repositorio
git clone https://github.com/F1shing-Bugs/LotoPetsPlay.git
cd LotoPetsPlay

# Instalar dependencias
pnpm install

# Configurar variables de entorno
cp .env.example .env.local
# Edita .env.local con tus configuraciones

# Ejecutar en desarrollo
pnpm dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

---

## 📁 Estructura del Proyecto

```
loto-pets-play/
├── app/                          # App Router de Next.js
│   ├── layout.tsx               # Layout principal con SEO optimizado
│   ├── page.tsx                 # Página de inicio
│   ├── robots.ts                # Generador de robots.txt
│   ├── sitemap.ts               # Generador de sitemap.xml
│   ├── manifest.ts              # PWA manifest
│   └── opengraph-image.tsx      # Imagen Open Graph dinámica
│
├── components/
│   ├── ui/                      # Componentes de UI (shadcn/ui)
│   ├── seo/                     # Componentes SEO
│   │   ├── structured-data.tsx  # JSON-LD injection
│   │   ├── breadcrumbs.tsx      # Breadcrumbs con Schema.org
│   │   └── seo-elements.tsx     # Elementos optimizados para SEO
│   └── providers/               # Providers de contexto
│
├── lib/
│   ├── utils.ts                 # Utilidades generales
│   ├── seo.ts                   # Funciones y schemas SEO
│   └── hooks/
│       └── use-analytics.ts     # Hooks de analytics y tracking
│
├── public/                      # Archivos estáticos
│   ├── assets/
│   └── backgrounds/
│
├── SEO-GUIDE.md                 # 📚 Guía completa de SEO
├── SEO-README.md                # ⚡ Quick start SEO
├── SEO-CHECKLIST.md             # ✅ Checklist de SEO
└── DEPLOYMENT-SEO.md            # 🚀 Guía de deployment
```

---

## 🎨 Características

### ✨ Funcionalidades del Juego

- **Ruleta de Animales**: Sistema de lotería estilo ruleta con animales
- **Apuestas en tiempo real**: Apuesta por tu animal favorito
- **Múltiples opciones de pago**: Depósitos y retiros seguros
- **Historial completo**: Seguimiento de todas tus jugadas
- **Sistema de premios**: Gana según tus aciertos
- **Responsive**: Juega desde cualquier dispositivo

### 🔐 Seguridad

- Autenticación de usuarios
- Transacciones encriptadas
- Verificación de identidad
- Protección contra fraude
- Sistema de límites de apuesta

### ⚡ Tecnologías

- **Framework**: Next.js 16.0 (App Router)
- **Lenguaje**: TypeScript 5
- **Estilos**: Tailwind CSS 4
- **Componentes**: shadcn/ui + Radix UI
- **Fuente**: Poppins (Google Fonts)

### 🎯 SEO & Performance

- ✅ Metadata completa para buscadores
- ✅ Datos estructurados (Schema.org)
- ✅ Sitemap dinámico
- ✅ PWA ready
- ✅ Core Web Vitals optimizados
- ✅ Security headers
- ✅ Image optimization

### 📊 Analytics

- Google Analytics 4
- Google Tag Manager
- Facebook Pixel
- Event tracking completo
- Conversion tracking

### 🎨 Diseño

- **Colores de marca**:
  - Violet Royal: `#483E8C`
  - Blue Ocean: `#1730C0`
  - Green Nature: `#418C0B`
  - Yellow Sun: `#F2D231`
  - Orange Fire: `#F28B30`
  - Red Passion: `#F32613`
- Modo oscuro/claro
- Responsive design
- Accesibilidad WCAG

---

## 🛠️ Scripts Disponibles

```bash
# Desarrollo
pnpm dev          # Inicia servidor de desarrollo

# Producción
pnpm build        # Build de producción
pnpm start        # Inicia servidor de producción

# Calidad
pnpm lint         # Ejecuta ESLint
pnpm type-check   # Verifica tipos TypeScript

# Schema
bash scripts/verify-schema-sync.sh   # Falla si la DB remota drifted de supabase/migrations/
```

---

## 🌐 Variables de Entorno

Crea un archivo `.env.local` basado en `.env.example`:

```env
# Requerido
NEXT_PUBLIC_SITE_URL=https://lotopetsplay.com

# Analytics (Opcional)
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX
NEXT_PUBLIC_GTM_ID=GTM-XXXXXXX
NEXT_PUBLIC_FB_PIXEL_ID=XXXXXXXXXXXX

# Verificaciones
NEXT_PUBLIC_GOOGLE_VERIFICATION=tu-codigo
NEXT_PUBLIC_BING_VERIFICATION=tu-codigo
```

---

## 📦 Deployment

### Vercel (Recomendado)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/F1shing-Bugs/LotoPetsPlay)

1. Conecta tu repositorio a Vercel
2. Configura las variables de entorno
3. Deploy automático en cada push a `main`

### Otros Servicios

- **Netlify**: Compatible
- **AWS Amplify**: Compatible
- **Railway**: Compatible
- **DigitalOcean**: Compatible

Ver [DEPLOYMENT-SEO.md](./DEPLOYMENT-SEO.md) para instrucciones detalladas.

---

## 🧪 Testing SEO

```bash
# Build de producción
pnpm build

# Iniciar servidor
pnpm start
```

---

## 🤝 Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add: amazing feature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

---

## 📄 License

Este proyecto es privado y está protegido por derechos de autor.

---

## 👥 Team

**Loto Pets Play Development Team**

- Repository: [F1shing-Bugs/LotoPetsPlay](https://github.com/F1shing-Bugs/LotoPetsPlay)
- Branch: DEV

---

## 📞 Soporte

Para soporte técnico o preguntas:

- Email: soporte@lotopetsplay.com
- Documentación: [Next.js Docs](https://nextjs.org/docs)

---

## ⚠️ Nota Legal

Este es un proyecto de lotería online. El juego debe ser usado de forma responsable. Solo para mayores de 18 años. Consulta las regulaciones locales sobre juegos de azar en tu jurisdicción.

---

**Built with ❤️ using Next.js, TypeScript, and Tailwind CSS**
