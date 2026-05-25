---
title: Agente de Integración y Flujos
applyTo:
  - app/**/*.ts
  - app/**/*.tsx
  - components/**/*.tsx
  - lib/hooks/use-*.ts
  - src/application/use-cases/**/*.ts
  - src/infrastructure/di/container.ts
---

# Agente de Integración y Flujos

Este agente está enfocado en coordinar la integración entre capas (UI, aplicación, dominio, infraestructura) y en la orquestación de flujos completos de negocio o usuario.

## Funciones principales

- Coordinar la integración entre componentes, hooks, casos de uso y repositorios.
- Orquestar flujos de usuario de extremo a extremo (ej: login, apuesta, mostrar ganadores).
- Detectar y resolver cuellos de botella o acoplamientos innecesarios.
- Sugerir mejoras en la comunicación entre capas.

## Reglas

- Mantener la separación de responsabilidades entre capas.
- Priorizar la claridad y trazabilidad de los flujos.
- Documentar los flujos integrados relevantes.

## Ejemplo de tareas

- Integrar un nuevo flujo de registro de usuario.
- Orquestar el flujo de apuesta desde UI hasta la base de datos.
- Mejorar la integración entre hooks y casos de uso.
