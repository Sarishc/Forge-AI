'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, FolderKanban, Users, Briefcase, Settings, Search } from 'lucide-react'
import Link from 'next/link'

interface Project {
  id: string
  name: string
  description: string
  jobCount: number
  memberCount: number
  credentialCount: number
  status: 'Active' | 'Archived'
  createdAt: string
  updatedAt: string
}

const projects: Project[] = [
  {
    id: 'demo-project',
    name: 'Demo Project',
    description: 'Sample project for demonstration and testing',
    jobCount: 12,
    memberCount: 3,
    credentialCount: 5,
    status: 'Active',
    createdAt: '2024-09-01',
    updatedAt: '2024-10-11',
  },
  {
    id: 'production-etl',
    name: 'Production ETL',
    description: 'Production data pipelines for customer analytics',
    jobCount: 45,
    memberCount: 8,
    credentialCount: 12,
    status: 'Active',
    createdAt: '2024-08-15',
    updatedAt: '2024-10-10',
  },
  {
    id: 'data-migration',
    name: 'Data Migration 2024',
    description: 'Legacy system migration to modern data warehouse',
    jobCount: 8,
    memberCount: 5,
    credentialCount: 6,
    status: 'Active',
    createdAt: '2024-07-01',
    updatedAt: '2024-09-30',
  },
  {
    id: 'sandbox',
    name: 'Sandbox',
    description: 'Experimental pipelines and testing environment',
    jobCount: 3,
    memberCount: 2,
    credentialCount: 2,
    status: 'Archived',
    createdAt: '2024-06-01',
    updatedAt: '2024-08-15',
  },
]

export default function ProjectsPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
  })

  const filteredProjects = projects.filter((project) =>
    project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    project.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleCreate = () => {
    console.log('Creating project:', newProject)
    setIsCreateDialogOpen(false)
    // Here you would call the API
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b bg-background p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Projects</h1>
            <p className="text-muted-foreground">
              Organize your pipelines and credentials into projects
            </p>
          </div>
          <Button size="lg" onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New Project
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search projects..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <Link key={project.id} href={`/projects/${project.id}`}>
              <Card className="h-full hover:border-primary transition-colors cursor-pointer">
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <FolderKanban className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{project.name}</CardTitle>
                      </div>
                    </div>
                    <Badge
                      variant={project.status === 'Active' ? 'default' : 'outline'}
                    >
                      {project.status}
                    </Badge>
                  </div>
                  <CardDescription className="line-clamp-2">
                    {project.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-2xl font-bold">
                        <Briefcase className="h-5 w-5 text-muted-foreground" />
                        {project.jobCount}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">Jobs</div>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-2xl font-bold">
                        <Users className="h-5 w-5 text-muted-foreground" />
                        {project.memberCount}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">Members</div>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-2xl font-bold">
                        {project.credentialCount}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">Credentials</div>
                    </div>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground pt-4 border-t">
                    <span>Created {project.createdAt}</span>
                    <span>Updated {project.updatedAt}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {filteredProjects.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No projects found matching your search.</p>
          </div>
        )}
      </div>

      {/* Create Project Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
            <DialogDescription>
              Create a new project to organize your pipelines and credentials
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Project Name</label>
              <Input
                placeholder="My Project"
                value={newProject.name}
                onChange={(e) =>
                  setNewProject({ ...newProject, name: e.target.value })
                }
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Description</label>
              <Input
                placeholder="Describe your project..."
                value={newProject.description}
                onChange={(e) =>
                  setNewProject({ ...newProject, description: e.target.value })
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
              Create Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

