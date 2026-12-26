# Estrategia de pruebas

Usá `pnpm check` para validación estática, pruebas y compilación. Para navegador, instalá Chromium con `pnpm exec playwright install --only-shell chromium` y ejecutá `pnpm test:e2e`. Playwright arranca o reutiliza Vite local en 5173 y abre el paquete recién compilado en 4174. En CI se inicia un servidor nuevo. No se requieren API remota ni secretos.

- Vitest y Testing Library ejercitan cantidades, precio, límites, ID por unidad, conservación de datos, esquemas, borradores, contador, errores, carga, reintento, controles, diálogo y navegación. jsdom necesita una implementación mínima de apertura de diálogo y scroll para estas pruebas. Chromium verifica el comportamiento nativo de teclado y foco.
- Supertest monta la aplicación sin base de datos. Verifica salud, orígenes, cabeceras, identificador, límites de cuerpo, errores de parseo, errores internos, ausencia de datos confidenciales y entorno. Las 120 solicitudes permitidas incluyen OPTIONS y se verifica el rechazo de la siguiente con 429.
- Playwright cubre búsqueda, selección mixta, acceso, eliminación explícita y edición posterior, totales, expiración con reloj controlado, métodos de pago, resultados, cuenta, modal y recarga. Recorre administración y editor, caja, escáner, conexión, menús y producción. Las trazas de fallos quedan en test-results. Las pruebas comprueban errores de página y consola, peticiones repetidas de datos y recursos, y ausencia de módulos privados en la ruta pública.
- La matriz responsive prueba 28 vistas en nueve anchos. Comprueba un título principal por vista, anchura real del documento, controles fuera de pantalla, tamaño móvil de entradas y peso tipográfico. Captura a 390 y 1366 px. El viewport bajo aproxima espacio reducido del teclado. No reemplaza dispositivos físicos.

## Evidencia local

Abrí `.evidence/comparacion.html` desde la raíz en este equipo. Las imágenes de referencia se obtuvieron instalando el lockfile original en una copia temporal exterior, iniciando Vite en loopback y capturando con Chromium. Se bloquearon solicitudes externas del navegador y se sirvieron localmente las mismas familias tipográficas. Para el editor se ingresó también desde una página nueva. No instales la maqueta en el workspace. Las capturas V02 permanecen en `.evidence/v02`. La [auditoría de fases 0 y 1](audit-0-1.md) documenta los hallazgos y las medidas. La matriz regenera las vistas principales en `.evidence/current`. La captura adicional mixta requiere sumar dos Generales y una Preferencial en la ficha, en ambos sitios. La galería, las capturas y los registros no se versionan.

## Pruebas futuras

Con PostgreSQL aislado, lanzar 500 compradores sobre una sola unidad. Exigir una sola reserva válida, cero sobreventa, cero inventario negativo, sin efectos monetarios repetidos y respuestas coherentes para los demás. Repetir con efectivo simultáneo, cambios de capacidad y expiración. Probar permisos cruzados, reintentos, webhooks duplicados, tardíos y desordenados, reintegros y dos acreditadores sobre una misma entrada. Estas pruebas pertenecen a las fases con persistencia e integraciones.
