'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Copy, Check } from 'lucide-react'

interface CodePanelProps {
  jobId: string
}

const codeFiles = {
  extract: `-- Extract Query
SELECT 
    id,
    username,
    email,
    full_name,
    created_at
FROM demo_db.users
WHERE created_at >= CURRENT_DATE - INTERVAL 30 DAY;`,
  
  transform: `-- Transform & Aggregate
WITH email_domains AS (
    SELECT 
        SUBSTRING_INDEX(email, '@', -1) as domain,
        COUNT(*) as user_count,
        MIN(created_at) as first_user_date,
        MAX(created_at) as last_user_date
    FROM source_users
    GROUP BY domain
)
SELECT 
    domain,
    user_count,
    first_user_date,
    last_user_date,
    CURRENT_TIMESTAMP as calculated_at
FROM email_domains
ORDER BY user_count DESC;`,
  
  load: `-- Load Query
INSERT INTO email_domain_stats (
    domain,
    user_count,
    first_user_date,
    last_user_date,
    last_updated
)
SELECT 
    domain,
    user_count,
    first_user_date,
    last_user_date,
    calculated_at
FROM transformed_data
ON CONFLICT (domain) 
DO UPDATE SET
    user_count = EXCLUDED.user_count,
    first_user_date = EXCLUDED.first_user_date,
    last_user_date = EXCLUDED.last_user_date,
    last_updated = EXCLUDED.last_updated;`,

  pipeline: `# Generated Pipeline Configuration
name: email_domain_stats_pipeline
version: 1.0.0

connections:
  source:
    type: mysql
    credential_id: mysql-demo
    database: demo_db
  
  target:
    type: postgres
    credential_id: postgres-demo
    database: forge_ai

schedule:
  cron: "0 0 * * *"
  timezone: UTC

steps:
  - name: extract
    type: sql
    connection: source
    query_file: extract.sql
  
  - name: transform
    type: sql
    query_file: transform.sql
  
  - name: load
    type: sql
    connection: target
    query_file: load.sql

notifications:
  on_failure:
    - type: email
      recipients: ["admin@acme.test"]
  on_success:
    - type: webhook
      url: https://hooks.acme.test/pipeline-success`,
}

export function CodePanel({ jobId }: CodePanelProps) {
  const [copiedTab, setCopiedTab] = useState<string | null>(null)

  const copyToClipboard = (text: string, tab: string) => {
    navigator.clipboard.writeText(text)
    setCopiedTab(tab)
    setTimeout(() => setCopiedTab(null), 2000)
  }

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="flex-1 overflow-hidden">
        <Tabs defaultValue="pipeline" className="h-full flex flex-col">
          <div className="border-b px-4 pt-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">Generated Code</h2>
              <Badge variant="outline">SQL + YAML</Badge>
            </div>
            <TabsList>
              <TabsTrigger value="pipeline">Pipeline Config</TabsTrigger>
              <TabsTrigger value="extract">Extract</TabsTrigger>
              <TabsTrigger value="transform">Transform</TabsTrigger>
              <TabsTrigger value="load">Load</TabsTrigger>
            </TabsList>
          </div>

          {Object.entries(codeFiles).map(([key, code]) => (
            <TabsContent key={key} value={key} className="flex-1 m-0 overflow-hidden">
              <div className="h-full flex flex-col">
                <div className="border-b px-4 py-2 flex justify-between items-center bg-muted/30">
                  <span className="text-sm font-medium">
                    {key === 'pipeline' ? 'pipeline.yaml' : `${key}.sql`}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(code, key)}
                  >
                    {copiedTab === key ? (
                      <>
                        <Check className="mr-2 h-3 w-3" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="mr-2 h-3 w-3" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <div className="flex-1 overflow-auto p-4">
                  <pre className="text-xs leading-relaxed">
                    <code className="language-sql">{code}</code>
                  </pre>
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  )
}

