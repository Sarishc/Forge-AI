import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Check } from 'lucide-react'

const tiers = [
  {
    name: 'Growth',
    price: 'Custom',
    description: 'For growing data teams',
    features: [
      'Natural language pipeline generation',
      'Up to 10 pipelines',
      'Basic observability',
      'Email support',
      'Community access',
      'Monthly data quality checks',
    ],
    cta: 'Contact Sales',
    highlighted: false,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    description: 'For large-scale data operations',
    features: [
      'Everything in Growth',
      'Unlimited pipelines',
      'Advanced observability & lineage',
      'Priority support & Slack channel',
      'Custom integrations',
      'SLA guarantees',
      'Dedicated success manager',
      'SSO & RBAC',
      'On-premise deployment',
    ],
    cta: 'Contact Sales',
    highlighted: true,
  },
]

export default function PricingPage() {
  return (
    <div className="container py-8 md:py-12">
      <div className="mx-auto flex max-w-[980px] flex-col items-center gap-4">
        <Badge variant="outline">Pricing</Badge>
        <h1 className="text-4xl font-bold leading-tight tracking-tighter md:text-6xl lg:text-7xl text-center">
          Simple, transparent <span className="text-brand">pricing</span>
        </h1>
        <p className="max-w-[750px] text-center text-lg text-muted-foreground sm:text-xl">
          Choose the plan that's right for your team
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 pt-12 md:grid-cols-2">
        {tiers.map((tier) => (
          <Card
            key={tier.name}
            className={tier.highlighted ? 'border-brand shadow-lg' : ''}
          >
            <CardHeader>
              {tier.highlighted && (
                <Badge className="w-fit mb-2">Most Popular</Badge>
              )}
              <CardTitle className="text-2xl">{tier.name}</CardTitle>
              <CardDescription>{tier.description}</CardDescription>
              <div className="mt-4">
                <span className="text-4xl font-bold">{tier.price}</span>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <Check className="h-5 w-5 flex-shrink-0 text-brand" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Button
                className="w-full"
                variant={tier.highlighted ? 'default' : 'outline'}
                size="lg"
              >
                {tier.cta}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* FAQ Section */}
      <div className="mx-auto mt-12 max-w-[980px]">
        <h2 className="mb-8 text-center text-3xl font-bold">Frequently Asked Questions</h2>
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">What's included in the free trial?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Contact us to discuss a custom trial for your team. We'll work with you to understand your needs and set up a trial that makes sense.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Can I change plans later?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Yes, you can upgrade or downgrade your plan at any time. Changes will be reflected in your next billing cycle.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Do you offer on-premise deployment?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Yes, Enterprise customers can deploy FORGE AI on-premise or in their own cloud environment.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

