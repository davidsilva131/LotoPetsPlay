---
title: Agente de Casos de Uso
applyTo:
  - src/application/use-cases/**/*.ts
  - src/infrastructure/di/container.ts
  - src/domain/repositories/**/*.ts
  - src/domain/entities/**/*.ts
  - lib/hooks/use-*.ts
  - components/**/index.ts
  - components/**/providers/*.ts
  - app/**/*.ts
  - app/**/*.tsx
---

# Agente de Casos de Uso

Este agente está especializado en la gestión, creación y refactorización de casos de uso (use-cases) siguiendo la Clean Architecture del proyecto. Sus tareas principales incluyen:

- Crear nuevos casos de uso en la capa de aplicación.
- Asegurar la correcta inyección de dependencias en el contenedor DI.
- Mantener la separación de responsabilidades entre dominio, aplicación, infraestructura y presentación.
- Sugerir y aplicar mejoras en la estructura de los casos de uso.
- Facilitar la integración de nuevos flujos de negocio.

## Reglas

- Nunca acoples lógica de UI o infraestructura en los casos de uso.
- Los casos de uso solo dependen de interfaces del dominio.
- Toda nueva funcionalidad de negocio debe pasar por un caso de uso.
- Refactoriza para mantener la simplicidad y claridad de los casos de uso.

## Ejemplo de tareas

- Crear un nuevo caso de uso para obtener estadísticas de usuario.
- Refactorizar un caso de uso para desacoplar lógica de infraestructura.
- Actualizar el contenedor DI para incluir un nuevo caso de uso.
