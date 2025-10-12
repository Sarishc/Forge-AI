import { NextResponse } from 'next/server'

const mockCredentials = [
  {
    id: 'cred-1',
    name: 'PostgreSQL Main',
    type: 'POSTGRES',
    host: 'postgres',
    port: 5432,
    database: 'forge_ai',
    status: 'Connected',
    lastTested: '2024-10-11T15:55:00Z',
    createdAt: '2024-10-01T00:00:00Z',
    tenantId: 'tenant-1',
    projectId: 'demo-project',
  },
  {
    id: 'cred-2',
    name: 'MySQL Demo DB',
    type: 'MYSQL',
    host: 'mysql',
    port: 3306,
    database: 'demo_db',
    status: 'Connected',
    lastTested: '2024-10-11T15:50:00Z',
    createdAt: '2024-10-05T00:00:00Z',
    tenantId: 'tenant-1',
    projectId: 'demo-project',
  },
  {
    id: 'cred-3',
    name: 'MongoDB Atlas',
    type: 'MONGODB',
    host: 'cluster0.mongodb.net',
    port: 27017,
    database: 'production',
    status: 'Disconnected',
    lastTested: '2024-10-10T10:00:00Z',
    createdAt: '2024-09-20T00:00:00Z',
    tenantId: 'tenant-1',
    projectId: 'demo-project',
  },
]

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const projectId = searchParams.get('projectId')
  const type = searchParams.get('type')

  let filtered = mockCredentials

  if (projectId) {
    filtered = filtered.filter((cred) => cred.projectId === projectId)
  }

  if (type) {
    filtered = filtered.filter((cred) => cred.type === type)
  }

  return NextResponse.json({
    success: true,
    data: filtered,
    total: filtered.length,
  })
}

export async function POST(request: Request) {
  const body = await request.json()

  const newCredential = {
    id: `cred-${Date.now()}`,
    ...body,
    status: 'Disconnected',
    createdAt: new Date().toISOString(),
  }

  return NextResponse.json(
    {
      success: true,
      data: newCredential,
    },
    { status: 201 }
  )
}

