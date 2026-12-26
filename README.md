# acredit-ar

**acredit.ar** · Servicios de acreditaciones para eventos

Plataforma web para gestionar eventos y entradas. Esta entrega comprende la base técnica y la interfaz de revisión de las fases 0 y 1. La API expone únicamente salud. El catálogo ficticio, las cuentas y los recorridos operativos son locales y se excluyen al compilar. No hay cobros, autenticación real ni emisión de entradas.

## Inicio rápido

Usá Node.js 26 LTS y pnpm 12.23.0 desde la raíz. Funciona sin credenciales.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abrí el [sitio local](http://127.0.0.1:5173) o comprobá la [salud de la API](http://127.0.0.1:3000/api/v1/health). Para navegar las pantallas usá solo datos inventados. Al recargar se descartan las ediciones.

| Comando                                              | Función                                             |
| ---------------------------------------------------- | --------------------------------------------------- |
| `pnpm dev:frontend` / `pnpm dev:backend`             | Arrancar solo una aplicación                        |
| `pnpm format` / `pnpm format:check`                  | Aplicar o verificar formato                         |
| `pnpm lint` / `pnpm typecheck`                       | Verificar ESLint y tipos estrictos                  |
| `pnpm test`                                          | Ejecutar Vitest, Testing Library y Supertest        |
| `pnpm build`                                         | Generar tipos, API y sitio, inspeccionar el paquete |
| `pnpm check`                                         | Formato, lint, tipos, pruebas y compilación         |
| `pnpm exec playwright install --only-shell chromium` | Preparar Chromium para pruebas                      |
| `pnpm test:e2e`                                      | Compilar, ejecutar Playwright y capturar vistas     |

Si Vite avisa que existe otra instancia, abrí el sitio que indica el aviso. Si necesitás reiniciar, usá Ctrl+C en la terminal de esa instancia. Si solo falta la API, ejecutá `pnpm dev:backend`. El archivo opcional `backend/.env` puede faltar en esta etapa.

## Para revisar

- [Diseño de datos de fase 2A](docs/database/00-overview.md) · [Auditoría de arquitectura y evidencia local](docs/testing/phase-2a-architecture-audit.md). La implementación física requiere autorización posterior.

- [Auditoría de fases 0 y 1 y correcciones](docs/testing/audit-0-1.md)

- [Instalación y recorridos locales](docs/development/setup.md) · [Entorno](docs/development/environment.md)
- [Informe de fases 0 y 1](docs/testing/phase-0-1-report.md) · [Estrategia de pruebas](docs/testing/testing-strategy.md)
- [Inventario visual](docs/development/figma-inventory.md) · [Progreso](docs/development/progress.md) · [Hoja de ruta](docs/development/roadmap.md)
- [Arquitectura](docs/architecture/overview.md) · [Decisiones](docs/architecture/decisions.md) · [Seguridad](docs/security/security-principles.md)

La copia de trabajo original vive en `references/figma-v02/`. No instales sus dependencias en este monorepo. Las evidencias generadas en `.evidence/` son locales y no se versionan.
