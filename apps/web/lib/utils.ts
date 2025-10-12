import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`
  }
  return `${seconds}s`
}

export function truncate(str: string, length: number): string {
  return str.length > length ? `${str.slice(0, length)}...` : str
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    completed: 'text-success',
    running: 'text-warning',
    failed: 'text-error',
    pending: 'text-muted-foreground',
    approved: 'text-success',
    rejected: 'text-error',
  }
  return colors[status.toLowerCase()] || 'text-muted-foreground'
}

export function getStatusBadgeVariant(status: string): 'default' | 'success' | 'warning' | 'destructive' | 'secondary' {
  const variants: Record<string, any> = {
    completed: 'success',
    running: 'warning',
    failed: 'destructive',
    pending: 'secondary',
    approved: 'success',
    rejected: 'destructive',
  }
  return variants[status.toLowerCase()] || 'default'
}

