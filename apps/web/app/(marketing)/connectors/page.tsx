import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Database, Cloud, Workflow, Server } from 'lucide-react'

const connectors = [
  { id: 'snowflake', name: 'Snowflake', icon: '❄️', category: 'Data Warehouse', description: 'Cloud data warehouse' },
  { id: 'airflow', name: 'Airflow', icon: '🔄', category: 'Orchestration', description: 'Workflow management' },
  { id: 'databricks', name: 'Databricks', icon: '🧱', category: 'Analytics', description: 'Unified analytics platform' },
  { id: 'mongodb', name: 'MongoDB', icon: '🍃', category: 'NoSQL Database', description: 'Document database' },
  { id: 'azure-sql', name: 'Azure SQL', icon: '☁️', category: 'Cloud Database', description: 'Microsoft cloud database' },
  { id: 'supabase', name: 'Supabase', icon: '⚡', category: 'Backend', description: 'Postgres backend' },
  { id: 'mysql', name: 'MySQL', icon: '🐬', category: 'Database', description: 'Relational database' },
  { id: 'postgres', name: 'PostgreSQL', icon: '🐘', category: 'Database', description: 'Advanced relational DB' },
  { id: 'aws-sqs', name: 'AWS SQS', icon: '📬', category: 'Queue', description: 'Message queue service' },
]

export default function ConnectorsPage() {
  return (
    <div className="container py-8 md:py-12">
      <div className="mx-auto flex max-w-[980px] flex-col items-center gap-4">
        <Badge variant="outline">Tools</Badge>
        <h1 className="text-4xl font-bold leading-tight tracking-tighter md:text-6xl lg:text-7xl">
          Connect Your <span className="text-brand">Data Stack</span>
        </h1>
        <p className="max-w-[750px] text-center text-lg text-muted-foreground sm:text-xl">
          Seamlessly connect Ardent to any data stack. Deploy complex tasks that range from single tools to your entire data stack
        </p>

        {/* Search */}
        <div className="w-full max-w-sm pt-4">
          <Input placeholder="Search connectors..." />
        </div>
      </div>

      {/* Connectors Grid */}
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 pt-12 md:grid-cols-2 lg:grid-cols-3">
        {connectors.map((connector) => (
          <Card key={connector.id} className="hover:border-brand transition-colors">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-4xl">{connector.icon}</div>
                  <div>
                    <CardTitle>{connector.name}</CardTitle>
                    <CardDescription className="mt-1">{connector.category}</CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-sm text-muted-foreground">{connector.description}</p>
              <Button variant="outline" className="w-full">
                Connect +
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Footer CTA */}
      <div className="mx-auto mt-12 flex max-w-[980px] flex-col items-center gap-4 rounded-lg bg-muted p-8 text-center">
        <h2 className="text-2xl font-bold">More questions?</h2>
        <p className="text-muted-foreground">Check out the documentation</p>
        <Button variant="outline">View Docs</Button>
      </div>
    </div>
  )
}

