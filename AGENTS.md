# Memoria técnica de acredit.ar

Sitio de entradas y acreditación multievento. Textos de interfaz en español argentino con voseo. Documentación del proyecto en español. Usá inglés descriptivo para código, tipos, archivos y carpetas.

## Alcance y rutina

- Revisá `git status`, [progreso](docs/development/progress.md), [hoja de ruta](docs/development/roadmap.md) y [decisiones](docs/architecture/decisions.md). Preservá archivos y cambios preexistentes. Trabajá solo en fases autorizadas. La autorización vigente termina con la [auditoría de 2A en laboratorio](docs/testing/phase-2a-architecture-audit.md). La implementación física 2B requiere nueva autorización del propietario.
- Sin commits, push, despliegues, cambios de servicios remotos, migraciones, RLS, mensajes externos, usuarios reales ni operaciones de dinero sin autorización específica.
- Node 26 LTS y pnpm 12.23.0. Instalá desde la raíz con `pnpm install --frozen-lockfile`. Usá `pnpm dev`, `pnpm dev:frontend` o `pnpm dev:backend`. Mantené un solo lockfile del workspace.
- Verificá con `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` o el agregado `pnpm check`. Aplicá formato con `pnpm format`. Instalá Chromium y corré `pnpm test:e2e`. Corregí la causa de los fallos. No relajes expectativas, tipado ni seguridad para ocultarlos. Documentá lo comprobado y los límites.

## Límites de los módulos

- `frontend/src` usa React, Vite, TypeScript estricto, Tailwind, React Router, TanStack Query, React Hook Form, Zod y Lucide. Composición en app, navegación y sesión visual en layouts, funcionalidades en features, UI compartida en components y acceso a datos en services. Usá los tokens de styles. Preservá marca, foco, teclado, contraste, reducción de movimiento y diseño móvil.
- `backend/src` usa Express 5, Zod, Helmet, CORS restringido, limitación de solicitudes y logs por lista permitida. Separá transporte, validación y reglas de dominio. Incorporá controladores, servicios y repositorios por dominio solo cuando agreguen responsabilidad. PostgreSQL de Supabase, Drizzle, Auth y Storage pertenecen a etapas posteriores.
- `shared/src/contracts` comparte contratos de transporte, sin secretos ni dependencias de infraestructura. Evitá tipos espejo del ORM. Las decisiones y la estructura futura están en `docs/architecture`.
- La exportación está en `references/figma-v02` (plural). Tratá también `reference/` como material externo de solo lectura. No importes, modifiques, formatees ni ejecutes ahí instalaciones. Para auditar usá una copia temporal independiente. Reutilizá solo gráficos con autorización y licencia comprobadas. Fotos sin licencia acreditada solo para revisión local.
- Todos los datos ficticios viven en `frontend/src/development`. Solo se habilitan en el servidor de desarrollo. No agregues selectores de escenarios, códigos válidos, accesos automáticos ni credenciales al producto. Revisá las pruebas de exclusión de módulos y recursos al cambiar Vite.

## Fase 2A y decisiones confirmadas

- JPCFIX administra centralmente los eventos de organizaciones contratantes. La membresía nunca concede operación. Roles globales SUPER_ADMIN, ADMIN y CUSTOMER. Roles por evento EVENT_VIEWER, REPRESENTATIVE y ACCREDITATION_STAFF. Los clientes solo acceden a agregados concedidos, mediante cuenta o enlace privado revocable con verificación de destinatario para finanzas. La maqueta de organizador todavía muestra datos que deben retirarse al integrar.
- Separá comprador de asistentes sin cuenta. Conservá los cobros reales adicionales o tardíos para conciliación. No emitas por redirección ni por una mera captura. Correo y WhatsApp al comprador tienen entregas independientes.
- El [informe 2A](docs/database/00-overview.md) distingue mandatos de propuestas. SQL y DBML en docs/database son material de revisión. No los ejecutes como migraciones. El diseño completo tiene 32 tablas candidatas. Si se autoriza 2B, empezar solo con las cuatro del tramo A. Solo con autorización posterior, generá migraciones Drizzle Kit por dependencias, revisalas y ensayalas en entorno descartable con pruebas por rol, concurrencia y restauración. El aforo se controla en una transacción común a todos los canales. Evitá dobles conversiones e ingresos.

## Invariantes

- Nunca muestres valores privados, URLs de conexión, tokens, documentos, cuerpos HTTP o datos de pago en registros, errores, commits o documentación. No leas ni modifiques el contenido de `.env.local`. Solo nombres públicos explícitos con prefijo VITE_. Validá entradas y alcance por evento en el servidor. Consultá `docs/security`.
- La identidad estable de cada unidad es independiente del índice, la categoría y el comprador. Al eliminar pedí confirmación si tiene datos. Conservá el resto y probá el caso de dos Generales y una Preferencial.
- Inventario único en PostgreSQL para efectivo y venta digital. Transacciones cortas, cupo global y por categoría, sin doble descuento. No reducir capacidad por debajo del compromiso. Congelar precio, cargos, descuento, moneda, categoría, total y vencimiento al reservar. Importes enteros en unidades menores, instantes UTC y zona del evento.
- Idempotencia de reservas, pagos, emisión, notificaciones e ingreso. No confiar en el navegador para estados, importes, roles ni disponibilidad. Verificar proveedor y notificación antes de emitir. Sin transacciones abiertas durante I/O externo.
- Carga diferida por área, imágenes dimensionadas, consultas paginadas y específicas, sin N+1, solicitudes duplicadas, polling ni temporizadores globales. Evitá almacenar datos privados en cachés públicas. Medí antes de optimizar.
- Cubrí cambios con Vitest, RTL, Supertest y Playwright según corresponda. Revisá anchos 320, 360, 390, 430, 768, 1024, 1366, 1440 y 1920. La guía de evidencias está en `docs/testing`. Actualizá progreso y riesgos al cerrar cada fase.
