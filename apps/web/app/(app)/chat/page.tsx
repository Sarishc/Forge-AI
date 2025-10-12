'use client'

import { useState, useRef, useEffect } from 'react'
import { PaperAirplaneIcon, SparklesIcon } from '@heroicons/react/24/outline'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hi! I\'m your AI Data Engineer. Ask me anything about your data, pipelines, or help creating queries. For example:\n\n- "Show me all users from the last week"\n- "Calculate total revenue by product category"\n- "Find products with low inventory"',
      timestamp: new Date(),
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    // Simulate AI response
    setTimeout(() => {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: generateAIResponse(input),
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, aiMessage])
      setIsLoading(false)
    }, 1000)
  }

  const generateAIResponse = (query: string): string => {
    // Simulate AI responses based on query
    const lowerQuery = query.toLowerCase()
    
    if (lowerQuery.includes('user') || lowerQuery.includes('customer')) {
      return `Here's a SQL query to get that data:

\`\`\`sql
SELECT * FROM users 
WHERE created_at >= NOW() - INTERVAL '7 days'
ORDER BY created_at DESC;
\`\`\`

This will return all users created in the last 7 days. The data is in your MySQL \`demo_db\` database.

Would you like me to:
1. Execute this query now?
2. Create a job to run this regularly?
3. Export the results?`
    }
    
    if (lowerQuery.includes('revenue') || lowerQuery.includes('sales')) {
      return `I can help you calculate revenue. Here's a query:

\`\`\`sql
SELECT 
  category,
  SUM(total_amount) as total_revenue,
  COUNT(*) as order_count,
  AVG(total_amount) as avg_order_value
FROM orders o
JOIN products p ON o.product_id = p.id
WHERE o.created_at >= NOW() - INTERVAL '30 days'
GROUP BY category
ORDER BY total_revenue DESC;
\`\`\`

This shows revenue by category for the last 30 days. Would you like to see this data?`
    }
    
    if (lowerQuery.includes('inventory') || lowerQuery.includes('stock')) {
      return `I can check inventory levels for you:

\`\`\`sql
SELECT 
  name,
  stock_quantity,
  CASE 
    WHEN stock_quantity < 5 THEN 'Critical'
    WHEN stock_quantity < 15 THEN 'Low'
    ELSE 'Adequate'
  END as stock_status
FROM products
WHERE stock_quantity < 20
ORDER BY stock_quantity ASC;
\`\`\`

Currently, you have 2 products with low inventory:
- MacBook Pro: 10 units (Medium priority)
- iPad Air: 15 units (Low priority)

Would you like me to create alerts for these?`
    }

    return `I understand you're asking about: "${query}"

I can help you with:
- **Data Queries**: Ask questions about your data in natural language
- **Pipeline Creation**: "Create a pipeline that extracts X and loads to Y"
- **Data Quality**: "Check for duplicates in users table"
- **Analytics**: "Show me trends in sales over time"

What would you like to do?`
  }

  const exampleQuestions = [
    "Show me all products with low inventory",
    "Calculate total revenue by category",
    "Find duplicate email addresses in users table",
    "Create a pipeline to sync MySQL to PostgreSQL",
  ]

  return (
    <div className="flex h-full flex-col bg-gray-50">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white px-8 py-4">
        <div className="flex items-center">
          <SparklesIcon className="mr-3 h-6 w-6 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">AI Chat</h1>
            <p className="text-sm text-gray-600">Ask questions about your data in natural language</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-3xl space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-lg px-4 py-3 ${
                  message.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-900 shadow'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="mb-2 flex items-center text-xs font-semibold text-blue-600">
                    <SparklesIcon className="mr-1 h-3 w-3" />
                    AI Assistant
                  </div>
                )}
                <div className="whitespace-pre-wrap text-sm">{message.content}</div>
                <div className={`mt-2 text-xs ${message.role === 'user' ? 'text-blue-100' : 'text-gray-400'}`}>
                  {message.timestamp.toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="max-w-[80%] rounded-lg bg-white px-4 py-3 shadow">
                <div className="flex items-center text-gray-500">
                  <div className="mr-2 h-2 w-2 animate-bounce rounded-full bg-gray-400"></div>
                  <div className="mr-2 h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '0.1s' }}></div>
                  <div className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 bg-white p-4">
        <div className="mx-auto max-w-3xl">
          {/* Example Questions */}
          {messages.length === 1 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {exampleQuestions.map((question, index) => (
                <button
                  key={index}
                  onClick={() => setInput(question)}
                  className="rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:border-blue-500 hover:text-blue-600"
                >
                  {question}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me anything about your data..."
              className="flex-1 rounded-lg border border-gray-300 px-4 py-3 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <PaperAirplaneIcon className="h-5 w-5" />
            </button>
          </form>

          <p className="mt-2 text-center text-xs text-gray-500">
            AI can make mistakes. Always verify important information.
          </p>
        </div>
      </div>
    </div>
  )
}

