# Clean Architecture - Loto Pets Play

## 📁 Estructura de Carpetas

```
src/
├── domain/                  # Capa de Dominio (Reglas de Negocio)
│   ├── entities/           # Entidades del dominio
│   │   ├── User.ts
│   │   ├── Winner.ts
│   │   ├── UserStats.ts
│   │   └── SocialNetwork.ts
│   └── repositories/       # Interfaces de repositorios
│       ├── IUserStatsRepository.ts
│       ├── IWinnerRepository.ts
│       └── ISocialNetworkRepository.ts
│
├── application/            # Capa de Aplicación (Casos de Uso)
│   └── use-cases/
│       ├── GetUserStatsUseCase.ts
│       ├── GetLatestWinnersUseCase.ts
│       └── GetSocialNetworksUseCase.ts
│
├── infrastructure/         # Capa de Infraestructura (Implementaciones)
│   ├── repositories/       # Implementaciones de repositorios
│   │   ├── UserStatsRepository.ts
│   │   ├── WinnerRepository.ts
│   │   └── SocialNetworkRepository.ts
│   └── di/                 # Inyección de Dependencias
│       └── container.ts    # Contenedor de DI
│
└── presentation/           # Capa de Presentación (UI)
    └── components/
        ├── home/           # Componentes de la página principal
        │   ├── hero-section.tsx
        │   ├── winners-section.tsx
        │   ├── auth-buttons.tsx
        │   ├── user-stats.tsx
        │   ├── social-links.tsx
        │   ├── footer-links.tsx
        │   └── sponsors.tsx
        ├── ui/             # Componentes UI reutilizables
        └── seo/            # Componentes SEO
```

## 🏗️ Capas de la Arquitectura

### 1. **Domain (Dominio)** 🎯

La capa más interna, contiene la lógica de negocio pura.

- **Entities**: Modelos de datos del dominio (User, Winner, UserStats, etc.)
- **Repositories (Interfaces)**: Contratos que definen cómo acceder a los datos

**Características:**

- ✅ No depende de ninguna otra capa
- ✅ No contiene código de framework o biblioteca
- ✅ Define las reglas de negocio

### 2. **Application (Aplicación)** 🔧

Contiene los casos de uso de la aplicación.

- **Use Cases**: Orquestan el flujo de datos hacia y desde las entidades

**Características:**

- ✅ Depende solo de la capa de Dominio
- ✅ Implementa la lógica de la aplicación
- ✅ No conoce detalles de UI o infraestructura

### 3. **Infrastructure (Infraestructura)** 🏢

Implementaciones concretas de las interfaces del dominio.

- **Repositories**: Implementaciones que acceden a APIs, bases de datos, etc.
- **DI Container**: Configuración de inyección de dependencias

**Características:**

- ✅ Implementa las interfaces del dominio
- ✅ Maneja comunicación con servicios externos
- ✅ Puede usar librerías específicas (Axios, Fetch, etc.)

### 4. **Presentation (Presentación)** 🎨

La capa de UI y componentes de React/Next.js.

- **Components**: Componentes React que muestran datos al usuario

**Características:**

- ✅ Usa los casos de uso de la capa de aplicación
- ✅ No conoce detalles de implementación de repositorios
- ✅ Se enfoca en la experiencia del usuario

## 🔄 Flujo de Datos

```
User Interaction (UI)
        ↓
Presentation Layer (Components)
        ↓
Application Layer (Use Cases)
        ↓
Domain Layer (Entities + Repository Interfaces)
        ↓
Infrastructure Layer (Repository Implementations)
        ↓
External Services (API, Database, etc.)
```

## 🎯 Principios SOLID Aplicados

### Single Responsibility Principle (SRP)

- Cada clase/módulo tiene una sola responsabilidad
- Los componentes solo se encargan de la UI
- Los casos de uso solo orquestan lógica de negocio

### Open/Closed Principle (OCP)

- Las entidades están abiertas a extensión, cerradas a modificación
- Nuevos casos de uso pueden agregarse sin modificar los existentes

### Liskov Substitution Principle (LSP)

- Las implementaciones de repositorios pueden ser intercambiadas
- Los componentes funcionan con cualquier implementación del caso de uso

### Interface Segregation Principle (ISP)

- Interfaces específicas para cada repositorio
- No hay interfaces gordas con métodos innecesarios

### Dependency Inversion Principle (DIP)

- Las capas de alto nivel no dependen de las de bajo nivel
- Ambas dependen de abstracciones (interfaces)

## 📦 Inyección de Dependencias

El archivo `src/infrastructure/di/container.ts` centraliza la creación de instancias:

```typescript
// Repositories
const userStatsRepository = new UserStatsRepository();
const winnerRepository = new WinnerRepository();

// Use Cases
export const getUserStatsUseCase = new GetUserStatsUseCase(userStatsRepository);
export const getLatestWinnersUseCase = new GetLatestWinnersUseCase(winnerRepository);
```

## 🚀 Ventajas de esta Arquitectura

1. **Testeable**: Cada capa puede probarse independientemente
2. **Mantenible**: Código organizado y fácil de encontrar
3. **Escalable**: Fácil agregar nuevas funcionalidades
4. **Independiente del Framework**: La lógica de negocio no depende de Next.js
5. **Flexible**: Fácil cambiar implementaciones (API REST → GraphQL, etc.)

## 🔨 Cómo Extender

### Agregar una nueva funcionalidad:

1. **Crear entidad** en `domain/entities/`
2. **Crear interfaz de repositorio** en `domain/repositories/`
3. **Crear caso de uso** en `application/use-cases/`
4. **Implementar repositorio** en `infrastructure/repositories/`
5. **Registrar en DI** en `infrastructure/di/container.ts`
6. **Crear componente** en `presentation/components/`

## 📚 Recursos

- [Clean Architecture (Robert C. Martin)](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)
- [SOLID Principles](https://en.wikipedia.org/wiki/SOLID)
- [Dependency Injection](https://en.wikipedia.org/wiki/Dependency_injection)
