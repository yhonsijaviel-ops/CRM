# BrasaCRM — CRM de Ventas para Puestos de Comida Rápida

Transforma el ritmo de tu puesto de comida rápida con un CRM diseñado para convertir cada pedido en crecimiento. Centraliza en un solo lugar el seguimiento diario de tus ventas, identifica tus combos más rentables y conoce las preferencias de tus clientes frecuentes para fidelizarlos con promociones irresistibles. Olvídate de las cuentas manuales al cierre de la jornada: toma decisiones ágiles basadas en datos reales, optimiza tu inventario según las horas pico y haz que cada venta cuente para llevar tu negocio al siguiente nivel.

---

## Funcionalidades principales

- **Seguimiento diario y cierre automático**: Control de ventas en **Pesos Dominicanos (`DOP` / `RD$`)**, meta diaria, ticket promedio y exportación de cierre en CSV o respaldo completo en JSON.
- **Múltiples métodos de pago**: Cobros con un solo método o **pagos divididos** entre `Efectivo`, `Tarjeta`, `Transferencia` y `Pago Móvil`, reflejados con exactitud en el cierre de caja.
- **Combos y productos rentables**: Catálogo con fotografías para hamburguesas, hot dogs, pollo crujiente, papas/aros y bebidas, calculando costo de insumos, margen (%) y utilidad neta por producto.
- **Clientes frecuentes y promociones**: Directorio de clientes con combo favorito, preferencias de preparación, niveles (`Nuevo`, `Frecuente`, `VIP`) y códigos promocionales con seguimiento de canjes.
- **Inventario para horas pico**: Cálculo automático de cuántas horas de demanda alta cubre tu stock actual (`stock / consumo por hora pico`) con alertas de reabastecimiento.

---

## Estructura del proyecto

```text
├── data/
│   └── catalogo-base.json       # Catálogo base en DOP (menú, cliente, promo e insumos de ejemplo)
├── public/                      # Recursos públicos estáticos
├── src/
│   ├── assets/images/           # Fotografías del puesto y platillos
│   ├── components/
│   │   ├── views/               # Vistas principales (Resumen, Pedidos, Combos, Clientes, Inventario)
│   │   ├── ErrorBoundary.tsx
│   │   ├── FoodImage.tsx
│   │   ├── LoginScreen.tsx
│   │   ├── NewOrderModal.tsx    # Caja rápida con soporte para pago dividido
│   │   ├── Sidebar.tsx
│   │   ├── StandSettingsModal.tsx
│   │   └── TopBar.tsx
│   ├── lib/
│   │   ├── firebase.ts          # Inicialización de Firebase Auth y Firestore
│   │   └── seedData.ts          # Inicialización del puesto y catálogo base
│   ├── types/
│   │   └── crm.ts               # Modelos TypeScript, formatos RD$ y plantillas
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── firebase.json                # Configuración de Firebase CLI y Hosting/Firestore
├── firestore.rules              # Reglas de seguridad de Firestore
├── firestore.indexes.json       # Índices de Firestore
├── firebase-blueprint.json      # Esquema de entidades y colecciones
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Cómo ejecutarlo localmente

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno y Firebase

1. Copia `.env.example` a `.env` si usas variables locales:
   ```bash
   cp .env.example .env
   ```
2. Asegúrate de tener configurado `firebase-applet-config.json` con las credenciales web de tu proyecto Firebase (Auth con Google y Firestore habilitados).
3. Despliega las reglas de seguridad de Firestore:
   ```bash
   npx firebase-tools deploy --only firestore:rules
   ```

### 3. Iniciar en modo desarrollo

```bash
npm run dev
```

### 4. Compilar para producción

```bash
npm run build
```

---

## Cómo publicar este proyecto en GitHub

1. Inicializa Git en la carpeta raíz del proyecto:
   ```bash
   git init
   git add .
   git commit -m "Inicialización de BrasaCRM para puesto de comida rápida"
   ```
2. Crea un repositorio nuevo en GitHub y enlázalo:
   ```bash
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/brasacrm.git
   git push -u origin main
   ```

> **Nota de seguridad**: Nunca subas archivos `.env` con claves privadas a GitHub. El archivo `.gitignore` ya excluye `.env*`, `node_modules/` y `dist/`. Revisa también `firestore.rules` antes de compartir la aplicación públicamente.
