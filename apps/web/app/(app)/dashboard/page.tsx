'use client'

import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  Briefcase, 
  Play, 
  Database, 
  CheckCircle2, 
  XCircle, 
  Clock,
  TrendingUp,
  AlertCircle,
  ArrowRight
} from 'lucide-react'

const recentJobs = [
  {
    id: 'job-1',
    name: 'Email Domain Statistics',
    status: 'Completed',
    lastRun: '2 hours ago',
    duration: '5m 12s',
  },
  {
    id: 'job-2',
    name: 'Product Inventory Monitor',
    status: 'Running',
    lastRun: '5 minutes ago',
    duration: '1h 3m',
  },
  {
    id: 'job-3',
    name: 'Customer Data Migration',
    status: 'Failed',
    lastRun: '1 day ago',
    duration: '10s',
  },
]

const pendingApprovals = [
  {
    id: 'approval-1',
    jobName: 'Sales Revenue Analysis',
    risk: 'MEDIUM',
    requestedBy: 'Admin User',
    requestedAt: '10 minutes ago',
  },
]

export default function DashboardPage() {
  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's what's happening with your data pipelines.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Jobs</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">45</div>
              <p className="text-xs text-muted-foreground mt-1">
                <span className="text-success">+12%</span> from last month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Runs</CardTitle>
              <Play className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">8</div>
              <p className="text-xs text-muted-foreground mt-1">
                3 scheduled, 5 manual
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">94.2%</div>
              <p className="text-xs text-muted-foreground mt-1">
                <span className="text-success">+2.1%</span> from last week
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Data Sources</CardTitle>
              <Database className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">12</div>
              <p className="text-xs text-muted-foreground mt-1">
                5 databases, 7 APIs
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Pending Approvals Alert */}
        {pendingApprovals.length > 0 && (
          <Card className="border-warning bg-warning/5">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-warning" />
                  <CardTitle>Pending Approvals</CardTitle>
                </div>
                <Link href="/approvals">
                  <Button variant="outline" size="sm">
                    Review All
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pendingApprovals.map((approval) => (
                  <div
                    key={approval.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-background"
                  >
                    <div>
                      <div className="font-medium">{approval.jobName}</div>
                      <div className="text-sm text-muted-foreground">
                        Requested by {approval.requestedBy} • {approval.requestedAt}
                      </div>
                    </div>
                    <Badge variant="warning">
                      {approval.risk} RISK
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Two Column Layout */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Jobs */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Jobs</CardTitle>
                <Link href="/jobs">
                  <Button variant="ghost" size="sm">
                    View All
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
              <CardDescription>Latest pipeline executions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentJobs.map((job) => (
                  <Link key={job.id} href={`/jobs/${job.id}`}>
                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                      <div className="flex items-center gap-3">
                        {job.status === 'Completed' && (
                          <CheckCircle2 className="h-5 w-5 text-success" />
                        )}
                        {job.status === 'Running' && (
                          <Play className="h-5 w-5 text-blue-500" />
                        )}
                        {job.status === 'Failed' && (
                          <XCircle className="h-5 w-5 text-destructive" />
                        )}
                        <div>
                          <div className="font-medium">{job.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {job.lastRun} • {job.duration}
                          </div>
                        </div>
                      </div>
                      <Badge
                        variant={
                          job.status === 'Completed'
                            ? 'success'
                            : job.status === 'Running'
                            ? 'default'
                            : 'destructive'
                        }
                      >
                        {job.status}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks and shortcuts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href="/jobs/new">
                <Button className="w-full justify-start" size="lg">
                  <Briefcase className="mr-2 h-5 w-5" />
                  Create New Pipeline
                </Button>
              </Link>
              <Link href="/credentials">
                <Button variant="outline" className="w-full justify-start" size="lg">
                  <Database className="mr-2 h-5 w-5" />
                  Add Data Source
                </Button>
              </Link>
              <Link href="/explorer">
                <Button variant="outline" className="w-full justify-start" size="lg">
                  <Database className="mr-2 h-5 w-5" />
                  Explore Data
                </Button>
              </Link>
              <Link href="/lineage">
                <Button variant="outline" className="w-full justify-start" size="lg">
                  <TrendingUp className="mr-2 h-5 w-5" />
                  View Data Lineage
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* System Health */}
        <Card>
          <CardHeader>
            <CardTitle>System Health</CardTitle>
            <CardDescription>Infrastructure and service status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-success" />
                <div>
                  <div className="font-medium">API Gateway</div>
                  <div className="text-sm text-muted-foreground">Operational</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-success" />
                <div>
                  <div className="font-medium">Database</div>
                  <div className="text-sm text-muted-foreground">Healthy</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-success" />
                <div>
                  <div className="font-medium">Workers</div>
                  <div className="text-sm text-muted-foreground">8/8 Active</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
