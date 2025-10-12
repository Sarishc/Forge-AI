'use client'

import { useState, useEffect } from 'react'
import { PlusIcon } from '@heroicons/react/24/outline'

export default function ConnectionsPage() {
  const [connections, setConnections] = useState<any[]>([])
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    fetchConnections()
  }, [])

  const fetchConnections = async () => {
    try {
      const res = await fetch('http://localhost:8000/v1/credentials')
      const data = await res.json()
      setConnections(data.data || [])
    } catch (error) {
      console.error('Failed to fetch connections:', error)
    }
  }

  const connectionIcons: Record<string, string> = {
    POSTGRES: '🐘',
    MYSQL: '🐬',
    MONGODB: '🍃',
    SNOWFLAKE: '❄️',
    BIGQUERY: '📊',
    REDSHIFT: '🔴',
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Connections</h1>
          <p className="mt-2 text-gray-600">Manage your database connections and credentials</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <PlusIcon className="mr-2 h-5 w-5" />
          New Connection
        </button>
      </div>

      {/* Connections Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {connections.map((conn) => (
          <div key={conn.id} className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm hover:shadow-md">
            <div className="flex items-start justify-between">
              <div className="flex items-center">
                <div className="mr-3 flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 text-2xl">
                  {connectionIcons[conn.type] || '🔗'}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{conn.name}</h3>
                  <p className="text-sm text-gray-500">{conn.type}</p>
                </div>
              </div>
              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                Connected
              </span>
            </div>
            <div className="mt-4">
              <dl className="space-y-1">
                {conn.config?.host && (
                  <div className="flex justify-between text-sm">
                    <dt className="text-gray-500">Host:</dt>
                    <dd className="font-medium text-gray-900">{conn.config.host}</dd>
                  </div>
                )}
                {conn.config?.port && (
                  <div className="flex justify-between text-sm">
                    <dt className="text-gray-500">Port:</dt>
                    <dd className="font-medium text-gray-900">{conn.config.port}</dd>
                  </div>
                )}
                {conn.config?.database && (
                  <div className="flex justify-between text-sm">
                    <dt className="text-gray-500">Database:</dt>
                    <dd className="font-medium text-gray-900">{conn.config.database}</dd>
                  </div>
                )}
              </dl>
            </div>
            <div className="mt-4 flex gap-2">
              <button className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Test
              </button>
              <button className="flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Edit
              </button>
            </div>
          </div>
        ))}

        {connections.length === 0 && (
          <div className="col-span-full rounded-lg border-2 border-dashed border-gray-300 p-12 text-center">
            <div className="mx-auto max-w-sm">
              <h3 className="mt-2 text-sm font-semibold text-gray-900">No connections</h3>
              <p className="mt-1 text-sm text-gray-500">Get started by creating a new database connection.</p>
              <button
                onClick={() => setShowModal(true)}
                className="mt-4 inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <PlusIcon className="mr-2 h-5 w-5" />
                Add Connection
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal (simplified) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="w-full max-w-md rounded-lg bg-white p-6">
            <h2 className="mb-4 text-xl font-bold">New Connection</h2>
            <p className="text-sm text-gray-600">Connection creation UI coming soon...</p>
            <button
              onClick={() => setShowModal(false)}
              className="mt-4 rounded-md bg-gray-200 px-4 py-2 text-sm font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

