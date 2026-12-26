# Decisiones de arquitectura

## Fase 2A

La administración central de JPCFIX, organizaciones contratantes, múltiples roles simultáneos y acceso estadístico de solo lectura por cuenta o enlace privado son requisitos confirmados. Se conservan el inventario unificado, la separación comprador y asistente, las dos comunicaciones y la prohibición de emitir con dinero sin verificar. El prototipo no define la autorización. SUPER_ADMIN, ADMIN y CUSTOMER tienen ámbito global. EVENT_VIEWER, REPRESENTATIVE y ACCREDITATION_STAFF requieren evento.

Se propone un esquema privado compartido con FK compuestas de ámbito, bloqueo por evento, unidades nominales, pagos reales separados de aplicación, dos tareas transaccionales, cierre de privilegios y migraciones revisadas. Ver [decisiones de base de datos](database-decisions.md), [contrato de transacción](transaction-strategy.md) y [plan 2B](../database/16-migration-plan.md). Estos diseños esperan aprobación y validación física. El alcance actual se detiene en 2A.

## Fases 0 y 1

## Compatibilidad y dependencias

Se revisaron las versiones estables y los requisitos de motor y pares del registro npm antes de instalar. La entrega se comprobó con Node 26.13.1 LTS y pnpm 12.23.0 disponible en el equipo. Se fijó TypeScript 6.0.3 por la restricción de pares de typescript-eslint 8.77.0, inferior a 6.1. Lucide 1.95.0 evita una excepción por antigüedad mínima de publicación. Los manifiestos fijan las versiones directas. El lockfile fija las transitivas.

- [Node](https://nodejs.org/en/about/previous-releases), [workspaces de pnpm](https://pnpm.io/workspaces) y [TypeScript](https://www.typescriptlang.org/download/) para paquetes aislados, tipos estrictos y ejecución local de TS borrable. El servidor compilado usa JavaScript ESM.
- [React](https://react.dev/versions) y React DOM 19, [Vite](https://vite.dev/guide/) 8 con su complemento de React, [Tailwind](https://tailwindcss.com/docs/installation/using-vite) 4 y su complemento para Vite. [React Router](https://reactrouter.com/start/declarative/installation) 8 para rutas limpias y [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/installation) 5 para la consulta del catálogo.
- [React Hook Form](https://react-hook-form.com/get-started) 7, resolvers y [Zod](https://zod.dev/) 4 para formularios y validación. [Lucide](https://lucide.dev/guide/packages/lucide-react) e [Inter y Manrope variables de Fontsource](https://fontsource.org/docs/getting-started/variable) para recursos locales y uso de fuentes latinas con licencias SIL OFL en frontend/public.
- [Express](https://expressjs.com/en/security/) 5, [Helmet](https://helmetjs.github.io/), [CORS](https://expressjs.com/en/resources/middleware/cors.html), [express-rate-limit](https://express-rate-limit.mintlify.app/quickstart/usage) y Zod. La limitación por IP usa una implementación mantenida. Registro estructurado mediante JSON de campos permitidos.
- [Vitest](https://vitest.dev/guide/), [Testing Library React y DOM](https://testing-library.com/docs/react-testing-library/intro/), jsdom, [Supertest](https://github.com/forwardemail/supertest) y [Playwright](https://playwright.dev/docs/intro). Tipos de Node, React, Express, CORS y Supertest. [ESLint](https://eslint.org/docs/latest/use/getting-started) con reglas JS, [TypeScript](https://typescript-eslint.io/getting-started/) y hooks de React. [Prettier](https://prettier.io/docs/install) para formato reproducible.
- [Drizzle y Supabase](https://orm.drizzle.team/docs/get-started/supabase-new), Auth y Storage se reservan para las fases que hagan uso de ellos. Se evitó instalar clientes sin uso, producir esquemas, iniciar conexiones o solicitar secretos.

## Referencia y revisión

La maqueta se leyó en su ruta original en plural. Su lockfile solo se utilizó en una copia temporal externa. La aplicación se escribió desde cero. La marca tipográfica y el SVG del proyecto preservan la identidad. Las fotos WebP aportadas no incluyen acreditación de licencia comercial y solo entran en desarrollo. Antes de publicar, confirmar derechos o sustituirlas por material autorizado.

Las importaciones de revisión se condicionan en su declaración según el comando de Vite. Ocultar solo las rutas dejaba archivos diferidos en dist. Un control del grafo del build y otro de contenido fallan si encuentran material excluido. Las pantallas privadas se integrarán a través de permisos reales antes de habilitarlas en builds. Las condiciones de compilación no sustituyen autorización.

## Rendimiento y enlaces

El catálogo de desarrollo no cambia durante la sesión, por eso se conserva en memoria y no se consulta por intervalo. Cuando haya API, usar la señal de cancelación de Query, caché pública breve por evento y revalidación transaccional del inventario. No cachear públicamente cuentas, compras ni códigos. Cargar operaciones y control bajo demanda. No se incluye ninguna biblioteca de cámara. Las imágenes tienen dimensiones y carga diferida salvo portadas prioritarias.

El HTML incluye título, descripción y Open Graph del sitio. En la fase de publicación hay que servir una respuesta HTML por slug desde Express o prerenderizarla al publicar, con título, descripción, URL canónica e imagen pública absoluta del evento. Escapar el contenido, excluir datos privados, invalidar caché al editar o retirar y verificar la respuesta sin JavaScript para WhatsApp y otras redes. Reservar el fallback de Vite para rutas de cliente. La generación por evento queda pendiente de eventos publicados.

## Revisión independiente de 2A

La [auditoría](../testing/phase-2a-architecture-audit.md) probó ambos borradores con PostgreSQL 17.12 descartable. El prototipo usa una sola actualización de inventario por hecho, comprobación de compra diferida y ajustes serializados por cobro. Se proponen cinco tablas comerciales pendientes de aprobación. Solo las cuatro entidades de identidad y organizaciones se consideran en el primer ensayo de 2B, aún sin autorizar. Los objetos de laboratorio no son migraciones.
