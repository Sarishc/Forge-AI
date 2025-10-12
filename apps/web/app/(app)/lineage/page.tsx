'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Search, ZoomIn, ZoomOut, Maximize2, Filter } from 'lucide-react'

// Mock lineage data
const lineageNodes = [
  { id: 'source-mysql', label: 'MySQL\ndemo_db.users', type: 'source', x: 100, y: 200 },
  { id: 'transform-1', label: 'Extract\nEmail Domains', type: 'transform', x: 300, y: 200 },
  { id: 'transform-2', label: 'Aggregate\nStatistics', type: 'transform', x: 500, y: 200 },
  { id: 'target-pg', label: 'PostgreSQL\nemail_domain_stats', type: 'target', x: 700, y: 200 },
]

const lineageEdges = [
  { from: 'source-mysql', to: 'transform-1' },
  { from: 'transform-1', to: 'transform-2' },
  { from: 'transform-2', to: 'target-pg' },
]

export default function LineagePage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [zoom, setZoom] = useState(1)
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.scale(zoom, zoom)

    // Draw edges
    ctx.strokeStyle = '#6366f1'
    ctx.lineWidth = 2
    lineageEdges.forEach((edge) => {
      const fromNode = lineageNodes.find((n) => n.id === edge.from)
      const toNode = lineageNodes.find((n) => n.id === edge.to)
      if (fromNode && toNode) {
        ctx.beginPath()
        ctx.moveTo(fromNode.x + 80, fromNode.y + 30)
        ctx.lineTo(toNode.x, toNode.y + 30)
        ctx.stroke()

        // Draw arrow
        const angle = Math.atan2(
          toNode.y - fromNode.y,
          toNode.x - fromNode.x - 80
        )
        ctx.beginPath()
        ctx.moveTo(toNode.x, toNode.y + 30)
        ctx.lineTo(
          toNode.x - 10 * Math.cos(angle - Math.PI / 6),
          toNode.y + 30 - 10 * Math.sin(angle - Math.PI / 6)
        )
        ctx.moveTo(toNode.x, toNode.y + 30)
        ctx.lineTo(
          toNode.x - 10 * Math.cos(angle + Math.PI / 6),
          toNode.y + 30 - 10 * Math.sin(angle + Math.PI / 6)
        )
        ctx.stroke()
      }
    })

    // Draw nodes
    lineageNodes.forEach((node) => {
      const isSelected = selectedNode === node.id

      // Node background
      ctx.fillStyle = isSelected ? '#6366f1' : '#ffffff'
      ctx.strokeStyle = isSelected ? '#4f46e5' : '#e5e7eb'
      ctx.lineWidth = isSelected ? 3 : 2
      ctx.beginPath()
      ctx.roundRect(node.x, node.y, 160, 60, 8)
      ctx.fill()
      ctx.stroke()

      // Node label
      ctx.fillStyle = isSelected ? '#ffffff' : '#000000'
      ctx.font = '12px system-ui'
      ctx.textAlign = 'center'
      const lines = node.label.split('\n')
      lines.forEach((line, i) => {
        ctx.fillText(line, node.x + 80, node.y + 25 + i * 16)
      })

      // Node type badge
      let badgeColor = '#10b981'
      if (node.type === 'transform') badgeColor = '#6366f1'
      if (node.type === 'target') badgeColor = '#f59e0b'

      ctx.fillStyle = badgeColor
      ctx.beginPath()
      ctx.arc(node.x + 150, node.y + 10, 6, 0, 2 * Math.PI)
      ctx.fill()
    })

    ctx.restore()
  }, [zoom, selectedNode])

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) / zoom
    const y = (e.clientY - rect.top) / zoom

    // Check if click is on a node
    const clickedNode = lineageNodes.find(
      (node) =>
        x >= node.x &&
        x <= node.x + 160 &&
        y >= node.y &&
        y <= node.y + 60
    )

    setSelectedNode(clickedNode ? clickedNode.id : null)
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b bg-background p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">Data Lineage</h1>
            <p className="text-muted-foreground">
              Visualize data flow and dependencies across your pipelines
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Filter
            </Button>
            <Button variant="outline" size="sm">
              <Maximize2 className="mr-2 h-4 w-4" />
              Fullscreen
            </Button>
          </div>
        </div>

        {/* Search & Controls */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search tables, columns, jobs..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoom(Math.max(0.5, zoom - 0.1))}
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground w-12 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoom(Math.min(2, zoom + 0.1))}
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Graph Canvas */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 relative bg-muted/30">
          <canvas
            ref={canvasRef}
            width={1200}
            height={600}
            className="w-full h-full cursor-pointer"
            onClick={handleCanvasClick}
          />
        </div>

        {/* Details Panel */}
        {selectedNode && (
          <div className="w-80 border-l p-4 bg-background overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Node Details</h3>
            <Card>
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Name</div>
                    <div className="font-mono text-sm">
                      {lineageNodes.find((n) => n.id === selectedNode)?.label}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">Type</div>
                    <Badge>
                      {lineageNodes.find((n) => n.id === selectedNode)?.type}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">
                      Downstream Dependencies
                    </div>
                    <div className="text-sm">
                      {lineageEdges.filter((e) => e.from === selectedNode).length}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">
                      Upstream Dependencies
                    </div>
                    <div className="text-sm">
                      {lineageEdges.filter((e) => e.to === selectedNode).length}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

