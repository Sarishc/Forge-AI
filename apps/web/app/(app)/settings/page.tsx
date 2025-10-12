'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { User, Bell, Shield, Palette, Key, Zap } from 'lucide-react'

export default function SettingsPage() {
  const [safeModeEnabled, setSafeModeEnabled] = useState(true)
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [slackNotifications, setSlackNotifications] = useState(false)

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b bg-background p-6">
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground">Manage your account and application preferences</p>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList>
            <TabsTrigger value="profile" className="gap-2">
              <User className="h-4 w-4" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2">
              <Bell className="h-4 w-4" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="security" className="gap-2">
              <Shield className="h-4 w-4" />
              Security
            </TabsTrigger>
            <TabsTrigger value="appearance" className="gap-2">
              <Palette className="h-4 w-4" />
              Appearance
            </TabsTrigger>
            <TabsTrigger value="api" className="gap-2">
              <Key className="h-4 w-4" />
              API Keys
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Update your personal information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Full Name</label>
                  <Input defaultValue="Admin User" />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Email</label>
                  <Input defaultValue="admin@acme.test" disabled />
                  <p className="text-xs text-muted-foreground">
                    Email cannot be changed
                  </p>
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Role</label>
                  <Input defaultValue="Owner" disabled />
                </div>
                <Button>Save Changes</Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tenant Information</CardTitle>
                <CardDescription>Your organization details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Organization Name</label>
                  <Input defaultValue="Acme Corporation" />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Slug</label>
                  <Input defaultValue="acme-corp" disabled />
                </div>
                <Button>Update Organization</Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Email Notifications</CardTitle>
                <CardDescription>Manage email notification preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Pipeline Failures</div>
                    <div className="text-sm text-muted-foreground">
                      Get notified when a pipeline fails
                    </div>
                  </div>
                  <Button
                    variant={emailNotifications ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setEmailNotifications(!emailNotifications)}
                  >
                    {emailNotifications ? 'Enabled' : 'Disabled'}
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Approval Requests</div>
                    <div className="text-sm text-muted-foreground">
                      Get notified when approval is required
                    </div>
                  </div>
                  <Button variant="default" size="sm">
                    Enabled
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Weekly Reports</div>
                    <div className="text-sm text-muted-foreground">
                      Receive weekly pipeline performance reports
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    Disabled
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Slack Notifications</CardTitle>
                <CardDescription>Configure Slack integration</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Slack Integration</div>
                    <div className="text-sm text-muted-foreground">
                      {slackNotifications
                        ? 'Connected to #data-pipelines'
                        : 'Not connected'}
                    </div>
                  </div>
                  <Button
                    variant={slackNotifications ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSlackNotifications(!slackNotifications)}
                  >
                    {slackNotifications ? 'Connected' : 'Connect Slack'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Safe Mode</CardTitle>
                <CardDescription>
                  Require approval for high-risk operations
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Shield className="h-5 w-5 text-primary" />
                    <div>
                      <div className="font-medium">Safe Mode Protection</div>
                      <div className="text-sm text-muted-foreground">
                        Requires approval for production changes
                      </div>
                    </div>
                  </div>
                  <Button
                    variant={safeModeEnabled ? 'default' : 'outline'}
                    onClick={() => setSafeModeEnabled(!safeModeEnabled)}
                  >
                    {safeModeEnabled ? 'Enabled' : 'Disabled'}
                  </Button>
                </div>
                {safeModeEnabled && (
                  <div className="rounded-lg bg-muted p-4">
                    <div className="text-sm space-y-2">
                      <div className="font-medium">Safe Mode is active:</div>
                      <ul className="list-disc list-inside text-muted-foreground space-y-1">
                        <li>Schema changes require approval</li>
                        <li>Production data modifications require approval</li>
                        <li>High-risk operations are flagged</li>
                      </ul>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Password</CardTitle>
                <CardDescription>Change your account password</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Current Password</label>
                  <Input type="password" />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">New Password</label>
                  <Input type="password" />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Confirm New Password</label>
                  <Input type="password" />
                </div>
                <Button>Update Password</Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Appearance Tab */}
          <TabsContent value="appearance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Theme</CardTitle>
                <CardDescription>Customize the appearance of the application</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <Button variant="outline" className="h-20 flex-col gap-2">
                    <div className="h-8 w-8 rounded-full bg-white border-2" />
                    <span className="text-xs">Light</span>
                  </Button>
                  <Button variant="default" className="h-20 flex-col gap-2">
                    <div className="h-8 w-8 rounded-full bg-gray-900 border-2" />
                    <span className="text-xs">Dark</span>
                  </Button>
                  <Button variant="outline" className="h-20 flex-col gap-2">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-white to-gray-900 border-2" />
                    <span className="text-xs">Auto</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* API Keys Tab */}
          <TabsContent value="api" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>API Keys</CardTitle>
                <CardDescription>
                  Manage API keys for programmatic access
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium font-mono text-sm">
                        forge_•••••••••••••••••••••••••••5a2b
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Created Oct 1, 2024 • Last used 2 hours ago
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      Revoke
                    </Button>
                  </div>
                </div>
                <Button>
                  <Key className="mr-2 h-4 w-4" />
                  Generate New Key
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Webhooks</CardTitle>
                <CardDescription>Configure webhook endpoints</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground mb-4">
                  No webhooks configured
                </div>
                <Button variant="outline">
                  <Zap className="mr-2 h-4 w-4" />
                  Add Webhook
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
