export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm">
        <h1 className="text-6xl font-bold text-center mb-8">
          🚀 FORGE v3
        </h1>
        <p className="text-2xl text-center mb-12 text-gray-600">
          AI Data Engineer Platform
        </p>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card title="Natural Language Pipelines" description="Transform plain English into executable ELT pipelines" />
          <Card title="AI SQL Assistant" description="Get real-time suggestions and auto-fix errors" />
          <Card title="Environment Promotion" description="Deploy pipelines from dev → staging → prod" />
          <Card title="Conversational Insights" description="Query your data in natural language" />
          <Card title="Full Observability" description="Lineage, metrics, traces, and audit logs" />
          <Card title="Enterprise Ready" description="Multi-tenant, RBAC, SSO, and compliance" />
        </div>
        <div className="mt-12 text-center">
          <p className="text-gray-500">
            Visit <a href="/docs" className="text-blue-600 hover:underline">API Documentation</a> at http://localhost:8000/docs
          </p>
        </div>
      </div>
    </main>
  )
}

function Card({ title, description }: { title: string; description: string }) {
  return (
    <div className="p-6 border border-gray-200 rounded-lg hover:border-gray-400 transition-colors">
      <h3 className="text-xl font-semibold mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  )
}

