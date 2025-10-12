'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Database, Search, CheckCircle2, XCircle, Edit, Trash2 } from 'lucide-react'

interface Credential {
  id: string
  name: string
  type: 'POSTGRES' | 'MYSQL' | 'MONGODB' | 'SNOWFLAKE' | 'BIGQUERY'
  host: string
  port?: number
  database: string
  status: 'Connected' | 'Disconnected'
  lastTested: string
  createdAt: string
}

const credentials: Credential[] = [
  {
    id: 'cred-1',
    name: 'PostgreSQL Main',
    type: 'POSTGRES',
    host: 'postgres',
    port: 5432,
    database: 'forge_ai',
    status: 'Connected',
    lastTested: '2 minutes ago',
    createdAt: '2024-10-01',
  },
  {
    id: 'cred-2',
    name: 'MySQL Demo DB',
    type: 'MYSQL',
    host: 'mysql',
    port: 3306,
    database: 'demo_db',
    status: 'Connected',
    lastTested: '5 minutes ago',
    createdAt: '2024-10-05',
  },
  {
    id: 'cred-3',
    name: 'MongoDB Atlas',
    type: 'MONGODB',
    host: 'cluster0.mongodb.net',
    port: 27017,
    database: 'production',
    status: 'Disconnected',
    lastTested: '1 day ago',
    createdAt: '2024-09-20',
  },
]

const connectorIcons: Record<string, string> = {
  POSTGRES: '🐘',
  MYSQL: '🐬',
  MONGODB: '🍃',
  SNOWFLAKE: '❄️',
  BIGQUERY: '🔷',
}

export default function CredentialsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [newCredential, setNewCredential] = useState({
    name: '',
    type: 'POSTGRES',
    host: '',
    port: '',
    database: '',
    username: '',
    password: '',
  })

  const filteredCredentials = credentials.filter((cred) =>
    cred.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    cred.type.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleCreate = () => {
    console.log('Creating credential:', newCredential)
    setIsCreateDialogOpen(false)
    // Here you would call the API
  }

  const handleTest = (credId: string) => {
    console.log('Testing connection:', credId)
    // Here you would call the API
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b bg-background p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Credentials</h1>
            <p className="text-muted-foreground">Manage database connections and credentials</p>
          </div>
          <Button size="lg" onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New Credential
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search credentials..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Credentials Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCredentials.map((cred) => (
            <Card key={cred.id} className="hover:border-primary transition-colors">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-4xl">{connectorIcons[cred.type]}</span>
                    <div>
                      <CardTitle className="text-lg">{cred.name}</CardTitle>
                      <Badge variant="outline" className="mt-1">
                        {cred.type}
                      </Badge>
                    </div>
                  </div>
                  <Badge
                    variant={cred.status === 'Connected' ? ('success' as const) : ('destructive' as const)}
                  >
                    {cred.status === 'Connected' ? (
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                    ) : (
                      <XCircle className="mr-1 h-3 w-3" />
                    )}
                    {cred.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm mb-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Host:</span>
                    <span className="font-mono">{cred.host}</span>
                  </div>
                  {cred.port && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Port:</span>
                      <span className="font-mono">{cred.port}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Database:</span>
                    <span className="font-mono">{cred.database}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Last tested:</span>
                    <span>{cred.lastTested}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleTest(cred.id)}
                  >
                    <Database className="mr-2 h-3 w-3" />
                    Test Connection
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Edit className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredCredentials.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No credentials found matching your search.</p>
          </div>
        )}
      </div>

      {/* Create Credential Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Credential</DialogTitle>
            <DialogDescription>
              Add a new database connection credential to your project
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Name</label>
              <Input
                placeholder="My Database"
                value={newCredential.name}
                onChange={(e) =>
                  setNewCredential({ ...newCredential, name: e.target.value })
                }
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Type</label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors"
                value={newCredential.type}
                onChange={(e) =>
                  setNewCredential({ ...newCredential, type: e.target.value })
                }
              >
                <option value="POSTGRES">PostgreSQL</option>
                <option value="MYSQL">MySQL</option>
                <option value="MONGODB">MongoDB</option>
                <option value="SNOWFLAKE">Snowflake</option>
                <option value="BIGQUERY">BigQuery</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Host</label>
                <Input
                  placeholder="localhost"
                  value={newCredential.host}
                  onChange={(e) =>
                    setNewCredential({ ...newCredential, host: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Port</label>
                <Input
                  placeholder="5432"
                  value={newCredential.port}
                  onChange={(e) =>
                    setNewCredential({ ...newCredential, port: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Database</label>
              <Input
                placeholder="my_database"
                value={newCredential.database}
                onChange={(e) =>
                  setNewCredential({ ...newCredential, database: e.target.value })
                }
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Username</label>
              <Input
                placeholder="user"
                value={newCredential.username}
                onChange={(e) =>
                  setNewCredential({ ...newCredential, username: e.target.value })
                }
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Password</label>
              <Input
                type="password"
                placeholder="••••••••"
                value={newCredential.password}
                onChange={(e) =>
                  setNewCredential({ ...newCredential, password: e.target.value })
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Create Credential
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

