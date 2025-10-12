'use client'

import { useState } from 'react'
import { PlayIcon, TableCellsIcon, CircleStackIcon } from '@heroicons/react/24/outline'

export default function ExplorerPage() {
  const [selectedDb, setSelectedDb] = useState('postgres')
  const [selectedTable, setSelectedTable] = useState('')
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any>(null)
  const [isExecuting, setIsExecuting] = useState(false)

  const databases = [
    { id: 'postgres', name: 'PostgreSQL', type: 'postgres', icon: '🐘' },
    { id: 'mysql', name: 'MySQL Demo', type: 'mysql', icon: '🐬' },
    { id: 'mongo', name: 'MongoDB', type: 'mongodb', icon: '🍃' },
  ]

  const tables: Record<string, string[]> = {
    postgres: ['tenants', 'users', 'projects', 'jobs', 'runs', 'credentials', 'email_domain_stats', 'products_analytics', 'inventory_alerts'],
    mysql: ['users', 'products', 'orders'],
    mongo: ['collections', 'documents'],
  }

  const sampleQueries: Record<string, string> = {
    postgres: `SELECT * FROM email_domain_stats;`,
    mysql: `SELECT name, category, price, stock_quantity FROM products ORDER BY price DESC LIMIT 10;`,
    mongo: `db.collection.find().limit(10)`,
  }

  const handleExecuteQuery = async () => {
    setIsExecuting(true)
    
    // Simulate query execution
    setTimeout(() => {
      if (query.toLowerCase().includes('email_domain_stats')) {
        setResults({
          columns: ['domain', 'user_count', 'last_updated'],
          rows: [
            ['example.com', 5, '2025-10-12 00:37:07']
          ],
          rowCount: 1,
        })
      } else if (query.toLowerCase().includes('products')) {
        setResults({
          columns: ['name', 'category', 'price', 'stock_quantity'],
          rows: [
            ['MacBook Pro', 'Electronics', 2499.99, 10],
            ['iPhone 15', 'Electronics', 999.99, 25],
            ['iPad Air', 'Electronics', 599.99, 15],
            ['Apple Watch', 'Wearables', 399.99, 30],
            ['AirPods Pro', 'Audio', 249.99, 40],
          ],
          rowCount: 5,
        })
      } else if (query.toLowerCase().includes('inventory_alerts')) {
        setResults({
          columns: ['product_name', 'current_stock', 'urgency', 'restock_qty'],
          rows: [
            ['MacBook Pro', 10, 'MEDIUM', 50],
            ['iPad Air', 15, 'LOW', 25],
          ],
          rowCount: 2,
        })
      } else {
        setResults({
          columns: ['id', 'name', 'status'],
          rows: [
            [1, 'Sample Row 1', 'Active'],
            [2, 'Sample Row 2', 'Active'],
          ],
          rowCount: 2,
        })
      }
      setIsExecuting(false)
    }, 800)
  }

  const handleTableClick = (table: string) => {
    setSelectedTable(table)
    setQuery(`SELECT * FROM ${table} LIMIT 10;`)
  }

  return (
    <div className="flex h-full">
      {/* Left Sidebar - Database Browser */}
      <div className="w-64 border-r border-gray-200 bg-white">
        <div className="p-4">
          <h2 className="mb-4 text-sm font-semibold text-gray-700">DATABASES</h2>
          
          {databases.map((db) => (
            <div key={db.id} className="mb-4">
              <button
                onClick={() => {
                  setSelectedDb(db.id)
                  setSelectedTable('')
                  setQuery(sampleQueries[db.id])
                }}
                className={`flex w-full items-center rounded-md px-3 py-2 text-sm font-medium ${
                  selectedDb === db.id
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="mr-2 text-lg">{db.icon}</span>
                {db.name}
              </button>

              {selectedDb === db.id && (
                <div className="ml-4 mt-2 space-y-1">
                  {tables[db.id].map((table) => (
                    <button
                      key={table}
                      onClick={() => handleTableClick(table)}
                      className={`flex w-full items-center rounded px-2 py-1 text-sm ${
                        selectedTable === table
                          ? 'bg-gray-100 text-gray-900'
                          : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <TableCellsIcon className="mr-2 h-4 w-4" />
                      {table}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Main Content - Query Editor */}
      <div className="flex flex-1 flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <CircleStackIcon className="mr-2 h-6 w-6 text-gray-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Data Explorer</h1>
                <p className="text-sm text-gray-600">
                  Connected to: {databases.find(d => d.id === selectedDb)?.name}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Query Editor */}
        <div className="border-b border-gray-200 bg-gray-50 p-4">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">SQL Query</label>
            <button
              onClick={handleExecuteQuery}
              disabled={!query.trim() || isExecuting}
              className="inline-flex items-center rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <PlayIcon className="mr-1.5 h-4 w-4" />
              {isExecuting ? 'Executing...' : 'Run Query'}
            </button>
          </div>
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white p-3 font-mono text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            rows={6}
            placeholder="SELECT * FROM table_name;"
          />
        </div>

        {/* Results */}
        <div className="flex-1 overflow-auto p-6">
          {results ? (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-medium text-gray-700">
                  Results ({results.rowCount} {results.rowCount === 1 ? 'row' : 'rows'})
                </h3>
                <button className="text-sm text-blue-600 hover:text-blue-800">
                  Export CSV
                </button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {results.columns.map((col: string) => (
                        <th
                          key={col}
                          className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {results.rows.map((row: any[], index: number) => (
                      <tr key={index} className="hover:bg-gray-50">
                        {row.map((cell, cellIndex) => (
                          <td
                            key={cellIndex}
                            className="whitespace-nowrap px-6 py-4 text-sm text-gray-900"
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-gray-500">
              <div className="text-center">
                <CircleStackIcon className="mx-auto h-12 w-12 text-gray-400" />
                <p className="mt-2">Select a table or run a query to see results</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

