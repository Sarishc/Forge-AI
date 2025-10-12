import { NextResponse } from 'next/server'

const mockJobs = [
  {
    id: 'job-1',
    name: 'Email Domain Statistics Pipeline',
    type: 'PIPELINE_CREATE_OR_EDIT',
    status: 'Completed',
    prompt: 'Extract user data from MySQL, calculate email domain statistics',
    createdAt: '2024-10-10T10:00:00Z',
    updatedAt: '2024-10-11T10:30:00Z',
    tenantId: 'tenant-1',
    userId: 'user-1',
    projectId: 'demo-project',
  },
  {
    id: 'job-2',
    name: 'Product Inventory Monitor',
    type: 'MONITORING',
    status: 'Running',
    prompt: 'Monitor product inventory levels in MySQL',
    createdAt: '2024-10-09T14:00:00Z',
    updatedAt: '2024-10-11T15:20:00Z',
    tenantId: 'tenant-1',
    userId: 'user-1',
    projectId: 'demo-project',
  },
]

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const projectId = searchParams.get('projectId')

  let filtered = mockJobs

  if (status) {
    filtered = filtered.filter((job) => job.status === status)
  }

  if (projectId) {
    filtered = filtered.filter((job) => job.projectId === projectId)
  }

  return NextResponse.json({
    success: true,
    data: filtered,
    total: filtered.length,
  })
}

export async function POST(request: Request) {
  const body = await request.json()

  const newJob = {
    id: `job-${Date.now()}`,
    ...body,
    status: 'Planning',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  return NextResponse.json(
    {
      success: true,
      data: newJob,
    },
    { status: 201 }
  )
}

