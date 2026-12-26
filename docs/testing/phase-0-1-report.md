# acredit.ar · Informe de fases 0 y 1

> Informe de la entrega inicial. Para conocer las correcciones, las mediciones y los resultados vigentes, consultá la [auditoría posterior](audit-0-1.md).

## 1. Resumen ejecutivo

Entrega local para revisión del propietario. Se implementaron la base técnica, una API de salud y las pantallas interactivas. Se verificaron 50 pruebas automatizadas sin fallos en la ejecución final. La instancia de desarrollo sirve los recorridos de revisión. El build público deja inactivas las operaciones comerciales hasta que existan integraciones reales.

## 2. Arquitectura implementada

Monorepo de pnpm con frontend React, servidor Express y contratos TypeScript compartidos. Interfaz por funcionalidad y API separada del proceso de escucha. Navegación limpia con React Router, estado efímero de selección y datos ficticios separados. Ver [arquitectura y límites](../architecture/overview.md).

## 3. Estructura final

```text
acredit-ar/
├── .github/workflows/check.yml
├── backend/
│   ├── src/{config,middlewares,app.ts,server.ts}
│   └── tests/
├── frontend/
│   ├── public/
│   ├── src/{app,components,development,features,layouts,services,styles}
│   └── tests/
├── shared/src/contracts/
├── docs/{architecture,development,security,testing}
├── references/figma-v02/
├── scripts/verify-build.mjs
├── tests/e2e/
├── AGENTS.md
├── README.md
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── playwright.config.ts
├── eslint.config.js
└── tsconfig.base.json
```

Cada aplicación define su entorno de ejemplo y compilación. La raíz contiene también las reglas de editor, Git y Prettier. La referencia conserva su propio lockfile externo al workspace.

## 4. Dependencias y versiones

Node 26.13.1 LTS, pnpm 12.23.0, TypeScript 6.0.3, React y React DOM 19.3.1, Vite 8.4.5, Tailwind 4.3.5, React Router 8.5.5, TanStack Query 5.108.9, React Hook Form 7.94.0 con resolvers, Zod 4.6.7, Lucide React 1.95.0 y Fontsource. Express 5.3.0, Helmet 9.0.0, cors 2.8.6 y express-rate-limit 8.7.6. Vitest 5.1.2, Testing Library, jsdom, Supertest, Playwright 1.66.1, ESLint 10 y Prettier 3. La [justificación y documentación oficial](../architecture/decisions.md) explican la selección y los complementos. Drizzle y los clientes Supabase quedan para el trabajo con persistencia autorizado posteriormente.

## 5. Pantallas reconstruidas

| Área                          | Implementación de fase 1                                                                                                                                                                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Pública                       | Marca, encabezado y menú, portada, buscador, filtros locales, chips, catálogo, tarjetas, detalle, compartir enlace, información, FAQ, ayuda, términos, privacidad, pie y 404                                                                                                                     |
| Acceso                        | Inicio de sesión, registro, recuperación, cambio de clave, correo, WhatsApp y verificación visual de personal                                                                                                                                                                                    |
| Compra                        | Selector, importes, progreso, acordeones por asistente, edición y eliminación confirmada, resumen, reserva temporal, tres medios de pago y estados de confirmación, demora, revisión, rechazo, cancelación, reintegro, vencimiento, precio y disponibilidad                                      |
| Cuenta                        | Resumen, perfil, seguridad, entradas por estado, detalle digital, compras, orden, reservas, ayuda y reenvío por canal                                                                                                                                                                            |
| Administración y organización | Barra lateral, resumen operativo y estadísticas, eventos, alta, edición, nueve secciones de configuración y vista previa. Inventario, órdenes, asistentes, pagos, cobros, organizaciones, usuarios, representantes, acreditadores, acreditaciones, notificaciones, reportes, auditoría y ajustes |
| Representación                | Selección del evento, comprador, categorías, asistentes, validación de importe, resumen, diálogo de confirmación e historial                                                                                                                                                                     |
| Acreditación                  | Evento, superficie de escáner, ingreso manual, resultados válido, inválido, usado, anulado y de otro evento, conectividad, resumen y recientes                                                                                                                                                   |
| Transversales                 | Carga, vacío, error, sesión vencida, acceso denegado, mantenimiento, enlace vencido y guía interna de estilos                                                                                                                                                                                    |

El [inventario previo](../development/figma-inventory.md) y la [guía de recorridos](../development/setup.md) detallan la cobertura. Las pruebas y rutas privadas de desarrollo reemplazan el menú de demostración.

## 6. Componentes reutilizables

Brand, Heading, Badge, Field, Input, Notice, Dialog, Message, tarjetas de evento, FAQ, Cover, Information, Selection, Totals, RemoveDialog, PersonFields, Attendees, Countdown, EventPicker, History y Occupancy. Botones y campos comparten tokens sin encapsular controles nativos que no necesitan lógica adicional.

## 7. Diferencias respecto de Figma

Se compararon capturas en 390 y 1366 px. En inicio y detalle se preservaron composición, paleta, imágenes de revisión, posición del buscador, tipografía, tarjetas y columnas. Se corrigió el peso de encabezados en una segunda pasada. Iconos Lucide, algunos saltos de línea, menús, textos y alturas de paneles difieren. Las vistas de personal muestran métricas ilustrativas y una navegación ajustada. Se agregaron acciones por asistente y estados de indisponibilidad. Se retiraron accesos de prueba, selectores de escenarios y simulaciones de cobro o escaneo. La entrada usa un icono, sin datos QR. Se quitó la simulación de Google. El formulario de acceso es más corto y no incluye un correo precargado. La publicación de eventos y el envío permanecen inactivos. La comparación es visual, sin certificación de igualdad píxel a píxel.

## 8. Defectos de V02 y correcciones

- UUID por unidad, datos asociados a la unidad y confirmación de borrado con nombre y categoría. El test elimina a Juan y conserva a Pedro General y María Preferencial con sus documentos. Los totales cambian de ARS 98.000 a ARS 68.000.
- El precio visual se copia en centavos al agregar la unidad. La garantía de congelación en el servidor corresponde a reservas reales en fase 5.
- La barra fija móvil depende de la visibilidad de la acción principal. El contador aislado se basa en una fecha absoluta y recupera el tiempo tras suspensiones sin solicitudes periódicas.
- Sin contactos reales ni tipos de cambio fijos. Los representantes se muestran desde datos por evento. Las rutas no usan hash. Se quitaron metadatos de la exportación y se documentó la futura generación de Open Graph por slug.
- El editor tiene ruta propia y abre directamente el formulario. Se restituye el foco tras cerrar diálogos. La exclusión de fixtures se controla en compilación y en el navegador.

## 9. Entorno

El arranque local usa valores predeterminados. NODE_ENV selecciona el entorno, PORT el puerto, FRONTEND_URL los orígenes y VITE_API_URL la base pública. Quedan reservadas VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY para datos públicos, SUPABASE_URL y SUPABASE_SECRET_KEY para el servidor, DATABASE_URL para la aplicación y DIRECT_URL para futuras tareas administrativas. Ver [equivalencias y límites](../development/environment.md).

## 10. Seguridad

Helmet, orígenes exactos, solicitudes acotadas por IP, tamaño y tiempo, errores uniformes, identificadores generados, logs por lista permitida, validación Zod, cierre por señales y exclusión de archivos privados. Se verificó con Git la exclusión de entornos y con el build la ausencia de marcadores sensibles y recursos de revisión. Se cotejaron los 43 archivos de la referencia por SHA-256 sin diferencias. No se abrieron credenciales ni se modificaron servicios remotos. Ver [principios y trabajo pendiente](../security/security-principles.md).

## 11. Rendimiento

Consulta única del catálogo estático, filtros locales bajo envío, carga diferida por área, tipografías latinas WOFF2 locales, imágenes dimensionadas, contador aislado y API de salud sin base de datos. La ruta pública no solicitó módulos de operaciones ni datos de cuenta durante la prueba. El resultado no equivale a una prueba de carga.

## 12. Tamaños del build público

Medición de los archivos finales en bytes. Gzip de Node mediante gzipSync por archivo. Vite puede informar otra estimación debido al compresor o nivel.

| Recurso        | Original |          Gzip |
| -------------- | -------: | ------------: |
| JavaScript     |   313198 |         98505 |
| CSS            |    35031 |          7547 |
| Total JS y CSS |   348229 |        106052 |
| Inter WOFF2    |    48368 | Ya comprimida |
| Manrope WOFF2  |    24532 | Ya comprimida |

El total JS y CSS excluye HTML, favicon y fuentes. No se emitieron archivos administrativos ni fotografías de fixtures.

## 13. Pruebas ejecutadas

| Grupo                              | Aprobadas | Fallidas |
| ---------------------------------- | --------: | -------: |
| Backend Vitest y Supertest         |         5 |        0 |
| Frontend Vitest y Testing Library  |        12 |        0 |
| Playwright de flujos y aislamiento |        12 |        0 |
| Playwright responsive              |        21 |        0 |
| Total                              |        50 |        0 |

Se ejecutaron instalación congelada, arranque conjunto e individual, salud HTTP 200, formato, ESLint sin advertencias, tipos, build y pruebas. Las corridas intermedias detectaron defectos de tipografía, foco y empaquetado, limitaciones de jsdom y selectores ambiguos en pruebas. Se corrigieron y se repitieron los recorridos. Registros locales en `.evidence/install.log`, `.evidence/check.log` y `.evidence/e2e.log`.

## 14. Verificación responsive

Chromium en Windows. Las 21 vistas recorrieron 320, 360, 390, 430, 768, 1024, 1366, 1440 y 1920 px. En 189 combinaciones no se detectó desbordamiento horizontal del documento ni controles fuera del borde derecho. También se verificaron menús, filtros, tablas adaptadas a filas, barra móvil, navegación directa, recarga, formulario, modal, Escape y viewport de altura reducida. No se ensayaron teclados físicos de teléfonos, lectores de pantalla ni otros motores. La revisión no certifica WCAG 2.2 AA.

## 15. Capturas

Abrí [la galería local](../../.evidence/comparacion.html) en esta copia de trabajo. Contiene 28 pares de capturas, 14 vistas a dos anchos. Hay 28 PNG de referencia y 44 actuales, con vistas adicionales de la matriz. Se verificó la decodificación de los 28 pares con Playwright. La evidencia se excluye de Git. Ver [metodología](testing-strategy.md).

## 16. Ejecución

```sh
pnpm install --frozen-lockfile
pnpm dev
```

En otra terminal, `pnpm check`, `pnpm exec playwright install --only-shell chromium` y `pnpm test:e2e`. El [README](../../README.md) incluye los scripts individuales.

## 17. Pendientes

Revisión del propietario, validación en teléfonos físicos, otros motores y tecnología asistiva, comprobación de derechos de publicación de fotos, textos legales definitivos y ejecución futura del workflow en Linux. La portada del build seguro usa el fondo de marca sin las fotos de revisión. El editor mantiene cambios solo en su sesión visual y previsualiza únicamente la portada entre los archivos seleccionados.

## 18. Riesgos técnicos

El navegador no es autoridad para dinero, permisos ni cupos. Las vistas de personal no prueban RBAC. El limitador en memoria sirve para un proceso. No se ejercitaron concurrencia de compradores, verificación de pagos, persistencia, enlaces sociales por evento ni emisión. No publicar el servidor de desarrollo.

## 19. Estado de fase 0

Implementada y verificada localmente. El workflow de GitHub Actions quedó preparado sin despliegue. No se ejecutó en GitHub ni se hizo commit o push.

## 20. Estado de fase 1

Implementada y probada como interfaz de revisión local. Se completaron los recorridos de las siete áreas y la comparación visual prioritaria. La aprobación de diseño queda en manos del propietario. No hay transacciones ni accesos productivos.

## 21. Recomendación para fase 2

Tras la auditoría y una autorización nueva, acordar modelo comprador–asistente, matriz de permisos por evento, identidad Supabase, esquema Drizzle, migraciones reversibles y pruebas de aislamiento entre cuentas. Trabajar primero con una base aislada. No se inició esta fase.
