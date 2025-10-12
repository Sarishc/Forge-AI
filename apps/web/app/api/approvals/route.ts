import { NextResponse } from 'next/server'

const mockApprovals = [
  {
    id: 'approval-1',
    jobId: 'job-1',
    jobName: 'Email Domain Statistics Pipeline',
    type: 'PIPELINE_CREATE_OR_EDIT',
    risk: 'MEDIUM',
    status: 'Pending',
    description: 'Create new pipeline to extract email domain statistics',
    requestedBy: 'Admin User',
    requestedAt: '2024-10-11T10:30:00Z',
    changes: {
      additions: 35,
      deletions: 1,
      filesChanged: 3,
    },
    impact: [
      'Creates new table: email_domain_stats',
      'Modifies production credentials',
      'Schedules daily job at midnight UTC',
    ],
  },
  {
    id: 'approval-2',
    jobId: 'job-4',
    jobName: 'Customer Data Migration',
    type: 'DATA_MIGRATION',
    risk: 'HIGH',
    status: 'Pending',
    description: 'Migrate customer records from MongoDB to PostgreSQL',
    requestedBy: 'Data Team',
    requestedAt: '2024-10-10T14:20:00Z',
    changes: {
      additions: 120,
      deletions: 15,
      filesChanged: 8,
    },
    impact: [
      'Affects 10,000+ customer records',
      'Modifies customer schema',
      'Requires 2-hour maintenance window',
      'Irreversible data transformation',
    ],
  },
]

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')

  let filtered = mockApprovals

  if (status) {
    filtered = filtered.filter((approval) => approval.status === status)
  }

  return NextResponse.json({
    success: true,
    data: filtered,
    total: filtered.length,
  })
}

export async function POST(request: Request) {
  const body = await request.json()
  const { id, action } = body // action: 'approve' or 'reject'

  const approval = mockApprovals.find((a) => a.id === id)
  if (!approval) {
    return NextResponse.json(
      {
        success: false,
        error: 'Approval not found',
      },
      { status: 404 }
    )
  }

  const updatedApproval = {
    ...approval,
    status: action === 'approve' ? 'Approved' : 'Rejected',
    reviewedAt: new Date().toISOString(),
    reviewedBy: 'Admin User',
  }

  return NextResponse.json({
    success: true,
    data: updatedApproval,
  })
}

