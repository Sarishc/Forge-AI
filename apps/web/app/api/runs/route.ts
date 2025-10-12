import { NextResponse } from 'next/server'

const mockRuns = [
  {
    id: 'run-101',
    jobId: 'job-1',
    jobName: 'Email Domain Statistics',
    status: 'Completed',
    startedAt: '2024-10-11T10:00:00Z',
    completedAt: '2024-10-11T10:05:12Z',
    duration: 312,
    tenantId: 'tenant-1',
    userId: 'user-1',
    projectId: 'demo-project',
  },
  {
    id: 'run-102',
    jobId: 'job-2',
    jobName: 'Product Inventory Monitor',
    status: 'Running',
    startedAt: '2024-10-11T14:30:00Z',
    completedAt: null,
    duration: null,
    tenantId: 'tenant-1',
    userId: 'user-1',
    projectId: 'demo-project',
  },
  {
    id: 'run-103',
    jobId: 'job-3',
    jobName: 'Customer Data Migration',
    status: 'Failed',
    startedAt: '2024-10-10T09:15:00Z',
    completedAt: '2024-10-10T09:15:10Z',
    duration: 10,
    tenantId: 'tenant-1',
    userId: 'user-1',
    projectId: 'demo-project',
    error: 'Connection timeout to database',
  },
]

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const jobId = searchParams.get('jobId')
  const status = searchParams.get('status')

  let filtered = mockRuns

  if (jobId) {
    filtered = filtered.filter((run) => run.jobId === jobId)
  }

  if (status) {
    filtered = filtered.filter((run) => run.status === status)
  }

  return NextResponse.json({
    success: true,
    data: filtered,
    total: filtered.length,
  })
}

export async function POST(request: Request) {
  const body = await request.json()

  const newRun = {
    id: `run-${Date.now()}`,
    ...body,
    status: 'Running',
    startedAt: new Date().toISOString(),
    completedAt: null,
    duration: null,
  }

  return NextResponse.json(
    {
      success: true,
      data: newRun,
    },
    { status: 201 }
  )
}

