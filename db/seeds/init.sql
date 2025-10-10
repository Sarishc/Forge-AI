-- Initialize PostgreSQL database for FORGE AI

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Create additional databases for services
CREATE DATABASE temporal;
CREATE DATABASE marquez;
CREATE DATABASE airflow;

-- Create demo schemas and tables
CREATE SCHEMA IF NOT EXISTS demo;

-- Create users table for demo
CREATE TABLE IF NOT EXISTS demo.users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample data
INSERT INTO demo.users (name, email) VALUES 
    ('John Doe', 'john@example.com'),
    ('Jane Smith', 'jane@example.com'),
    ('Bob Johnson', 'bob@example.com'),
    ('Alice Brown', 'alice@example.com'),
    ('Charlie Wilson', 'charlie@example.com')
ON CONFLICT (email) DO NOTHING;

-- Create orders table for demo
CREATE TABLE IF NOT EXISTS demo.orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES demo.users(id),
    product_name VARCHAR(255) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample orders
INSERT INTO demo.orders (user_id, product_name, amount) VALUES 
    (1, 'Laptop', 999.99),
    (2, 'Mouse', 29.99),
    (3, 'Keyboard', 79.99),
    (4, 'Monitor', 299.99),
    (5, 'Headphones', 149.99)
ON CONFLICT DO NOTHING;

-- Create products table for demo
CREATE TABLE IF NOT EXISTS demo.products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    category VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample products
INSERT INTO demo.products (name, description, price, category) VALUES 
    ('MacBook Pro', 'High-performance laptop', 2499.99, 'Electronics'),
    ('iPhone 15', 'Latest smartphone', 999.99, 'Electronics'),
    ('AirPods Pro', 'Wireless earbuds', 249.99, 'Audio'),
    ('iPad Air', 'Tablet computer', 599.99, 'Electronics'),
    ('Apple Watch', 'Smartwatch', 399.99, 'Wearables')
ON CONFLICT DO NOTHING;

-- Create audit log table
CREATE TABLE IF NOT EXISTS demo.audit_log (
    id SERIAL PRIMARY KEY,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(100) NOT NULL,
    record_id INTEGER,
    old_values JSONB,
    new_values JSONB,
    changed_by VARCHAR(255),
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_email ON demo.users(email);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON demo.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_date ON demo.orders(order_date);
CREATE INDEX IF NOT EXISTS idx_products_category ON demo.products(category);
CREATE INDEX IF NOT EXISTS idx_audit_log_table_record ON demo.audit_log(table_name, record_id);

-- Create views for analytics
CREATE OR REPLACE VIEW demo.user_order_summary AS
SELECT 
    u.id,
    u.name,
    u.email,
    COUNT(o.id) as order_count,
    COALESCE(SUM(o.amount), 0) as total_spent,
    MAX(o.order_date) as last_order_date
FROM demo.users u
LEFT JOIN demo.orders o ON u.id = o.user_id
GROUP BY u.id, u.name, u.email;

-- Create function for updating timestamps
CREATE OR REPLACE FUNCTION demo.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON demo.users
    FOR EACH ROW EXECUTE FUNCTION demo.update_updated_at_column();

-- Grant permissions
GRANT USAGE ON SCHEMA demo TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA demo TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA demo TO postgres;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA demo TO postgres;

-- Create RLS policies (Row Level Security)
ALTER TABLE demo.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE demo.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE demo.products ENABLE ROW LEVEL SECURITY;

-- Create policies for demo (allow all for now)
CREATE POLICY demo_users_policy ON demo.users FOR ALL TO postgres USING (true);
CREATE POLICY demo_orders_policy ON demo.orders FOR ALL TO postgres USING (true);
CREATE POLICY demo_products_policy ON demo.products FOR ALL TO postgres USING (true);

COMMENT ON SCHEMA demo IS 'Demo schema for FORGE AI platform with sample data';
