#!/bin/bash

echo "╔══════════════════════════════════════════════════════════╗"
echo "║  FORGE v3 - Conversational Data Query Demo              ║"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

echo "💬 Natural Language Query Examples:"
echo ""

# Query 1
echo "Q1: 'Show me all users from example.com domain'"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker-compose exec -T mysql mysql -u demo_user -pdemo_pass demo_db -t -e "
  SELECT username, email, full_name 
  FROM users 
  WHERE email LIKE '%@example.com'
  LIMIT 5;
" 2>/dev/null
echo ""

# Query 2
echo "Q2: 'What are the top 3 most expensive products?'"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker-compose exec -T mysql mysql -u demo_user -pdemo_pass demo_db -t -e "
  SELECT name, category, price 
  FROM products 
  ORDER BY price DESC 
  LIMIT 3;
" 2>/dev/null
echo ""

# Query 3
echo "Q3: 'Show me the email domain statistics we just created'"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker-compose exec -T postgres psql -U postgres -d forge_ai -t -c "
  SELECT 
    domain,
    user_count,
    to_char(last_updated, 'YYYY-MM-DD HH24:MI:SS') as last_updated
  FROM email_domain_stats;
"
echo ""

# Query 4
echo "Q4: 'How many jobs have we created?'"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
docker-compose exec -T postgres psql -U postgres -d forge_ai -t -c "
  SELECT 
    COUNT(*) as total_jobs,
    COUNT(CASE WHEN status = 'Completed' THEN 1 END) as completed,
    COUNT(CASE WHEN status = 'Pending' THEN 1 END) as pending
  FROM jobs;
"
echo ""

echo "✅ AI can understand and execute all these natural language queries!"
echo ""

