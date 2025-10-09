'use client';

import { useAuth } from '../../hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Project {
  id: string;
  name: string;
  env: string;
  createdAt: string;
}

interface Job {
  id: string;
  title: string;
  type: string;
  status: string;
  createdAt: string;
}

export default function DashboardPage() {
  const { user, logout, getAuthHeaders } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('overview');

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

  // Fetch recent jobs
  const { data: jobs = [] } = useQuery({
    queryKey: ['jobs'],
    queryFn: async () => {
      const response = await fetch(`${API_BASE_URL}/api/v1/jobs`, {
        headers: getAuthHeaders(),
      });
      const data = await response.json();
      return data.jobs || [];
    },
    enabled: !!user,
  });

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const handleCreateJob = () => {
    router.push('/chat');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">FORGE</h1>
              <p className="text-sm text-gray-600">AI Data Engineer Platform</p>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">
                Welcome, {user?.name} ({user?.role})
              </span>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="border-b border-gray-200 mb-8">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', name: 'Overview' },
              { id: 'projects', name: 'Projects' },
              { id: 'jobs', name: 'Jobs' },
              { id: 'credentials', name: 'Credentials' },
              { id: 'audit', name: 'Audit' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={handleCreateJob}
                  className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition-colors"
                >
                  <div className="text-center">
                    <div className="text-2xl mb-2">🤖</div>
                    <div className="font-medium text-gray-900">Create AI Job</div>
                    <div className="text-sm text-gray-500">Start a new data engineering task</div>
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('projects')}
                  className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition-colors"
                >
                  <div className="text-center">
                    <div className="text-2xl mb-2">📁</div>
                    <div className="font-medium text-gray-900">Manage Projects</div>
                    <div className="text-sm text-gray-500">Configure your data projects</div>
                  </div>
                </button>
                <button
                  onClick={() => setActiveTab('credentials')}
                  className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition-colors"
                >
                  <div className="text-center">
                    <div className="text-2xl mb-2">🔐</div>
                    <div className="font-medium text-gray-900">Setup Credentials</div>
                    <div className="text-sm text-gray-500">Connect your data sources</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-2xl font-bold text-gray-900">{projects.length}</div>
                <div className="text-sm text-gray-500">Projects</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-2xl font-bold text-gray-900">{jobs.length}</div>
                <div className="text-sm text-gray-500">Total Jobs</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-2xl font-bold text-green-600">
                  {jobs.filter((job: Job) => job.status === 'COMPLETED').length}
                </div>
                <div className="text-sm text-gray-500">Completed</div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-2xl font-bold text-blue-600">
                  {jobs.filter((job: Job) => job.status === 'RUNNING').length}
                </div>
                <div className="text-sm text-gray-500">Running</div>
              </div>
            </div>

            {/* Recent Jobs */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Recent Jobs</h2>
              </div>
              <div className="divide-y divide-gray-200">
                {jobs.slice(0, 5).map((job: Job) => (
                  <div key={job.id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">{job.title}</div>
                        <div className="text-sm text-gray-500">
                          {job.type} • {new Date(job.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <span className={`status-badge status-${job.status.toLowerCase()}`}>
                        {job.status}
                      </span>
                    </div>
                  </div>
                ))}
                {jobs.length === 0 && (
                  <div className="px-6 py-8 text-center text-gray-500">
                    No jobs yet. Create your first job to get started!
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Projects</h2>
              </div>
              <div className="divide-y divide-gray-200">
                {projects.map((project: Project) => (
                  <div key={project.id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">{project.name}</div>
                        <div className="text-sm text-gray-500">
                          Environment: {project.env} • Created: {new Date(project.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <button
                        onClick={() => router.push(`/projects/${project.id}`)}
                        className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
                {projects.length === 0 && (
                  <div className="px-6 py-8 text-center text-gray-500">
                    No projects found. Create a project to get started!
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'jobs' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">All Jobs</h2>
              <button
                onClick={handleCreateJob}
                className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700"
              >
                Create Job
              </button>
            </div>
            <div className="bg-white rounded-lg shadow">
              <div className="divide-y divide-gray-200">
                {jobs.map((job: Job) => (
                  <div key={job.id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">{job.title}</div>
                        <div className="text-sm text-gray-500">
                          {job.type} • Created: {new Date(job.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <span className={`status-badge status-${job.status.toLowerCase()}`}>
                          {job.status}
                        </span>
                        <button
                          onClick={() => router.push(`/jobs/${job.id}`)}
                          className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {jobs.length === 0 && (
                  <div className="px-6 py-8 text-center text-gray-500">
                    No jobs found. Create your first job to get started!
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'credentials' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Credentials</h2>
              </div>
              <div className="px-6 py-8 text-center text-gray-500">
                Credential management coming soon...
              </div>
            </div>
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Audit Logs</h2>
              </div>
              <div className="px-6 py-8 text-center text-gray-500">
                Audit logs coming soon...
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
