'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent } from '@/components/ui/card'
import { 
  Play, 
  Pause, 
  CheckCircle2, 
  AlertCircle, 
  Shield,
  MessageSquare,
  FileCode,
  GitCompare,
  Terminal,
  FolderTree,
  ArrowLeft
} from 'lucide-react'
import Link from 'next/link'
import { ChatPanel } from '@/components/job/ChatPanel'
import { DiffsPanel } from '@/components/job/DiffsPanel'
import { CodePanel } from '@/components/job/CodePanel'
import { ExplorerPanel } from '@/components/job/ExplorerPanel'
import { LogsPanel } from '@/components/job/LogsPanel'

export default function JobDetailPage({ params }: { params: { id: string } }) {
  const [safeModeActive, setSafeModeActive] = useState(true)
  const [pendingApproval, setPendingApproval] = useState(true)

  // Mock job data
  const job = {
    id: params.id,
    name: 'Email Domain Statistics Pipeline',
    status: 'Pending Approval',
    type: 'PIPELINE_CREATE_OR_EDIT',
    prompt: 'Extract user data from MySQL demo_db.users table, calculate email domain statistics, and load results into PostgreSQL with daily refresh schedule',
    createdAt: '2024-10-11T10:30:00Z',
    updatedAt: '2024-10-11T10:35:00Z',
    risk: 'MEDIUM' as const,
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b bg-background p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Link href="/jobs">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold">{job.name}</h1>
              <p className="text-sm text-muted-foreground">{job.type}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={job.status === 'Pending Approval' ? ('warning' as const) : 'default'}>
              {job.status}
            </Badge>
            <Button variant="outline" size="sm">
              <Play className="mr-2 h-4 w-4" />
              Run Now
            </Button>
          </div>
        </div>

        {/* Safe Mode Warning Banner */}
        {safeModeActive && pendingApproval && (
          <Card className="bg-warning/10 border-warning">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex gap-3">
                  <Shield className="h-5 w-5 text-warning mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-warning mb-1">Safe Mode Active - Approval Required</h3>
                    <p className="text-sm text-muted-foreground">
                      This job will modify production data (Risk: <span className="font-medium">{job.risk}</span>). 
                      Review the changes in the Diffs panel and approve to proceed.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    Review Changes
                  </Button>
                  <Button size="sm">
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Approve
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Main Content - Two Column Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Explorer Panel */}
        <div className="w-64 border-r bg-muted/30">
          <ExplorerPanel jobId={job.id} />
        </div>

        {/* Right: Console Panels */}
        <div className="flex-1 flex flex-col">
          <Tabs defaultValue="chat" className="h-full flex flex-col">
            <div className="border-b px-4">
              <TabsList>
                <TabsTrigger value="chat" className="gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Chat
                </TabsTrigger>
                <TabsTrigger value="diffs" className="gap-2">
                  <GitCompare className="h-4 w-4" />
                  Diffs
                  <Badge variant="warning" className="ml-1 px-1.5 py-0 text-xs">3</Badge>
                </TabsTrigger>
                <TabsTrigger value="code" className="gap-2">
                  <FileCode className="h-4 w-4" />
                  Code
                </TabsTrigger>
                <TabsTrigger value="logs" className="gap-2">
                  <Terminal className="h-4 w-4" />
                  Logs
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="chat" className="flex-1 m-0">
              <ChatPanel jobId={job.id} prompt={job.prompt} />
            </TabsContent>

            <TabsContent value="diffs" className="flex-1 m-0">
              <DiffsPanel jobId={job.id} />
            </TabsContent>

            <TabsContent value="code" className="flex-1 m-0">
              <CodePanel jobId={job.id} />
            </TabsContent>

            <TabsContent value="logs" className="flex-1 m-0">
              <LogsPanel jobId={job.id} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}

