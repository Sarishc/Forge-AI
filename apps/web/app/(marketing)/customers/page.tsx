import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowRight } from 'lucide-react'

const caseStudies = [
  {
    id: 'openledger',
    date: 'Aug 24, 2025',
    title: 'Ardent X OpenLedger',
    description: 'An entire migration, backfill and new pipelines in under two weeks',
    bullets: [
      'Migrated legacy data warehouse to Snowflake',
      'Backfilled 3+ years of historical data',
      'Built 15 new real-time pipelines',
    ],
    logo: '🏦',
  },
  {
    id: 'data-engineering',
    date: 'Jul 12, 2025',
    title: 'Data Engineering with AI Agents',
    description: 'The foundations of Data Engineering with AI Agents',
    bullets: [
      'Reduced pipeline development time by 70%',
      'Automated data quality checks',
      'Enabled natural language queries',
    ],
    logo: '🤖',
  },
  {
    id: 'clozers',
    date: 'Jun 5, 2025',
    title: 'Clozers X Ardent',
    description: 'Scaling data pipelines to country scale with AI',
    bullets: [
      'Processed 10M+ records daily',
      'Scaled to 50+ countries',
      'Maintained 99.9% uptime',
    ],
    logo: '🌍',
  },
]

export default function CustomersPage() {
  return (
    <div className="container py-8 md:py-12">
      <div className="mx-auto flex max-w-[980px] flex-col items-center gap-4">
        <Badge variant="outline">Customers</Badge>
        <h1 className="text-4xl font-bold leading-tight tracking-tighter md:text-6xl lg:text-7xl text-center">
          Trusted by <span className="text-brand">Leading Data Teams</span>
        </h1>
        <p className="max-w-[750px] text-center text-lg text-muted-foreground sm:text-xl">
          Customer wins and Technical deep dives
        </p>
      </div>

      {/* Case Studies Grid */}
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 pt-12 md:grid-cols-2 lg:grid-cols-3">
        {caseStudies.map((study) => (
          <Card key={study.id} className="hover:border-brand transition-colors">
            <CardHeader>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-4xl">{study.logo}</span>
                <Badge variant="outline">{study.date}</Badge>
              </div>
              <CardTitle className="text-xl">{study.title}</CardTitle>
              <CardDescription>{study.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {study.bullets.map((bullet, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-brand">•</span>
                    <span className="text-muted-foreground">{bullet}</span>
                  </li>
                ))}
              </ul>
              <Button variant="outline" className="mt-4 w-full">
                Read More
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* CTA Section */}
      <div className="mx-auto mt-12 flex max-w-[980px] flex-col items-center gap-4 rounded-lg bg-brand/10 p-8 text-center md:p-12">
        <h2 className="text-3xl font-bold leading-[1.1]">
          Ready to <span className="text-brand">Start Winning?</span>
        </h2>
        <p className="max-w-[750px] text-lg text-muted-foreground">
          We'll help you ship a mission critical fix or new pipeline in under a week
        </p>
        <Button size="lg">
          Book a Demo
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

