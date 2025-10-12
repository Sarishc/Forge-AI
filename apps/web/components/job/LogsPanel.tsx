'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Pause, Play, Download, Trash2 } from 'lucide-react'

interface LogEntry {
  timestamp: string
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'
  message: string
}

const mockLogs: LogEntry[] = [
  { timestamp: '2024-10-11 10:30:15', level: 'INFO', message: 'Job execution started' },
  { timestamp: '2024-10-11 10:30:16', level: 'INFO', message: 'Connecting to MySQL database demo_db' },
  { timestamp: '2024-10-11 10:30:17', level: 'INFO', message: 'Connection established successfully' },
  { timestamp: '2024-10-11 10:30:18', level: 'INFO', message: 'Executing extract query' },
  { timestamp: '2024-10-11 10:30:19', level: 'INFO', message: 'Extracted 5 rows from users table' },
  { timestamp: '2024-10-11 10:30:20', level: 'INFO', message: 'Starting transformation: email domain extraction' },
  { timestamp: '2024-10-11 10:30:21', level: 'INFO', message: 'Transformation complete: 1 unique domain found' },
  { timestamp: '2024-10-11 10:30:22', level: 'INFO', message: 'Connecting to PostgreSQL database forge_ai' },
  { timestamp: '2024-10-11 10:30:23', level: 'INFO', message: 'Connection established successfully' },
  { timestamp: '2024-10-11 10:30:24', level: 'WARN', message: 'Target table email_domain_stats does not exist, creating...' },
  { timestamp: '2024-10-11 10:30:25', level: 'INFO', message: 'Table created successfully' },
  { timestamp: '2024-10-11 10:30:26', level: 'INFO', message: 'Loading 1 row into email_domain_stats' },
  { timestamp: '2024-10-11 10:30:27', level: 'INFO', message: 'Load complete: 1 row inserted' },
  { timestamp: '2024-10-11 10:30:28', level: 'INFO', message: 'Pipeline execution completed successfully' },
]

interface LogsPanelProps {
  jobId: string
}

export function LogsPanel({ jobId }: LogsPanelProps) {
  const [logs, setLogs] = useState<LogEntry[]>(mockLogs)
  const [isPaused, setIsPaused] = useState(false)
  const [autoScroll, setAutoScroll] = useState(true)
  const logsEndRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (autoScroll && logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [logs, autoScroll])

  const handleScroll = () => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50
      setAutoScroll(isAtBottom)
    }
  }

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'ERROR':
        return 'text-destructive'
      case 'WARN':
        return 'text-warning'
      case 'INFO':
        return 'text-blue-500'
      case 'DEBUG':
        return 'text-muted-foreground'
      default:
        return 'text-foreground'
    }
  }

  const getLevelBg = (level: string) => {
    switch (level) {
      case 'ERROR':
        return 'bg-destructive/10'
      case 'WARN':
        return 'bg-warning/10'
      case 'INFO':
        return 'bg-blue-500/10'
      case 'DEBUG':
        return 'bg-muted'
      default:
        return 'bg-background'
    }
  }

  const downloadLogs = () => {
    const logText = logs
      .map((log) => `[${log.timestamp}] ${log.level}: ${log.message}`)
      .join('\n')
    const blob = new Blob([logText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `job-${jobId}-logs.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Controls */}
      <div className="border-b p-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPaused(!isPaused)}
          >
            {isPaused ? (
              <>
                <Play className="mr-2 h-3 w-3" />
                Resume
              </>
            ) : (
              <>
                <Pause className="mr-2 h-3 w-3" />
                Pause
              </>
            )}
          </Button>
          <Badge variant="outline">{logs.length} entries</Badge>
          {!autoScroll && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAutoScroll(true)
                logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              Jump to bottom
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={downloadLogs}>
            <Download className="mr-2 h-3 w-3" />
            Download
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLogs([])}
          >
            <Trash2 className="mr-2 h-3 w-3" />
            Clear
          </Button>
        </div>
      </div>

      {/* Logs */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto font-mono text-xs p-4 bg-muted/30"
        onScroll={handleScroll}
      >
        {logs.map((log, index) => (
          <div
            key={index}
            className={`flex gap-3 py-1 px-2 rounded ${getLevelBg(log.level)}`}
          >
            <span className="text-muted-foreground whitespace-nowrap">
              {log.timestamp}
            </span>
            <span className={`font-semibold w-14 ${getLevelColor(log.level)}`}>
              [{log.level}]
            </span>
            <span className="flex-1">{log.message}</span>
          </div>
        ))}
        <div ref={logsEndRef} />
      </div>
    </div>
  )
}

