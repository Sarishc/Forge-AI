import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { BookOpen, Code, Zap, Database } from 'lucide-react'

export default function DocsPage() {
  return (
    <div className="container py-8 md:py-12">
      <div className="mx-auto flex max-w-[980px] flex-col items-center gap-4">
        <Badge variant="outline">Documentation</Badge>
        <h1 className="text-4xl font-bold leading-tight tracking-tighter md:text-6xl lg:text-7xl text-center">
          Get started with <span className="text-brand">FORGE AI</span>
        </h1>
        <p className="max-w-[750px] text-center text-lg text-muted-foreground sm:text-xl">
          Everything you need to build amazing data pipelines with AI
        </p>
      </div>

      {/* Quick Links */}
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 pt-12 md:grid-cols-2">
        <Card>
          <CardHeader>
            <BookOpen className="h-10 w-10 text-brand" />
            <CardTitle>Getting Started</CardTitle>
            <CardDescription>
              Learn the basics and get your first pipeline running
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Installation & setup</li>
              <li>• Your first pipeline</li>
              <li>• Natural language prompts</li>
              <li>• Connecting data sources</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Code className="h-10 w-10 text-brand" />
            <CardTitle>API Reference</CardTitle>
            <CardDescription>
              Complete API documentation and examples
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Authentication</li>
              <li>• Jobs & Runs</li>
              <li>• Webhooks & Events</li>
              <li>• SDKs & Libraries</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Zap className="h-10 w-10 text-brand" />
            <CardTitle>Guides & Tutorials</CardTitle>
            <CardDescription>
              Step-by-step guides for common use cases
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Building ETL pipelines</li>
              <li>• Data quality checks</li>
              <li>• Environment promotion</li>
              <li>• Backfill strategies</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Database className="h-10 w-10 text-brand" />
            <CardTitle>Integrations</CardTitle>
            <CardDescription>
              Connect to your existing data stack
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>• Database connectors</li>
              <li>• Cloud providers</li>
              <li>• Orchestration tools</li>
              <li>• BI platforms</li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Note */}
      <div className="mx-auto mt-12 max-w-[750px] text-center text-sm text-muted-foreground">
        <p>Full documentation coming soon. For now, check out the API docs at <code className="rounded bg-muted px-1 py-0.5">http://localhost:8000/docs</code></p>
      </div>
    </div>
  )
}

