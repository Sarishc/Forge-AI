'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SparklesIcon } from '@heroicons/react/24/outline'

export default function NewJobPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    name: '',
    type: 'PIPELINE_CREATE_OR_EDIT',
    prompt: '',
    description: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const jobTypes = [
    { value: 'PIPELINE_CREATE_OR_EDIT', label: 'Pipeline Create/Edit', description: 'Create or modify a data pipeline' },
    { value: 'DQ_CHECKS', label: 'Data Quality Checks', description: 'Run data validation and quality checks' },
    { value: 'BACKFILL_CHUNKED', label: 'Backfill Data', description: 'Backfill historical data in chunks' },
    { value: 'ENVIRONMENT_PROMOTION', label: 'Environment Promotion', description: 'Promote pipelines between environments' },
  ]

  const examplePrompts = [
    'Extract all orders from MySQL from the last 30 days, calculate revenue by category, and load into PostgreSQL',
    'Monitor inventory levels and alert when stock is low for any product',
    'Migrate customer data from MySQL to PostgreSQL with email validation',
    'Calculate user engagement metrics from clickstream data and update dashboard tables',
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const response = await fetch('http://localhost:8000/v1/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          projectId: 'demo-project',
          status: 'Pending',
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to create job')
      }

      const data = await response.json()
      router.push(`/jobs/${data.data.id}`)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="p-8">
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Create New Job</h1>
          <p className="mt-2 text-gray-600">
            Describe what you want to do in natural language, and AI will build the pipeline for you
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Job Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
              Job Name *
            </label>
            <input
              type="text"
              id="name"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="e.g., Daily Sales Report Pipeline"
            />
          </div>

          {/* Job Type */}
          <div>
            <label htmlFor="type" className="block text-sm font-medium text-gray-700">
              Job Type *
            </label>
            <select
              id="type"
              required
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {jobTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-sm text-gray-500">
              {jobTypes.find(t => t.value === formData.type)?.description}
            </p>
          </div>

          {/* Natural Language Prompt */}
          <div>
            <label htmlFor="prompt" className="block text-sm font-medium text-gray-700">
              <div className="flex items-center">
                <SparklesIcon className="mr-2 h-5 w-5 text-blue-600" />
                Describe Your Pipeline in Natural Language *
              </div>
            </label>
            <textarea
              id="prompt"
              required
              rows={6}
              value={formData.prompt}
              onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Example: Extract all users from MySQL demo_db.users table, calculate email domain statistics, and load results into PostgreSQL with daily refresh schedule"
            />
            <p className="mt-1 text-sm text-gray-500">
              Be as detailed as possible. Include source tables, transformations, and destination.
            </p>
          </div>

          {/* Example Prompts */}
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h3 className="mb-2 text-sm font-medium text-gray-700">Example Prompts:</h3>
            <ul className="space-y-2">
              {examplePrompts.map((prompt, index) => (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, prompt })}
                    className="text-left text-sm text-blue-600 hover:text-blue-800"
                  >
                    "{prompt}"
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Description (Optional) */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700">
              Description (Optional)
            </label>
            <textarea
              id="description"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="Additional context about this job..."
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-md bg-red-50 p-4">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <svg className="mr-2 h-4 w-4 animate-spin" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Creating...
                </>
              ) : (
                <>
                  <SparklesIcon className="mr-2 h-5 w-5" />
                  Create Job with AI
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

