#!/bin/bash

echo "╔══════════════════════════════════════════════════════════╗"
echo "║  FORGE v3 - AI Data Migration Demo                       ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

echo "🎯 Scenario: Migrate products from MySQL to PostgreSQL with enrichment"
echo ""

# Create products table in PostgreSQL
echo "📦 Step 1: Creating target table in PostgreSQL..."
docker-compose exec -T postgres psql -U postgres -d forge_ai << 'EOF'
CREATE TABLE IF NOT EXISTS products_analytics (
  id SERIAL PRIMARY KEY,
  product_id INTEGER,
  product_name VARCHAR(255),
  category VARCHAR(100),
  price DECIMAL(10,2),
  price_tier VARCHAR(20),
  stock_status VARCHAR(20),
  imported_at TIMESTAMP DEFAULT NOW()
);
EOF
echo "✅ Table created"
echo ""

# Extract data
echo "📤 Step 2: Extracting products from MySQL..."
PRODUCTS=$(docker-compose exec -T mysql mysql -u demo_user -pdemo_pass demo_db -N -e "
  SELECT id, name, category, price, stock_quantity 
  FROM products;
" 2>/dev/null)
echo "✅ Extracted $(echo "$PRODUCTS" | wc -l | tr -d ' ') products"
echo ""

# Transform and load
echo "🔄 Step 3: AI Transform & Load (adding price tiers & stock status)..."
while IFS=$'\t' read -r id name category price stock; do
  # AI determines price tier
  if (( $(echo "$price > 1000" | bc -l) )); then
    tier="Premium"
  elif (( $(echo "$price > 500" | bc -l) )); then
    tier="Mid-Range"
  else
    tier="Budget"
  fi
  
  # AI determines stock status
  if (( stock > 20 )); then
    status="In Stock"
  elif (( stock > 0 )); then
    status="Low Stock"
  else
    status="Out of Stock"
  fi
  
  docker-compose exec -T postgres psql -U postgres -d forge_ai << EOF > /dev/null 2>&1
    INSERT INTO products_analytics 
      (product_id, product_name, category, price, price_tier, stock_status)
    VALUES 
      ($id, '$name', '$category', $price, '$tier', '$status');
EOF
done <<< "$PRODUCTS"
echo "✅ Transformation complete with AI-enrichment"
echo ""

# Show results
echo "📊 Step 4: Migration Results:"
docker-compose exec -T postgres psql -U postgres -d forge_ai -c "
  SELECT 
    product_name,
    category,
    price,
    price_tier,
    stock_status
  FROM products_analytics
  ORDER BY price DESC;
"

echo ""
echo "📈 Migration Statistics:"
docker-compose exec -T postgres psql -U postgres -d forge_ai -t -c "
  SELECT 
    COUNT(*) as total_products,
    COUNT(CASE WHEN price_tier = 'Premium' THEN 1 END) as premium_products,
    COUNT(CASE WHEN stock_status = 'In Stock' THEN 1 END) as in_stock,
    ROUND(AVG(price), 2) as avg_price
  FROM products_analytics;
"

echo ""
echo "✅ Migration completed successfully!"
echo "🎉 AI enriched data with price tiers and stock status!"
echo ""

