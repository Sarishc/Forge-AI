'use client';

import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

interface Project {
  id: string;
  name: string;
  env: string;
}

export default function ChatPage() {
  const { user, getAuthHeaders } = useAuth();
  const router = useRouter();
  const [prompt, setPrompt] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [safeMode, setSafeMode] = useState(true);
  const [jobType, setJobType] = useState('MIGRATION');

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  // Fetch projects
  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const response = await fetch(`${API_BASE_URL}/api/v1/projects`, {
        headers: getAuthHeaders(),
      });
      return response.json();
    },
    enabled: !!user,
  });

  // Create job mutation
  const createJobMutation = useMutation({
    mutationFn: async (jobData: any) => {
      const response = await fetch(`${API_BASE_URL}/api/v1/jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        body: JSON.stringify(jobData),
      });

      if (!response.ok) {
        throw new Error('Failed to create job');
      }

      return response.json();
    },
    onSuccess: (data) => {
      router.push(`/jobs/${data.id}`);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!prompt.trim() || !selectedProject) {
      return;
    }

    createJobMutation.mutate({
      projectId: selectedProject,
      type: jobType,
      prompt: prompt.trim(),
      safeMode,
    });
  };

  const examplePrompts = [
    "Add a unique index on the email column of the users table",
    "Create a data pipeline to sync users from PostgreSQL to Snowflake",
    "Add a new column 'status' to the orders table with default value 'pending'",
    "Backfill missing email addresses in the users table",
    "Create an Airflow DAG to run daily data quality checks",
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <button
                onClick={() => router.push('/dashboard')}
                className="text-gray-500 hover:text-gray-700 mb-2"
              >
                ← Back to Dashboard
              </button>
              <h1 className="text-3xl font-bold text-gray-900">AI Chat</h1>
              <p className="text-sm text-gray-600">Describe your data engineering task in natural language</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-lg">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Create New Job</h2>
            <p className="text-sm text-gray-600 mt-1">
              Tell FORGE what you want to accomplish, and it will create a detailed execution plan.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Project Selection */}
            <div>
              <label htmlFor="project" className="block text-sm font-medium text-gray-700 mb-2">
                Project *
              </label>
              <select
                id="project"
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                required
              >
                <option value="">Select a project</option>
                {projects.map((project: Project) => (
                  <option key={project.id} value={project.id}>
                    {project.name} ({project.env})
                  </option>
                ))}
              </select>
            </div>

            {/* Job Type */}
            <div>
              <label htmlFor="jobType" className="block text-sm font-medium text-gray-700 mb-2">
                Job Type
              </label>
              <select
                id="jobType"
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="MIGRATION">Schema Migration</option>
                <option value="BACKFILL">Data Backfill</option>
                <option value="PIPELINE_CREATE">Pipeline Creation</option>
                <option value="DQ_CHECK">Data Quality Check</option>
                <option value="DEBUG">Debug & Fix</option>
                <option value="ADHOC">Ad-hoc Task</option>
              </select>
            </div>

            {/* Safe Mode Toggle */}
            <div className="flex items-center">
              <input
                id="safeMode"
                type="checkbox"
                checked={safeMode}
                onChange={(e) => setSafeMode(e.target.checked)}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <label htmlFor="safeMode" className="ml-2 block text-sm text-gray-700">
                Safe Mode (requires approval for destructive operations)
              </label>
            </div>

            {/* Prompt Input */}
            <div>
              <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 mb-2">
                Describe your task *
              </label>
              <textarea
                id="prompt"
                rows={6}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Example: Add a unique index on the email column of the users table and backfill any null values with placeholder emails..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                required
              />
              <p className="text-sm text-gray-500 mt-1">
                Be as specific as possible about what you want to accomplish.
              </p>
            </div>

            {/* Example Prompts */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Example Prompts
              </label>
              <div className="space-y-2">
                {examplePrompts.map((example, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setPrompt(example)}
                    className="block w-full text-left p-3 text-sm text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-md border border-gray-200 transition-colors"
                  >
                    "{example}"
                  </button>
                ))}
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createJobMutation.isPending || !prompt.trim() || !selectedProject}
                className="px-6 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {createJobMutation.isPending ? (
                  <div className="flex items-center">
                    <div className="spinner mr-2"></div>
                    Creating...
                  </div>
                ) : (
                  'Create Job'
                )}
              </button>
            </div>

            {createJobMutation.isError && (
              <div className="text-red-600 text-sm">
                Failed to create job. Please try again.
              </div>
            )}
          </form>
        </div>

        {/* Info Panel */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-blue-900 mb-2">How it works</h3>
          <div className="text-sm text-blue-800 space-y-2">
            <p>1. <strong>Describe your task</strong> - Use natural language to explain what you want to accomplish</p>
            <p>2. <strong>AI Planning</strong> - FORGE analyzes your request and creates a detailed execution plan</p>
            <p>3. <strong>Safe Mode Review</strong> - If enabled, destructive operations require human approval</p>
            <p>4. <strong>Execution</strong> - The plan is executed with real-time monitoring and logging</p>
            <p>5. <strong>Results</strong> - View detailed results, logs, and artifacts</p>
          </div>
        </div>
      </div>
    </div>
  );
}
