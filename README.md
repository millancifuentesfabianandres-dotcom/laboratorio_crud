# BIKE STORE — Proyecto Full Stack

Tienda web de bicicletas y accesorios construida con HTML, CSS, JavaScript, Node.js, Express y MySQL.

## Requisitos
- Node.js instalado.
- MySQL Server instalado y funcionando.
- Un editor como Visual Studio Code.

## 1. Crear la base de datos
1. Abre MySQL Workbench o phpMyAdmin.
2. Abre el archivo `database/schema.sql`.
3. Ejecuta todo el contenido. Se creará `bike_store` con categorías, productos, usuarios y pedidos de ejemplo.

## 2. Configurar el backend
1. Abre esta carpeta en Visual Studio Code.
2. Abre una terminal en la carpeta principal `BIKE_STORE`.
3. Ejecuta `npm install`.
4. Copia `.env.example` y crea un archivo llamado `.env` en la raíz.
5. En `.env`, escribe tu usuario y contraseña reales de MySQL. Ejemplo:
   - `DB_USER=root`
   - `DB_PASSWORD=tu contraseña de MySQL`
6. Cambia `JWT_SECRET` por una clave larga.

## 3. Ejecutar el proyecto
En la terminal ejecuta:
```bash
npm run dev
```
Abre en el navegador:
`http://localhost:3000`

No abras `index.html` directamente con doble clic. La página debe abrirse desde el servidor para que pueda comunicarse con el backend.

## Funciones incluidas
- Catálogo de bicicletas, componentes y accesorios.
- Filtro por categoría y buscador.
- Carrito con cantidades, eliminación y subtotal.
- Registro e inicio de sesión con contraseña cifrada.
- Registro de pedidos en MySQL.
- Consulta de pedidos del usuario.
- Validación de stock al confirmar la compra.

## Rutas principales de la API
- `GET /api/health`
- `GET /api/categories`
- `GET /api/products`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/orders/mine` (requiere token)
- `POST /api/orders` (requiere token)

## Importante
El método de pago es una selección informativa para registrar el pedido. Esta versión no cobra dinero ni se conecta a Nequi, Daviplata o bancos. Para recibir pagos reales se debe integrar una pasarela autorizada.
