'use client'

import { useState } from 'react'
import { ChevronRight, ChevronDown, FileCode, Folder, Database, Table } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface TreeNode {
  id: string
  name: string
  type: 'folder' | 'file' | 'database' | 'table'
  children?: TreeNode[]
}

const explorerTree: TreeNode[] = [
  {
    id: 'artifacts',
    name: 'Artifacts',
    type: 'folder',
    children: [
      { id: 'pipeline-yaml', name: 'pipeline.yaml', type: 'file' },
      { id: 'extract-sql', name: 'extract.sql', type: 'file' },
      { id: 'transform-sql', name: 'transform.sql', type: 'file' },
      { id: 'load-sql', name: 'load.sql', type: 'file' },
    ],
  },
  {
    id: 'sources',
    name: 'Data Sources',
    type: 'folder',
    children: [
      {
        id: 'mysql-demo',
        name: 'MySQL (demo_db)',
        type: 'database',
        children: [
          { id: 'users-table', name: 'users', type: 'table' },
        ],
      },
    ],
  },
  {
    id: 'targets',
    name: 'Data Targets',
    type: 'folder',
    children: [
      {
        id: 'postgres-forge',
        name: 'PostgreSQL (forge_ai)',
        type: 'database',
        children: [
          { id: 'stats-table', name: 'email_domain_stats', type: 'table' },
        ],
      },
    ],
  },
]

function TreeItem({ node, level = 0 }: { node: TreeNode; level?: number }) {
  const [isOpen, setIsOpen] = useState(level === 0)
  const hasChildren = node.children && node.children.length > 0

  const getIcon = () => {
    switch (node.type) {
      case 'folder':
        return <Folder className="h-4 w-4 text-muted-foreground" />
      case 'file':
        return <FileCode className="h-4 w-4 text-blue-500" />
      case 'database':
        return <Database className="h-4 w-4 text-purple-500" />
      case 'table':
        return <Table className="h-4 w-4 text-green-500" />
    }
  }

  return (
    <div>
      <Button
        variant="ghost"
        className="w-full justify-start px-2 py-1 h-auto font-normal hover:bg-accent"
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={() => hasChildren && setIsOpen(!isOpen)}
      >
        {hasChildren && (
          <span className="mr-1">
            {isOpen ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
          </span>
        )}
        {!hasChildren && <span className="mr-1 w-3" />}
        <span className="mr-2">{getIcon()}</span>
        <span className="text-sm truncate">{node.name}</span>
      </Button>
      {hasChildren && isOpen && (
        <div>
          {node.children!.map((child) => (
            <TreeItem key={child.id} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  )
}

interface ExplorerPanelProps {
  jobId: string
}

export function ExplorerPanel({ jobId }: ExplorerPanelProps) {
  return (
    <div className="h-full flex flex-col">
      <div className="border-b p-3">
        <h3 className="text-sm font-semibold">Explorer</h3>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {explorerTree.map((node) => (
          <TreeItem key={node.id} node={node} />
        ))}
      </div>
    </div>
  )
}

