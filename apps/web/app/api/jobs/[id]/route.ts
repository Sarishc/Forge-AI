import { NextResponse } from 'next/server'

const mockJob = {
  id: 'job-1',
  name: 'Email Domain Statistics Pipeline',
  type: 'PIPELINE_CREATE_OR_EDIT',
  status: 'Completed',
  prompt: 'Extract user data from MySQL demo_db.users table, calculate email domain statistics, and load results into PostgreSQL with daily refresh schedule',
  createdAt: '2024-10-10T10:00:00Z',
  updatedAt: '2024-10-11T10:30:00Z',
  tenantId: 'tenant-1',
  userId: 'user-1',
  projectId: 'demo-project',
  config: {
    schedule: 'daily',
    timezone: 'UTC',
  },
  artifacts: [
    {
      id: 'artifact-1',
      type: 'sql',
      name: 'extract.sql',
      content: 'SELECT * FROM demo_db.users',
    },
  ],
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  return NextResponse.json({
    success: true,
    data: mockJob,
  })
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  const body = await request.json()

  const updatedJob = {
    ...mockJob,
    ...body,
    updatedAt: new Date().toISOString(),
  }

  return NextResponse.json({
    success: true,
    data: updatedJob,
  })
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  return NextResponse.json({
    success: true,
    message: 'Job deleted successfully',
  })
}

