-- Initialize demo database with sample data

-- Create users table with sample data
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Insert sample users
INSERT INTO users (name, email, phone) VALUES
    ('John Doe', 'john@example.com', '+1-555-0101'),
    ('Jane Smith', 'jane@example.com', '+1-555-0102'),
    ('Bob Johnson', 'bob@example.com', '+1-555-0103'),
    ('Alice Brown', 'alice@example.com', '+1-555-0104'),
    ('Charlie Wilson', 'charlie@example.com', '+1-555-0105')
ON CONFLICT DO NOTHING;

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    product_name VARCHAR(255) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Insert sample orders
INSERT INTO orders (user_id, product_name, amount, status) VALUES
    (1, 'Laptop', 1299.99, 'completed'),
    (2, 'Mouse', 29.99, 'pending'),
    (3, 'Keyboard', 79.99, 'completed'),
    (1, 'Monitor', 299.99, 'shipped'),
    (4, 'Headphones', 199.99, 'completed')
ON CONFLICT DO NOTHING;

-- Create events table for analytics
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    event_type VARCHAR(100) NOT NULL,
    event_data JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Insert sample events
INSERT INTO events (user_id, event_type, event_data) VALUES
    (1, 'page_view', '{"page": "/products", "duration": 30}'),
    (2, 'click', '{"element": "add_to_cart", "product_id": 123}'),
    (3, 'purchase', '{"amount": 79.99, "product": "keyboard"}'),
    (4, 'signup', '{"source": "google", "campaign": "summer2024"}'),
    (5, 'login', '{"method": "oauth", "provider": "github"}')
ON CONFLICT DO NOTHING;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_events_user_id ON events(user_id);
CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_created_at ON events(created_at);

-- Grant permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO forge;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO forge;
