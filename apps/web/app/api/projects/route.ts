import { NextResponse } from 'next/server'

const mockProjects = [
  {
    id: 'demo-project',
    name: 'Demo Project',
    description: 'Sample project for demonstration and testing',
    status: 'Active',
    createdAt: '2024-09-01T00:00:00Z',
    updatedAt: '2024-10-11T00:00:00Z',
    tenantId: 'tenant-1',
    stats: {
      jobCount: 12,
      memberCount: 3,
      credentialCount: 5,
    },
  },
  {
    id: 'production-etl',
    name: 'Production ETL',
    description: 'Production data pipelines for customer analytics',
    status: 'Active',
    createdAt: '2024-08-15T00:00:00Z',
    updatedAt: '2024-10-10T00:00:00Z',
    tenantId: 'tenant-1',
    stats: {
      jobCount: 45,
      memberCount: 8,
      credentialCount: 12,
    },
  },
]

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')

  let filtered = mockProjects

  if (status) {
    filtered = filtered.filter((project) => project.status === status)
  }

  return NextResponse.json({
    success: true,
    data: filtered,
    total: filtered.length,
  })
}

export async function POST(request: Request) {
  const body = await request.json()

  const newProject = {
    id: `project-${Date.now()}`,
    ...body,
    status: 'Active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    stats: {
      jobCount: 0,
      memberCount: 1,
      credentialCount: 0,
    },
  }

  return NextResponse.json(
    {
      success: true,
      data: newProject,
    },
    { status: 201 }
  )
}

