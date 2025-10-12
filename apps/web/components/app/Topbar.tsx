'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Search, Shield, ChevronDown, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'

export function Topbar() {
  const [safeModeEnabled, setSafeModeEnabled] = React.useState(true)
  const [currentProject, setCurrentProject] = React.useState('demo-project')
  const { theme, setTheme } = useTheme()

  return (
    <div className="flex h-14 items-center justify-between border-b bg-background px-6">
      {/* Left: Project Selector */}
      <div className="flex items-center gap-4">
        <Button variant="outline" className="gap-2">
          <span className="font-medium">Acme Corp / Demo Project</span>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </div>

      {/* Center: Search */}
      <div className="flex-1 max-w-md mx-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input 
            placeholder="Search jobs, runs, credentials..." 
            className="pl-9"
          />
        </div>
      </div>

      {/* Right: Safe Mode, Theme, User */}
      <div className="flex items-center gap-3">
        {/* Safe Mode Toggle */}
        <Button
          variant={safeModeEnabled ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSafeModeEnabled(!safeModeEnabled)}
          className="gap-2"
        >
          <Shield className="h-4 w-4" />
          Safe Mode
          {safeModeEnabled && (
            <Badge variant="success" className="ml-1 px-1.5 py-0 text-xs">ON</Badge>
          )}
        </Button>

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </div>
    </div>
  )
}

