import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowRight, Sparkles, Shield, Zap, GitBranch, Database, BarChart } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="container flex flex-col items-center gap-4 pb-8 pt-6 md:py-10">
        <div className="flex max-w-[980px] flex-col items-center gap-2 text-center">
          <h1 className="text-4xl font-bold leading-tight tracking-tighter md:text-6xl lg:text-7xl lg:leading-[1.1]">
            The AI Data Engineer <br className="hidden sm:inline" />
            <span className="text-brand">that helps you grow faster</span>
          </h1>
          <p className="max-w-[750px] text-lg text-muted-foreground sm:text-xl">
            AI Data Engineers that build, maintain and scale your data pipelines so you can focus on growth not your backlog
          </p>
        </div>

        {/* Email Capture */}
        <div className="flex w-full max-w-sm items-center space-x-2">
          <Input type="email" placeholder="Enter your work email" />
          <Button type="submit">
            Book a Demo
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>

        {/* Product Screenshot Mock */}
        <div className="mt-8 w-full max-w-5xl">
          <div className="relative aspect-video overflow-hidden rounded-lg border bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-pink-500/10 p-8">
            <div className="flex h-full flex-col gap-4">
              <div className="flex items-center gap-2 rounded-md border bg-background/80 p-2">
                <div className="flex h-8 w-8 items-center justify-center rounded bg-brand/10">
                  <Sparkles className="h-4 w-4 text-brand" />
                </div>
                <div className="text-sm">
                  <div className="font-medium">My name is Ardent. What would you like me to do?</div>
                  <div className="text-muted-foreground">Chat | Diffs | Code | Logs</div>
                </div>
              </div>
              <div className="flex flex-1 gap-4">
                <div className="flex-1 rounded-md border bg-background/80 p-4">
                  <div className="mb-2 text-xs font-medium text-muted-foreground">Explorer</div>
                  <div className="space-y-2">
                    {['Jobs', 'Pipelines', 'Credentials'].map((item) => (
                      <div key={item} className="text-sm">{item}</div>
                    ))}
                  </div>
                </div>
                <div className="flex-[2] rounded-md border bg-background/80 p-4">
                  <div className="mb-2 text-xs font-medium text-muted-foreground">Chat</div>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div>Extract data from MySQL...</div>
                    <div>Calculate revenue by category...</div>
                    <div>Load results into PostgreSQL...</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Features */}
      <section className="container py-8 md:py-12">
        <div className="mx-auto flex max-w-[980px] flex-col items-center gap-4">
          <h2 className="text-3xl font-bold leading-[1.1] sm:text-3xl md:text-5xl">
            Connect Your Data Stack
          </h2>
          <p className="max-w-[750px] text-center text-lg text-muted-foreground">
            Seamlessly connect to any data stack. Deploy complex tasks from single tools to your entire data stack.
          </p>
        </div>
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 pt-8 md:grid-cols-3">
          <Card>
            <CardHeader>
              <Database className="h-10 w-10 text-brand" />
              <CardTitle>Natural Language Pipelines</CardTitle>
              <CardDescription>
                Transform plain English into executable ELT pipelines
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <Sparkles className="h-10 w-10 text-brand" />
              <CardTitle>AI SQL Assistant</CardTitle>
              <CardDescription>
                Get real-time suggestions and auto-fix errors
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <GitBranch className="h-10 w-10 text-brand" />
              <CardTitle>Environment Promotion</CardTitle>
              <CardDescription>
                Deploy pipelines from dev → staging → prod
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <Zap className="h-10 w-10 text-brand" />
              <CardTitle>Conversational Insights</CardTitle>
              <CardDescription>
                Query your data in natural language
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <BarChart className="h-10 w-10 text-brand" />
              <CardTitle>Full Observability</CardTitle>
              <CardDescription>
                Lineage, metrics, traces, and audit logs
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <Shield className="h-10 w-10 text-brand" />
              <CardTitle>Enterprise Ready</CardTitle>
              <CardDescription>
                Multi-tenant, RBAC, SSO, and compliance
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* Connectors Preview */}
      <section className="container py-8 md:py-12">
        <div className="mx-auto flex max-w-[980px] flex-col items-center gap-4 text-center">
          <h2 className="text-3xl font-bold leading-[1.1] sm:text-3xl md:text-5xl">
            Trusted by Leading Data Teams
          </h2>
          <p className="max-w-[750px] text-lg text-muted-foreground">
            Customer wins and Technical deep dives
          </p>
          <Link href="/customers">
            <Button variant="outline" size="lg">
              View Case Studies
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container py-8 md:py-12">
        <div className="mx-auto flex max-w-[980px] flex-col items-center gap-4 rounded-lg bg-brand/10 p-8 text-center md:p-12">
          <h2 className="text-3xl font-bold leading-[1.1] sm:text-3xl md:text-4xl">
            Ready to Start Winning?
          </h2>
          <p className="max-w-[750px] text-lg text-muted-foreground">
            We'll help you ship a mission critical fix or new pipeline in under a week
          </p>
          <div className="flex gap-4">
            <Link href="/login">
              <Button size="lg">
                Book a Demo
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/connectors">
              <Button variant="outline" size="lg">
                View Connectors
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

