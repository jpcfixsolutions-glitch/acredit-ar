# Organizaciones y propiedad

JPCFIX administra el sistema completo en una sola base. Una organización representa al contratante, incluso si es una persona. Nombre comercial, razón social e identificación fiscal opcionales, país y contacto cifrado (correo y teléfono separados dentro del sobre), notas administrativas restringidas, estado y marcas de tiempo pertenecen a organizations. El nombre no es una clave. El alta no abre un espacio de autoservicio.

Cada evento tiene un contratante. memberships vincula perfiles y organizaciones N a N para contacto y contexto. Una misma persona puede administrar internamente por ADMIN y ser compradora en otra ocasión. No se infieren permisos de un dominio de correo, una coincidencia de nombre ni una membresía. El observador se asigna directamente al evento. Si se exige pertenencia para un contrato, validar la pareja al conceder y al leer, y revocar al desvincular. Un externo puede recibir acceso expreso sin ser miembro.

## Aislamiento verificable

- El servidor busca siempre por el alcance autorizado antes de devolver el recurso. Para un evento requerido dentro de un cliente exige ambas claves. No se cambia el contratante de un evento con operaciones. Una corrección previa a publicación requiere aprobación, nueva evaluación de accesos, revocación de enlaces y auditoría.
- La propiedad se deriva de events en tipos, órdenes e informes. El identificador de organización se conserva además en auditoría para acciones sin evento y filtrado por cliente. Una FK compuesta comprueba la pareja cuando hay evento. Las órdenes no almacenan una segunda propiedad.
- event_id se repite selectivamente para probar que coinciden formulario, categoría, etapa, bloqueo, unidad, entrada, ingreso y enlace. Una FK compuesta opcional usa MATCH SIMPLE. Las FK obligatorias más cortas y los CHECK cubren combinaciones parciales. Un intento de otro evento registra el evento de operación, sin vincular una entrada ajena.
- Suspender el cliente impide nuevas ofertas, asignaciones y estadísticas compartidas. Conservar conciliación y atención de compromisos existentes. No encadenar eliminaciones físicas. Cambios de titularidad y suspensión son operaciones internas con motivos auditados.

```mermaid
erDiagram
  organizations ||--o{ memberships : vincula
  profiles ||--o{ memberships : pertenece
  organizations ||--o{ events : contrata
  profiles ||--o{ global_roles : recibe
  profiles ||--o{ event_access : obtiene
  events ||--o{ event_access : delimita
  events ||--o{ report_share_links : restringe
```
