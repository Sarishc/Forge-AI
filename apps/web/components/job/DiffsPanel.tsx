'use client'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileCode, Plus, Minus, AlertTriangle } from 'lucide-react'

interface DiffsPanelProps {
  jobId: string
}

const getRiskVariant = (risk: string): 'destructive' | 'warning' | 'success' => {
  if (risk === 'HIGH') return 'destructive'
  if (risk === 'MEDIUM') return 'warning'
  return 'success'
}

const diffs = [
  {
    id: 'diff-1',
    file: 'pipeline.sql',
    type: 'CREATE' as const,
    risk: 'LOW' as const,
    additions: 25,
    deletions: 0,
    content: `-- Extract and transform email domains
CREATE TABLE IF NOT EXISTS email_domain_stats (
    domain VARCHAR(255) PRIMARY KEY,
    user_count INT NOT NULL,
    last_updated TIMESTAMP DEFAULT NOW()
);

INSERT INTO email_domain_stats (domain, user_count)
SELECT 
    SUBSTRING_INDEX(email, '@', -1) as domain,
    COUNT(*) as user_count
FROM demo_db.users
GROUP BY domain
ON CONFLICT (domain) DO UPDATE SET
    user_count = EXCLUDED.user_count,
    last_updated = NOW();`,
  },
  {
    id: 'diff-2',
    file: 'schedule.yaml',
    type: 'CREATE' as const,
    risk: 'LOW' as const,
    additions: 8,
    deletions: 0,
    content: `name: email_domain_stats_refresh
schedule: "0 0 * * *"  # Daily at midnight UTC
enabled: true
retry:
  max_attempts: 3
  backoff: exponential`,
  },
  {
    id: 'diff-3',
    file: 'credentials.json',
    type: 'UPDATE' as const,
    risk: 'MEDIUM' as const,
    additions: 2,
    deletions: 1,
    content: `{
  "source": {
-   "host": "localhost",
+   "host": "mysql",
+   "database": "demo_db"
  }
}`,
  },
]

export function DiffsPanel({ jobId }: DiffsPanelProps) {
  return (
    <div className="h-full overflow-y-auto p-4">
      <div className="mb-4">
        <h2 className="text-lg font-semibold mb-2">Proposed Changes</h2>
        <p className="text-sm text-muted-foreground">
          Review the changes that will be applied when this job runs
        </p>
      </div>

      <div className="space-y-4">
        {diffs.map((diff) => (
          <Card key={diff.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <FileCode className="h-4 w-4" />
                  <CardTitle className="text-base">{diff.file}</CardTitle>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={diff.type === 'CREATE' ? 'default' : 'outline'}
                  >
                    {diff.type}
                  </Badge>
                  <Badge variant={getRiskVariant(diff.risk)}>
                    {diff.risk} RISK
                  </Badge>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                <span className="flex items-center gap-1 text-success">
                  <Plus className="h-3 w-3" />
                  {diff.additions} additions
                </span>
                {diff.deletions > 0 && (
                  <span className="flex items-center gap-1 text-destructive">
                    <Minus className="h-3 w-3" />
                    {diff.deletions} deletions
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <pre className="bg-muted rounded-md p-4 text-xs overflow-x-auto">
                <code>{diff.content}</code>
              </pre>
              {diff.risk === 'MEDIUM' && (
                <div className="mt-3 flex items-start gap-2 text-xs text-warning">
                  <AlertTriangle className="h-3 w-3 mt-0.5" />
                  <span>This change modifies production credentials. Ensure proper security review.</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

