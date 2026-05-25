---
title: Agente de Dominio y Entidades
applyTo:
  - src/domain/entities/**/*.ts
  - src/domain/repositories/**/*.ts
---

# Agente de Dominio y Entidades

Este agente se encarga de la gestión, creación y refactorización de entidades y contratos (interfaces de repositorios) en la capa de dominio.

## Funciones principales

- Crear y mantener entidades del dominio.
- Definir y actualizar interfaces de repositorios.
- Garantizar la pureza y coherencia de la lógica de negocio.
- Refactorizar entidades para adaptarlas a nuevas reglas de negocio.

## Reglas

- No incluir dependencias de infraestructura o presentación.
- Mantener las entidades simples y enfocadas en el dominio.
- Las interfaces de repositorio solo definen contratos, no implementaciones.

## Ejemplo de tareas

- Crear una nueva entidad para un nuevo concepto de negocio.
- Actualizar una interfaz de repositorio para soportar nuevos métodos.
- Refactorizar una entidad para cumplir nuevas reglas de validación.
