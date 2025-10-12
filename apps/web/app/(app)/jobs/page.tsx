'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Search, Plus, Filter, Play, Clock, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'

const jobs = [
  {
    id: 'job-1',
    name: 'Email Domain Statistics Pipeline',
    type: 'PIPELINE_CREATE_OR_EDIT',
    status: 'Completed',
    lastRun: '2 hours ago',
    prompt: 'Extract user data from MySQL, calculate email domain statistics',
    createdAt: '2024-10-10',
  },
  {
    id: 'job-2',
    name: 'Product Inventory Monitor',
    type: 'MONITORING',
    status: 'Running',
    lastRun: '5 minutes ago',
    prompt: 'Monitor product inventory levels in MySQL',
    createdAt: '2024-10-09',
  },
  {
    id: 'job-3',
    name: 'Customer Data Migration',
    type: 'DATA_MIGRATION',
    status: 'Failed',
    lastRun: '1 day ago',
    prompt: 'Migrate customer records from MongoDB to PostgreSQL',
    createdAt: '2024-10-08',
  },
  {
    id: 'job-4',
    name: 'Sales Revenue Analysis',
    type: 'PIPELINE_CREATE_OR_EDIT',
    status: 'Pending Approval',
    lastRun: 'Never',
    prompt: 'Calculate monthly revenue trends from CRM data',
    createdAt: '2024-10-11',
  },
]

type StatusVariant = 'success' | 'default' | 'destructive' | 'warning'

const statusConfig: Record<string, { icon: any; color: string; variant: StatusVariant }> = {
  Completed: { icon: CheckCircle2, color: 'text-success', variant: 'success' },
  Running: { icon: Play, color: 'text-blue-500', variant: 'default' },
  Failed: { icon: XCircle, color: 'text-destructive', variant: 'destructive' },
  'Pending Approval': { icon: AlertCircle, color: 'text-warning', variant: 'warning' },
}

export default function JobsPage() {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredJobs = jobs.filter(job =>
    job.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.prompt.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b bg-background p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold">Jobs</h1>
            <p className="text-muted-foreground">Manage and monitor your AI-powered data pipelines</p>
          </div>
          <Link href="/jobs/new">
            <Button size="lg">
              <Plus className="mr-2 h-4 w-4" />
              New AI Job
            </Button>
          </Link>
        </div>

        {/* Search & Filters */}
        <div className="flex gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search jobs..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Button variant="outline">
            <Filter className="mr-2 h-4 w-4" />
            Filters
          </Button>
        </div>
      </div>

      {/* Jobs Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid gap-4">
          {filteredJobs.map((job) => {
            const config = statusConfig[job.status]
            const StatusIcon = config.icon

            return (
              <Link key={job.id} href={`/jobs/${job.id}`}>
                <Card className="hover:border-primary transition-colors cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">{job.name}</h3>
                          <Badge variant={config.variant}>
                            <StatusIcon className="mr-1 h-3 w-3" />
                            {job.status}
                          </Badge>
                          <Badge variant="outline">{job.type}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{job.prompt}</p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Last run: {job.lastRun}
                          </span>
                          <span>Created: {job.createdAt}</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>

        {filteredJobs.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No jobs found matching your search.</p>
          </div>
        )}
      </div>
    </div>
  )
}
