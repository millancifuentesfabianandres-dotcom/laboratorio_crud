CREATE DATABASE IF NOT EXISTS bike_store
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bike_store;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  price DECIMAL(12,2) NOT NULL,
  image_url TEXT,
  category_id INT NOT NULL,
  stock INT NOT NULL DEFAULT 10,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  address VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  total DECIMAL(12,2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Pendiente',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(150) NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

INSERT IGNORE INTO categories (id, name) VALUES
(1, 'Bicicletas'), (2, 'Componentes'), (3, 'Accesorios');

INSERT INTO products (name, description, price, image_url, category_id, stock)
SELECT * FROM (
  SELECT 'Bicicleta MTB Trail 29', 'Bicicleta de montaña, marco liviano y frenos de disco.', 1850000.00, 'https://images.unsplash.com/photo- bikes?auto=format&fit=crop&w=900&q=80', 1, 8
) AS tmp
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Bicicleta MTB Trail 29');

INSERT INTO products (name, description, price, image_url, category_id, stock)
SELECT 'Bicicleta Ruta Carbono', 'Diseñada para velocidad y recorridos largos.', 3250000.00, 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=900&q=80', 1, 5
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Bicicleta Ruta Carbono');

INSERT INTO products (name, description, price, image_url, category_id, stock)
SELECT 'Bicicleta Urbana', 'Cómoda y práctica para movilizarte por la ciudad.', 980000.00, 'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?auto=format&fit=crop&w=900&q=80', 1, 10
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Bicicleta Urbana');

INSERT INTO products (name, description, price, image_url, category_id, stock)
SELECT 'Casco Deportivo', 'Casco ventilado con ajuste posterior.', 145000.00, 'https://images.unsplash.com/photo- helmet?auto=format&fit=crop&w=900&q=80', 3, 20
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Casco Deportivo');

INSERT INTO products (name, description, price, image_url, category_id, stock)
SELECT 'Guantes de Ciclismo', 'Guantes cómodos con protección acolchada.', 65000.00, 'https://images.unsplash.com/photo- gloves?auto=format&fit=crop&w=900&q=80', 3, 25
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Guantes de Ciclismo');

INSERT INTO products (name, description, price, image_url, category_id, stock)
SELECT 'Gafas Deportivas', 'Protección para tus recorridos en bicicleta.', 89000.00, 'https://images.unsplash.com/photo- sunglasses?auto=format&fit=crop&w=900&q=80', 3, 15
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Gafas Deportivas');

INSERT INTO products (name, description, price, image_url, category_id, stock)
SELECT 'Luz LED Recargable', 'Luz delantera recargable por USB.', 52000.00, 'https://images.unsplash.com/photo- bike-light?auto=format&fit=crop&w=900&q=80', 3, 30
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Luz LED Recargable');

INSERT INTO products (name, description, price, image_url, category_id, stock)
SELECT 'Sillín Ergonómico', 'Sillín diseñado para mayor comodidad.', 110000.00, 'https://images.unsplash.com/photo- bike-seat?auto=format&fit=crop&w=900&q=80', 2, 12
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Sillín Ergonómico');

INSERT INTO products (name, description, price, image_url, category_id, stock)
SELECT 'Pedales MTB', 'Pedales resistentes para montaña.', 78000.00, 'https://images.unsplash.com/photo- bike-pedals?auto=format&fit=crop&w=900&q=80', 2, 18
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'Pedales MTB');