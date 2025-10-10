-- Initialize MySQL database for FORGE AI demo

-- Create demo database
CREATE DATABASE IF NOT EXISTS demo_db;
USE demo_db;

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert sample users
INSERT INTO users (username, email, full_name) VALUES 
    ('john_doe', 'john@example.com', 'John Doe'),
    ('jane_smith', 'jane@example.com', 'Jane Smith'),
    ('bob_johnson', 'bob@example.com', 'Bob Johnson'),
    ('alice_brown', 'alice@example.com', 'Alice Brown'),
    ('charlie_wilson', 'charlie@example.com', 'Charlie Wilson')
ON DUPLICATE KEY UPDATE username=username;

-- Create products table
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    category VARCHAR(100),
    stock_quantity INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert sample products
INSERT INTO products (name, description, price, category, stock_quantity) VALUES 
    ('MacBook Pro', 'High-performance laptop', 2499.99, 'Electronics', 10),
    ('iPhone 15', 'Latest smartphone', 999.99, 'Electronics', 25),
    ('AirPods Pro', 'Wireless earbuds', 249.99, 'Audio', 50),
    ('iPad Air', 'Tablet computer', 599.99, 'Electronics', 15),
    ('Apple Watch', 'Smartwatch', 399.99, 'Wearables', 30)
ON DUPLICATE KEY UPDATE name=name;

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    total_amount DECIMAL(10,2) NOT NULL,
    order_status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Insert sample orders
INSERT INTO orders (user_id, product_id, quantity, total_amount, order_status) VALUES 
    (1, 1, 1, 2499.99, 'delivered'),
    (2, 2, 1, 999.99, 'shipped'),
    (3, 3, 2, 499.98, 'processing'),
    (4, 4, 1, 599.99, 'pending'),
    (5, 5, 1, 399.99, 'delivered')
ON DUPLICATE KEY UPDATE quantity=quantity;

-- Create reviews table
CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_product_review (user_id, product_id)
);

-- Insert sample reviews
INSERT INTO reviews (user_id, product_id, rating, review_text) VALUES 
    (1, 1, 5, 'Excellent laptop, fast and reliable'),
    (2, 2, 4, 'Great phone, camera could be better'),
    (3, 3, 5, 'Perfect sound quality'),
    (4, 4, 4, 'Good tablet for work'),
    (5, 5, 5, 'Love the fitness tracking features')
ON DUPLICATE KEY UPDATE rating=rating;

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_price ON products(price);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_product_id ON orders(product_id);
CREATE INDEX idx_orders_status ON orders(order_status);
CREATE INDEX idx_orders_date ON orders(order_date);
CREATE INDEX idx_reviews_product_id ON reviews(product_id);
CREATE INDEX idx_reviews_rating ON reviews(rating);

-- Create views for analytics
CREATE OR REPLACE VIEW user_order_summary AS
SELECT 
    u.id,
    u.username,
    u.email,
    u.full_name,
    COUNT(o.id) as total_orders,
    COALESCE(SUM(o.total_amount), 0) as total_spent,
    AVG(o.total_amount) as avg_order_value,
    MAX(o.order_date) as last_order_date
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
GROUP BY u.id, u.username, u.email, u.full_name;

CREATE OR REPLACE VIEW product_review_summary AS
SELECT 
    p.id,
    p.name,
    p.price,
    p.category,
    COUNT(r.id) as review_count,
    AVG(r.rating) as avg_rating,
    MIN(r.rating) as min_rating,
    MAX(r.rating) as max_rating
FROM products p
LEFT JOIN reviews r ON p.id = r.product_id
GROUP BY p.id, p.name, p.price, p.category;

-- Grant permissions
GRANT ALL PRIVILEGES ON demo_db.* TO 'demo_user'@'%';
FLUSH PRIVILEGES;
