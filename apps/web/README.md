# FORGE AI - Production Web UI

A modern, production-ready web interface for FORGE AI built with Next.js 14, TypeScript, and Tailwind CSS.

## 🚀 Quick Start

```bash
# Install dependencies
cd apps/web
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Run tests
pnpm test

# Type check
pnpm typecheck
```

Access the app at **http://localhost:3000**

## 📁 Project Structure

```
apps/web/
├── app/
│   ├── (marketing)/          # Public marketing pages
│   │   ├── page.tsx          # Landing page
│   │   ├── connectors/       # Connectors grid
│   │   ├── customers/        # Case studies
│   │   ├── pricing/          # Pricing tiers
│   │   └── docs/             # Documentation
│   ├── (app)/                # Authenticated app pages
│   │   ├── dashboard/        # Overview dashboard
│   │   ├── jobs/             # Jobs list & detail
│   │   ├── approvals/        # Approval inbox
│   │   ├── credentials/      # Connection manager
│   │   ├── projects/         # Project switcher
│   │   ├── lineage/          # Data lineage graph
│   │   └── settings/         # Settings & policies
│   ├── api/                  # API routes & WebSocket proxy
│   └── login/                # Authentication
├── components/
│   ├── marketing/            # Marketing components
│   ├── app/                  # App components
│   └── ui/                   # Base UI components (shadcn/ui)
├── lib/
│   ├── api.ts                # REST client with auth
│   ├── ws.ts                 # WebSocket client
│   ├── schemas.ts            # Zod validation schemas
│   └── utils.ts              # Utility functions
├── public/                   # Static assets
└── tests/                    # Playwright tests
```

## 🎨 Design System

### Colors (CSS Variables)
- `--brand`: Primary brand color (blue)
- `--success`: Success states (green)
- `--warning`: Warning states (yellow)
- `--error`: Error states (red)
- `--muted`: Muted text/borders
- `--foreground`: Main text color
- `--background`: Background color

### Typography
- Font: Inter (system fallback)
- Sizes: Scaled from `text-sm` to `text-6xl`
- Headlines: Bold, condensed

### Components
Built using Radix UI primitives + Tailwind CSS:
- Button, Badge, Card, Dialog
- Tabs, Select, Switch
- Table, Toast notifications
- Code block with syntax highlighting
- Diff viewer (side-by-side & inline)

## 🔌 Backend Integration

### Environment Variables

```bash
# .env.local
NEXT_PUBLIC_FORGE_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000/api/events
```

### API Client Usage

```typescript
import { api } from '@/lib/api'

// Fetch jobs
const jobs = await api.getJobs()

// Create job
const job = await api.createJob({
  name: 'My Pipeline',
  type: 'PIPELINE_CREATE_OR_EDIT',
  prompt: 'Extract data from MySQL...'
})
```

### WebSocket Usage

```typescript
import { wsClient } from '@/lib/ws'

// Connect
wsClient?.connect()

// Subscribe to events
wsClient?.on('job.updated', (event) => {
  console.log('Job updated:', event.payload)
})

// Subscribe to specific topics
wsClient?.subscribe(['job:123', 'run:456'])
```

## 🧪 Testing

```bash
# Run Playwright tests
pnpm test

# Run with UI
pnpm test:ui

# Run specific test
pnpm test tests/basic.spec.ts
```

### Test Coverage
- Landing page loads
- Login flow
- Jobs list & creation
- Job console panels
- Approval flow
- Credentials management

## 🐳 Docker

```bash
# Build image
docker build -t forge-web .

# Run container
docker run -p 3000:3000 forge-web

# Or use docker-compose
docker-compose up web
```

## 📦 Adding New Features

### Add a New Page

```bash
# Create page file
apps/web/app/(app)/my-page/page.tsx
```

```typescript
export default function MyPage() {
  return <div>My New Page</div>
}
```

### Add a New Component

```bash
# Create component
apps/web/components/app/MyComponent.tsx
```

```typescript
export function MyComponent() {
  return <div>My Component</div>
}
```

### Add a New Connector

```typescript
// In connectors/page.tsx
const connectors = [
  {
    id: 'my-connector',
    name: 'My Connector',
    icon: '🔗',
    description: 'Connect to my service',
    category: 'database',
  },
  // ... existing connectors
]
```

## 🎯 Key Features

### Marketing Site
- ✅ Hero with email capture & CTA
- ✅ Product screenshot mock
- ✅ Connectors grid (9+ integrations)
- ✅ Customer case studies
- ✅ Pricing tiers
- ✅ Footer with links

### App Shell
- ✅ Sidebar navigation
- ✅ Topbar with project selector
- ✅ User menu
- ✅ Safe Mode toggle
- ✅ Search functionality
- ✅ Theme switcher (light/dark)

### Jobs
- ✅ List view with filters
- ✅ Create job with natural language
- ✅ Job console with Chat/Diffs/Code panels
- ✅ Explorer panel (artifacts tree)
- ✅ Logs stream (WebSocket)
- ✅ Safe Mode banner
- ✅ Approval workflow

### Approvals
- ✅ Inbox with pending approvals
- ✅ Risk level badges
- ✅ Detailed modal with SQL/code preview
- ✅ Approve/Reject actions
- ✅ Impact estimation

### Credentials
- ✅ List connections
- ✅ Add/Edit forms with validation
- ✅ Test connection
- ✅ Multiple connector types

### Projects
- ✅ Project grid
- ✅ Create project modal
- ✅ Context switching

### Lineage
- ✅ Interactive graph (force-directed)
- ✅ Node hover tooltips
- ✅ Click to navigate

### Settings
- ✅ Policy editor (Safe Mode categories)
- ✅ Notification targets
- ✅ Theme toggle
- ✅ Profile management

## 🔒 Authentication

Currently uses mock authentication. To integrate with real auth:

```typescript
// lib/api.ts
async login(email: string, password: string) {
  const { data } = await this.client.post('/v1/auth/login', { 
    email, 
    password 
  })
  localStorage.setItem('forge_token', data.token)
  return data
}
```

## 📊 Mock Data

Mock API responses are provided in `app/api/` route handlers:
- `/api/jobs` - Seeded jobs
- `/api/runs` - Run details with plan/diff
- `/api/approvals` - Pending approvals
- `/api/credentials` - Sample connections
- `/api/events` - WebSocket event stream

## 🚢 Deployment

### Vercel
```bash
vercel deploy
```

### Docker
```bash
docker build -t forge-web .
docker push registry.example.com/forge-web:latest
```

### Kubernetes
```bash
kubectl apply -f k8s/web-deployment.yaml
```

## 🤝 Contributing

1. Create a feature branch
2. Make changes
3. Run tests: `pnpm test`
4. Submit PR

## 📝 License

Proprietary - FORGE AI

## 🆘 Support

- Docs: http://localhost:3000/docs
- API Docs: http://localhost:8000/docs
- Issues: Create a GitHub issue

---

Built with ❤️ by the FORGE AI team

