# Auditoría de acredit.ar · Fases 0 y 1

**24 de diciembre de 2026 · Windows y Chromium · Aplicación local**

Se revisaron el [informe inicial](phase-0-1-report.md), el [inventario de V02](../development/figma-inventory.md), el código y las exigencias del pedido original. La entrega queda en fase 1 para revisión del propietario. No se configuraron servicios externos, persistencia, permisos reales, pagos, emisión ni cámara.

**Resultado local** · `pnpm check` finalizó con éxito. Pasaron 24 de 24 pruebas de Vitest y 48 de 48 de Playwright, incluidas 252 combinaciones de pantalla y ancho. La galería abrió y decodificó los 28 pares de capturas. Los registros se guardaron en `.evidence/verified-check.log` y `.evidence/complete-e2e.log`.

## Cumplimiento del pedido

| Apartado del pedido                                   | Qué se verificó                                                                                                                                                                        | Resultado y límite                                                                                                                             |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 16 · Inicialización                                   | Estado de Git, instrucciones, workspace, tres paquetes, alias, TypeScript estricto, ESLint, Prettier, Tailwind, Vite, Express, middleware, pruebas, ejemplos de entorno, comandos y CI | Verificación local. Los 43 archivos de la referencia coinciden con el registro de hashes previo. CI revisada por lectura, sin ejecución remota |
| 17 A y B · Sitio y acceso                             | Inicio, catálogo y filtros, detalle, ayuda, información, 404, acceso, alta, recuperación, nueva clave y verificaciones                                                                 | Formularios, navegación y validaciones locales. Sin cuentas reales                                                                             |
| 17 C y D · Compra y cuenta                            | Selección mixta, identidad de asistentes, vencimiento, métodos y resultados, entradas, órdenes, perfil y entrega                                                                       | La recarga descarta ediciones. Los enlaces de revisión cargan ejemplos ficticios. Los botones que implican envío o cobro siguen inactivos      |
| 17 E · Administración                                 | Navegación por perfil, métricas, inventario, listado, creación, nueve secciones del editor y consultas operativas                                                                      | La revisión señala errores sin publicar. Los listados se filtran por los eventos asignados                                                     |
| 17 F y G · Personal                                   | Evento, comprador, asistentes, resumen, confirmación, historial, conectividad y estados de escaneo manual                                                                              | Los estados ilustran el recorrido. Ningún código permite el ingreso                                                                            |
| 18 a 21 · Separación, pruebas, diseño y documentación | Fixtures centralizados, módulos diferidos, inspección del paquete, pruebas, comparación y guías                                                                                        | Evidencia local excluida de Git. El paquete público conserva un catálogo vacío y las áreas comerciales quedan inactivas                        |

## Hallazgos y correcciones

Los primeros seis casos de [regresión en navegador](../../tests/e2e/audit.spec.ts) fallaron antes de aplicar los cambios. Se agregaron además pruebas de cierre de sesión, alcance por rol y [validaciones de dominio local](../../frontend/tests/audit.test.ts). La prioridad refleja la consecuencia para el flujo de revisión.

| Prioridad | Problema observado                                                                                                                  | Cambio y comprobación                                                                                                                                                                                                       |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alta      | Compartir copiaba la consulta y el fragmento de la dirección abierta                                                                | El enlace se construye con origen y ruta pública. Se probó con ambos componentes presentes                                                                                                                                  |
| Alta      | Editar y volver desde el historial mostraba el pago con asistentes incompletos. Un enlace de revisión perdía la selección al editar | El carrito conserva la selección y la fecha límite. Se valida nuevamente al entrar en pago. Tras adelantar 61 segundos de una reserva de 15 minutos quedan 13 min 59 s                                                      |
| Alta      | Desmarcar la opción del comprador borraba al asistente anterior. Se permitía repetir el documento con la restricción activa         | Se restaura la información previa por unidad. Tipo, país y número normalizado identifican duplicados dentro de la selección. Se bloquearon documentos vacíos disfrazados de separadores y teléfonos sin suficientes dígitos |
| Alta      | Caja elegía la primera coincidencia y redondeaba fracciones de centavo. El editor convertía importes vacíos en precios válidos      | Selección explícita si hay varias coincidencias, validación decimal antes de operar en centavos enteros y nueva confirmación si cambia el importe. Se probaron precios vacíos, 0,001 y 21,25                                |
| Alta      | Se mezclaban organizaciones y funciones de personal en las muestras                                                                 | Registros filtrados por evento, listas separadas de cobro y acreditación, comprobación de la misma orden en dos perfiles. La interfaz no constituye una autorización de servidor                                            |
| Alta      | Se podía reducir o quitar una categoría con compromisos                                                                             | El editor compara contra las unidades comprometidas y deshabilita la eliminación. El selector respeta el saldo por categoría y el global. La muestra asigna los compromisos a General                                       |
| Media     | Cerrar sesión y volver podía exponer la vista anterior. Dos redirecciones competían al salir                                        | La limpieza de sesión y la navegación se agrupan. Tras volver a la portada, Atrás lleva al acceso                                                                                                                           |
| Media     | Las solicitudes previas de CORS quedaban fuera del límite. Un puerto ocupado podía producir un mensaje de arranque incorrecto       | OPTIONS y GET comparten el límite. Se probaron 120 solicitudes aceptadas y el rechazo 429 de la siguiente, con cabeceras y sin credenciales. El servidor compilado informa el conflicto y sale con código 1                 |
| Media     | Exposición automática de configuración del cliente y copia de recursos públicos sin una lista explícita                             | Se desactivó la exposición por prefijo, se valida la dirección de API sin imprimir el valor, se restringió el sistema de archivos y se auditan módulos y recursos del paquete                                               |
| Media     | Títulos duplicados en la vista previa, total duplicado, mensajes de campo y desplazamientos en móvil                                | Encabezado único, total único en selección, errores asociados al control, foco al navegar y ajuste de cabecera, rejillas y espaciado                                                                                        |

**Arranque y cierre local.** La falta del archivo opcional de backend ya no produce avisos duplicados. Si ya hay un servidor de desarrollo, la guía de inicio indica cómo reutilizarlo. Se conserva la protección de Vite contra instancias simultáneas. En Windows, al cerrar la vista previa temporal aparecía un mensaje de error de pnpm pese a que Playwright había terminado con éxito. Se cambió el proceso de esa vista previa a `node --run preview` y se comprobó su cierre.

Se conservó el caso obligatorio de dos Generales y una Preferencial. Tras eliminar explícitamente a Juan, Pedro mantiene General y María, Preferencial. Se verifican sus documentos, los identificadores y el total de ARS 98.000 a ARS 68.000.

## Seguridad comprobada

- `pnpm audit --json` informó 395 dependencias y cero vulnerabilidades conocidas. Se revisó el workspace de la aplicación. La exportación externa se mantuvo aislada.
- La API de salud respondió 200 con `no-store`. [Supertest](../../backend/tests/http.test.ts) comprueba la lista de orígenes, Helmet, identificador de solicitud, errores 400, 404, 413, 415, 429 y 500, y registros sin cuerpos, parámetros ni credenciales. El límite es por proceso.
- Una variable ficticia con prefijo público quedó fuera de la configuración resuelta del cliente y de los archivos compilados. Se verificó que Git ignore los entornos privados y la evidencia. Se preservó el archivo privado de raíz sin leer su contenido.
- El [control de compilación](../../scripts/verify-build.mjs) revisa nombres y contenido. Las rutas privadas no cargan sus módulos en la vista pública. La revisión de aislamiento toma como referencia las [variables de Vite](https://vite.dev/guide/env-and-mode) y sus [opciones del servidor](https://vite.dev/config/server-options).
- La ausencia de avisos de dependencias y el análisis del paquete tienen alcance limitado. La autorización, concurrencia de reservas, pagos e idempotencia necesitan pruebas cuando se habiliten esas funciones.

## Rendimiento

Se midió el mismo comando de compilación antes y después. La versión pública ya no monta el cliente de consultas para un catálogo vacío. En desarrollo se conserva TanStack Query. Se normaliza la búsqueda una vez por filtro y se evita validar campos ocultos sin necesidad.

| Recurso    | Bytes iniciales | Bytes finales | Gzip inicial | Gzip final |
| ---------- | --------------: | ------------: | -----------: | ---------: |
| JavaScript |          313198 |        279751 |        98505 |      88909 |
| CSS        |           35031 |         35897 |         7547 |       7731 |
| **Total**  |      **348229** |    **315648** |   **106052** |  **96640** |

Reducción de 9,36 % en bruto y 8,87 % con `gzipSync` de Node por archivo. El CSS creció 866 bytes con los ajustes de interfaz. La suma excluye HTML, favicon y fuentes. En la portada compilada a 390 y 1366 px, Resource Timing registró un JS, un CSS e Inter y Manrope locales de 48.368 y 24.532 bytes. No hubo recursos repetidos ni solicitudes externas en esas mediciones. Son medidas de tamaño y red local. No se evaluaron métricas de campo ni carga concurrente de compradores.

## Comparación visual

Se ejecutó la exportación Figma V02 desde una copia temporal independiente y se bloquearon las solicitudes externas del navegador. Se sirvieron las familias tipográficas locales. La galería en `.evidence/comparacion.html` reúne 14 pares por ancho, a 390 y 1366 px. Incluye la selección mixta y las once vistas prioritarias. En 13 vistas por ancho se midieron además los elementos del DOM, con coordenadas redondeadas a píxeles CSS.

| Elemento a 390 px                                | V02 | Antes | Después |
| ------------------------------------------------ | --: | ----: | ------: |
| Inicio de la primera tarjeta del catálogo, eje Y | 526 |   482 |     526 |
| Inicio del formulario de acceso, eje Y           | 229 |   260 |     229 |
| Título de pago, eje Y                            | 193 |   134 |     193 |
| Inicio de la entrada digital, eje Y              | 226 |   440 |     226 |
| Título del panel administrativo, eje Y           | 235 |   237 |     235 |

En las 26 mediciones del título principal coinciden posición, dimensiones, familia, tamaño, peso y color. En la portada y el catálogo también coinciden los rectángulos del buscador y la primera tarjeta. Se revisaron capturas, tipografía, distribución, navegación, iconos, controles y estados. La comparación se limita a la exportación disponible. No implica igualdad píxel a píxel.

**Diferencias conservadas.** El acceso es 120 px más corto al retirar controles de demostración. Registro incorpora un aviso. El pie tiene menos enlaces. La tarjeta digital indica la posición en la orden y reemplaza el QR por un icono sin validez. En asistentes hay borrado por unidad y en caja el formulario de búsqueda tiene su propio límite para evitar envíos accidentales. Cambian textos, métricas ilustrativas y alturas de algunos paneles. Se mantuvieron controles móviles y contraste legible. La revisión básica de [tamaño de objetivos](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) y [contraste](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) requiere complementarse con tecnología asistiva y dispositivos físicos.

## Reproducción y límites

1. Desde la raíz, con Node 26 y pnpm 12.23.0, ejecutá `pnpm install --frozen-lockfile`, `pnpm audit` y `pnpm check`. Este último comprueba formato, lint, tipos, 18 pruebas frontend, 6 de API y compilación.
2. Con Chromium instalado, ejecutá `pnpm test:e2e`. Son 20 pruebas de recorrido y regresión y 28 de diseño adaptable. Los anchos 320, 360, 390, 430, 768, 1024, 1366, 1440 y 1920 suman 252 combinaciones. Se comprueban desbordamientos, campos, título principal, consola y solicitudes duplicadas.
3. Consultá la [estrategia de pruebas](testing-strategy.md) para reproducir capturas. La carpeta local `.evidence` contiene los registros, la galería, los datos de red y las mediciones `figma-layout.json`, `before-layout.json` y `verified-layout.json`.

Quedan pendientes la aprobación de las diferencias visuales, la acreditación de derechos de las fotografías antes de publicar y la validación en otros motores, teléfonos físicos, lector de pantalla y CI Linux. No se realizó despliegue ni se inició la fase 2.
