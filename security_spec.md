# Especificación de Seguridad — BrasaCRM

## 1. Invariantes de Datos (Master Gate & Zero-Trust)
1. Ningún usuario no autenticado o sin correo verificado (`email_verified == true`) puede leer o escribir en ninguna colección.
2. Todo documento en `/stands/{standId}` y sus subcolecciones (`/combos`, `/customers`, `/orders`, `/promotions`, `/inventory`) pertenece estrictamente a `standId == request.auth.uid`.
3. Toda subcolección verifica la existencia y propiedad del documento padre `/stands/{standId}` mediante `get()` (Master Gate).
4. Todos los campos `ownerId` y `createdAt` son inmutables tras la creación; `createdAt` y `updatedAt` deben coincidir estrictamente con `request.time`.
5. Los pedidos (`Order`) en estado terminal (`Entregado` o `Cancelado`) quedan bloqueados ante modificaciones posteriores.
6. Todas las cadenas de texto y listas (`items` máx. 10) tienen límites estrictos de tamaño y claves permitidas (`hasAll` + `hasOnly`).

## 2. "Dirty Dozen" Payloads (Pruebas Adversarias)
1. **Cross-tenant Stand Creation**: Intentar crear `/stands/otroUid` con `ownerId: "otroUid"` autenticado como `uidA` -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Combo**: Crear `/stands/uidA/combos/c1` con `ownerId: "uidB"` -> `PERMISSION_DENIED`.
3. **Ghost Shadow Field**: Crear un cliente con campo oculto `isVerifiedAdmin: true` -> `PERMISSION_DENIED` (bloqueado por `hasOnly`).
4. **Unverified Email Bypass**: Intentar crear un pedido cuando `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
5. **Path ID Poisoning**: Intentar leer/escribir `/stands/uidA/orders/id$$$invalido_1500chars...` -> `PERMISSION_DENIED` (`isValidId`).
6. **Client Timestamp Forgery**: Enviar `createdAt` distinto de `request.time` al registrar un pedido -> `PERMISSION_DENIED`.
7. **Immutable Field Mutation**: Intentar cambiar `ownerId` o `createdAt` en una actualización de `InventoryItem` -> `PERMISSION_DENIED`.
8. **Terminal Order Mutation**: Intentar modificar `totalAmount` o `status` de un pedido que ya está en `status == 'Entregado'` -> `PERMISSION_DENIED`.
9. **Unbounded Array Exhaustion**: Enviar `items` en un pedido con 25 elementos (> 10) -> `PERMISSION_DENIED`.
10. **Type Poisoning on Price**: Enviar `price: "gratis"` o `price: -50` en un `Combo` -> `PERMISSION_DENIED`.
11. **PII Cross-Tenant Read**: Intentar `get` o `list` en `/stands/uidB/customers` autenticado como `uidA` -> `PERMISSION_DENIED`.
12. **Orphan Subcollection Write**: Intentar escribir en `/stands/uidA/orders/o1` cuando `/stands/uidA` no existe -> `PERMISSION_DENIED`.
