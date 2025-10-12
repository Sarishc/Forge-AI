'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { CheckCircle2, XCircle, AlertTriangle, Clock, FileCode, Database, GitCompare } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface Approval {
  id: string
  jobId: string
  jobName: string
  type: 'PIPELINE_CREATE_OR_EDIT' | 'DATA_MIGRATION' | 'SCHEMA_CHANGE'
  risk: 'LOW' | 'MEDIUM' | 'HIGH'
  description: string
  requestedBy: string
  requestedAt: string
  changes: {
    additions: number
    deletions: number
    filesChanged: number
  }
  impact: string[]
}

const pendingApprovals: Approval[] = [
  {
    id: 'approval-1',
    jobId: 'job-1',
    jobName: 'Email Domain Statistics Pipeline',
    type: 'PIPELINE_CREATE_OR_EDIT',
    risk: 'MEDIUM',
    description: 'Create new pipeline to extract email domain statistics from MySQL and load into PostgreSQL',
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
    description: 'Migrate 10,000+ customer records from MongoDB to PostgreSQL with schema transformation',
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

export default function ApprovalsPage() {
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const getRiskColor = (risk: string): 'destructive' | 'warning' | 'success' | 'default' => {
    switch (risk) {
      case 'HIGH':
        return 'destructive'
      case 'MEDIUM':
        return 'warning'
      case 'LOW':
        return 'success'
      default:
        return 'default'
    }
  }

  const getRiskIcon = (risk: string) => {
    switch (risk) {
      case 'HIGH':
        return <AlertTriangle className="h-4 w-4" />
      case 'MEDIUM':
        return <Clock className="h-4 w-4" />
      case 'LOW':
        return <CheckCircle2 className="h-4 w-4" />
      default:
        return null
    }
  }

  const handleApprove = (approval: Approval) => {
    console.log('Approving:', approval.id)
    setIsDialogOpen(false)
    // Here you would call the API
  }

  const handleReject = (approval: Approval) => {
    console.log('Rejecting:', approval.id)
    setIsDialogOpen(false)
    // Here you would call the API
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b bg-background p-6">
        <h1 className="text-3xl font-bold mb-2">Approvals</h1>
        <p className="text-muted-foreground">Review and approve pending changes</p>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <Tabs defaultValue="pending" className="space-y-4">
          <TabsList>
            <TabsTrigger value="pending">
              Pending
              <Badge variant="destructive" className="ml-2">
                {pendingApprovals.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-4">
            {pendingApprovals.map((approval) => (
              <Card
                key={approval.id}
                className="hover:border-primary transition-colors cursor-pointer"
                onClick={() => {
                  setSelectedApproval(approval)
                  setIsDialogOpen(true)
                }}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">{approval.jobName}</h3>
                        <Badge variant={getRiskColor(approval.risk)}>
                          {getRiskIcon(approval.risk)}
                          <span className="ml-1">{approval.risk} RISK</span>
                        </Badge>
                        <Badge variant="outline">{approval.type}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">
                        {approval.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-6 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <FileCode className="h-4 w-4" />
                        {approval.changes.filesChanged} files changed
                      </span>
                      <span className="text-success">
                        +{approval.changes.additions}
                      </span>
                      <span className="text-destructive">
                        -{approval.changes.deletions}
                      </span>
                      <span>
                        Requested by {approval.requestedBy}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleReject(approval)
                        }}
                      >
                        <XCircle className="mr-2 h-4 w-4" />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleApprove(approval)
                        }}
                      >
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Approve
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="approved">
            <div className="text-center py-12 text-muted-foreground">
              No approved items
            </div>
          </TabsContent>

          <TabsContent value="rejected">
            <div className="text-center py-12 text-muted-foreground">
              No rejected items
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Approval Detail Dialog */}
      {selectedApproval && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3">
                {selectedApproval.jobName}
                <Badge variant={getRiskColor(selectedApproval.risk) as any}>
                  {getRiskIcon(selectedApproval.risk)}
                  <span className="ml-1">{selectedApproval.risk} RISK</span>
                </Badge>
              </DialogTitle>
              <DialogDescription>{selectedApproval.description}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Impact Analysis */}
              <div>
                <h3 className="text-sm font-semibold mb-2">Impact Analysis</h3>
                <ul className="space-y-2">
                  {selectedApproval.impact.map((item, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <AlertTriangle className="h-4 w-4 text-warning mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Code Preview */}
              <div>
                <h3 className="text-sm font-semibold mb-2">Proposed Changes</h3>
                <pre className="bg-muted rounded-md p-4 text-xs overflow-x-auto">
                  <code>{`-- Create email_domain_stats table
CREATE TABLE IF NOT EXISTS email_domain_stats (
    domain VARCHAR(255) PRIMARY KEY,
    user_count INT NOT NULL,
    last_updated TIMESTAMP DEFAULT NOW()
);

-- Insert aggregated data
INSERT INTO email_domain_stats (domain, user_count)
SELECT 
    SUBSTRING_INDEX(email, '@', -1) as domain,
    COUNT(*) as user_count
FROM demo_db.users
GROUP BY domain
ON CONFLICT (domain) DO UPDATE SET
    user_count = EXCLUDED.user_count,
    last_updated = NOW();`}</code>
                </pre>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => handleReject(selectedApproval)}
              >
                <XCircle className="mr-2 h-4 w-4" />
                Reject
              </Button>
              <Button onClick={() => handleApprove(selectedApproval)}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Approve & Execute
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

