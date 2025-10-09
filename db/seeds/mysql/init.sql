-- Initialize MySQL demo database

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert sample users
INSERT INTO users (name, email, phone) VALUES
    ('John Doe', 'john@example.com', '+1-555-0101'),
    ('Jane Smith', 'jane@example.com', '+1-555-0102'),
    ('Bob Johnson', 'bob@example.com', '+1-555-0103'),
    ('Alice Brown', 'alice@example.com', '+1-555-0104'),
    ('Charlie Wilson', 'charlie@example.com', '+1-555-0105');

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    product_name VARCHAR(255) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Insert sample orders
INSERT INTO orders (user_id, product_name, amount, status) VALUES
    (1, 'Laptop', 1299.99, 'completed'),
    (2, 'Mouse', 29.99, 'pending'),
    (3, 'Keyboard', 79.99, 'completed'),
    (1, 'Monitor', 299.99, 'shipped'),
    (4, 'Headphones', 199.99, 'completed');

-- Create indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
