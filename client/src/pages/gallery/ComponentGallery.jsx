import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search, Mail, Lock, Plus, Trash2,
  ChevronRight, Bell, Settings, Users,
  Download, Filter, MoreHorizontal, Info
} from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Badge } from '@/components/ui/Badge';
import { StatusPill } from '@/components/ui/StatusPill';
import { DotLine, DotLineLoop } from '@/components/ui/DotLine';
import { Avatar, AvatarFallback } from '@/components/ui/Avatar';
import { Skeleton, SkeletonText, SkeletonCard, SkeletonChart } from '@/components/ui/Skeleton';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/Tooltip';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/Dialog';
import { Switch } from '@/components/ui/Switch';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Progress } from '@/components/ui/Progress';
import { Separator } from '@/components/ui/Separator';
import { Textarea } from '@/components/ui/Textarea';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

function Section({ title, description, children, id }) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-100px' }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        {description && (
          <p className="text-sm text-[hsl(var(--muted-foreground))] mt-1">{description}</p>
        )}
      </div>
      <div className="space-y-6">
        {children}
      </div>
    </motion.section>
  );
}

function SubSection({ title, children }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-[hsl(var(--foreground-muted))] uppercase tracking-wider">{title}</h3>
      {children}
    </div>
  );
}

function ShowcaseRow({ children, className }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-3', className)}>
      {children}
    </div>
  );
}

const SECTIONS = [
  { id: 'buttons', label: 'Buttons' },
  { id: 'inputs', label: 'Inputs' },
  { id: 'cards', label: 'Cards' },
  { id: 'badges', label: 'Badges' },
  { id: 'status', label: 'Status Pills' },
  { id: 'dotline', label: 'Dot Line' },
  { id: 'avatars', label: 'Avatars' },
  { id: 'dialogs', label: 'Dialogs' },
  { id: 'tabs', label: 'Tabs & Switch' },
  { id: 'progress', label: 'Progress' },
  { id: 'skeletons', label: 'Skeletons' },
  { id: 'tooltips', label: 'Tooltips' },
  { id: 'typography', label: 'Typography' },
  { id: 'colors', label: 'Colors' },
  { id: 'motion', label: 'Motion' },
];

export default function ComponentGallery() {
  const { resolvedTheme, reduceMotion, toggleReduceMotion } = useTheme();
  const [dotLineAhead, setDotLineAhead] = useState(5);
  const [progressValue, setProgressValue] = useState(65);
  const [switchChecked, setSwitchChecked] = useState(false);

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-[hsl(var(--background))]">
        {/* Header */}
        <header className="sticky top-0 z-[var(--z-sticky)] border-b border-[hsl(var(--border))] bg-[hsl(var(--background)/0.8)] backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-[var(--radius-md)] bg-[hsl(var(--primary))] flex items-center justify-center">
                  <span className="text-white font-bold text-sm">Q</span>
                </div>
                <span className="font-bold text-lg">Que</span>
              </div>
              <Separator orientation="vertical" className="h-6" />
              <span className="text-sm text-[hsl(var(--muted-foreground))]">Component Gallery</span>
              <Badge variant="warning">Dev Only</Badge>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="reduce-motion" className="text-xs text-[hsl(var(--muted-foreground))] cursor-pointer">
                  Reduce Motion
                </Label>
                <Switch
                  id="reduce-motion"
                  checked={reduceMotion}
                  onCheckedChange={toggleReduceMotion}
                />
              </div>
              <ThemeToggle />
            </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-8">
          {/* Sidebar Navigation */}
          <nav className="hidden lg:block w-48 shrink-0 sticky top-24 self-start space-y-1">
            {SECTIONS.map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                className="block px-3 py-1.5 text-sm rounded-[var(--radius)] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] hover:bg-[hsl(var(--accent))] transition-colors duration-[var(--duration-fast)]"
              >
                {label}
              </a>
            ))}
          </nav>

          {/* Main Content */}
          <main className="flex-1 space-y-16 min-w-0">
            {/* Hero */}
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight">
                Component Gallery
              </h1>
              <p className="text-lg text-[hsl(var(--muted-foreground))]">
                Every component and state, in {resolvedTheme} mode
                {reduceMotion && ' (reduced motion)'}.
              </p>
            </div>

            {/* Buttons */}
            <Section id="buttons" title="Buttons" description="Primary actions, secondary options, and special states.">
              <SubSection title="Variants">
                <ShowcaseRow>
                  <Button>Primary</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="link">Link</Button>
                  <Button variant="destructive">Destructive</Button>
                  <Button variant="success">Success</Button>
                  <Button variant="warning">Warning</Button>
                </ShowcaseRow>
              </SubSection>

              <SubSection title="Sizes">
                <ShowcaseRow>
                  <Button size="sm">Small</Button>
                  <Button size="default">Default</Button>
                  <Button size="lg">Large</Button>
                  <Button size="xl">Extra Large</Button>
                </ShowcaseRow>
              </SubSection>

              <SubSection title="With Icons">
                <ShowcaseRow>
                  <Button><Plus className="h-4 w-4" /> Create Queue</Button>
                  <Button variant="outline"><Download className="h-4 w-4" /> Export</Button>
                  <Button variant="secondary"><Filter className="h-4 w-4" /> Filter</Button>
                  <Button variant="destructive"><Trash2 className="h-4 w-4" /> Delete</Button>
                </ShowcaseRow>
              </SubSection>

              <SubSection title="Icon Only">
                <ShowcaseRow>
                  <Button size="icon" variant="ghost"><Settings className="h-4 w-4" /></Button>
                  <Button size="icon" variant="outline"><Bell className="h-4 w-4" /></Button>
                  <Button size="icon-sm" variant="ghost"><MoreHorizontal className="h-4 w-4" /></Button>
                  <Button size="icon-lg" variant="outline"><Plus className="h-5 w-5" /></Button>
                </ShowcaseRow>
              </SubSection>

              <SubSection title="States">
                <ShowcaseRow>
                  <Button loading>Saving...</Button>
                  <Button disabled>Disabled</Button>
                  <Button variant="outline" loading>Loading</Button>
                  <Button variant="secondary" disabled>Disabled</Button>
                </ShowcaseRow>
              </SubSection>
            </Section>

            <Separator />

            {/* Inputs */}
            <Section id="inputs" title="Form Controls" description="Text inputs, textareas, labels, and form states.">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl">
                <div className="space-y-2">
                  <Label htmlFor="gallery-email" required>Email</Label>
                  <Input id="gallery-email" type="email" placeholder="you@example.com" icon={Mail} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gallery-password" required>Password</Label>
                  <Input id="gallery-password" type="password" placeholder="••••••••" icon={Lock} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gallery-search">Search</Label>
                  <Input id="gallery-search" placeholder="Search businesses..." icon={Search} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gallery-error">With Error</Label>
                  <Input id="gallery-error" error placeholder="Invalid input" defaultValue="bad@" />
                  <p className="text-xs text-[hsl(var(--destructive))]">Please enter a valid email address</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gallery-disabled">Disabled</Label>
                  <Input id="gallery-disabled" disabled placeholder="Cannot edit" defaultValue="Read only value" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gallery-textarea">Description</Label>
                  <Textarea id="gallery-textarea" placeholder="Tell us about your business..." rows={3} />
                </div>
              </div>
            </Section>

            <Separator />

            {/* Cards */}
            <Section id="cards" title="Cards" description="Container components for grouping content.">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Basic Card</CardTitle>
                    <CardDescription>A simple content container</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">
                      Cards group related information with consistent padding and borders.
                    </p>
                  </CardContent>
                </Card>

                <Card hover>
                  <CardHeader>
                    <CardTitle>Hoverable Card</CardTitle>
                    <CardDescription>Hover me for effect</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">
                      This card lifts 2-4px with shadow growth on hover.
                    </p>
                  </CardContent>
                  <CardFooter>
                    <Button size="sm" variant="ghost">Learn more <ChevronRight className="h-3 w-3" /></Button>
                  </CardFooter>
                </Card>

                <Card className="border-[hsl(var(--primary)/0.3)] bg-[hsl(var(--primary)/0.03)]">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Featured</CardTitle>
                      <Badge variant="que">Que</Badge>
                    </div>
                    <CardDescription>Highlighted card variant</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <DotLineLoop size="sm" />
                  </CardContent>
                </Card>
              </div>
            </Section>

            <Separator />

            {/* Badges */}
            <Section id="badges" title="Badges" description="Labels for categorization, status, and metadata.">
              <SubSection title="Standard Variants">
                <ShowcaseRow>
                  <Badge>Default</Badge>
                  <Badge variant="secondary">Secondary</Badge>
                  <Badge variant="outline">Outline</Badge>
                  <Badge variant="destructive">Destructive</Badge>
                  <Badge variant="success">Success</Badge>
                  <Badge variant="warning">Warning</Badge>
                  <Badge variant="info">Info</Badge>
                </ShowcaseRow>
              </SubSection>

              <SubSection title="Queue Status">
                <ShowcaseRow>
                  <Badge variant="waiting">Waiting</Badge>
                  <Badge variant="called">Called</Badge>
                  <Badge variant="serving">Serving</Badge>
                  <Badge variant="completed">Completed</Badge>
                  <Badge variant="cancelled">Cancelled</Badge>
                  <Badge variant="noshow">No-show</Badge>
                  <Badge variant="skipped">Skipped</Badge>
                </ShowcaseRow>
              </SubSection>

              <SubSection title="Special">
                <ShowcaseRow>
                  <Badge variant="que">Que Registered</Badge>
                  <Badge variant="demo">Demo Data</Badge>
                </ShowcaseRow>
              </SubSection>
            </Section>

            <Separator />

            {/* Status Pills */}
            <Section id="status" title="Status Pills" description="Animated status indicators with color-coded dots.">
              <SubSection title="Ticket Statuses">
                <ShowcaseRow>
                  <StatusPill status="waiting" />
                  <StatusPill status="called" pulse />
                  <StatusPill status="serving" />
                  <StatusPill status="completed" />
                  <StatusPill status="cancelled" />
                  <StatusPill status="no_show" />
                  <StatusPill status="skipped" />
                </ShowcaseRow>
              </SubSection>

              <SubSection title="Queue Statuses">
                <ShowcaseRow>
                  <StatusPill status="open" />
                  <StatusPill status="paused" />
                  <StatusPill status="closed" />
                  <StatusPill status="draft" />
                </ShowcaseRow>
              </SubSection>

              <SubSection title="Business Statuses">
                <ShowcaseRow>
                  <StatusPill status="pending" />
                  <StatusPill status="active" />
                  <StatusPill status="suspended" />
                  <StatusPill status="confirmed" />
                  <StatusPill status="checked_in" />
                </ShowcaseRow>
              </SubSection>

              <SubSection title="Sizes">
                <ShowcaseRow>
                  <StatusPill status="serving" size="sm" label="Small" />
                  <StatusPill status="serving" size="md" label="Medium" />
                </ShowcaseRow>
              </SubSection>
            </Section>

            <Separator />

            {/* Dot Line */}
            <Section id="dotline" title="Dot Line" description="Que's signature queue visualization animation.">
              <SubSection title="Interactive Demo">
                <Card className="p-6 space-y-6">
                  <div className="flex items-center gap-4">
                    <Label className="whitespace-nowrap">People ahead:</Label>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDotLineAhead(Math.max(0, dotLineAhead - 1))}
                        disabled={dotLineAhead === 0}
                      >
                        −
                      </Button>
                      <span className="font-mono font-bold text-lg w-8 text-center">{dotLineAhead}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDotLineAhead(dotLineAhead + 1)}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                  <DotLine totalAhead={dotLineAhead} size="lg" />
                </Card>
              </SubSection>

              <SubSection title="Sizes">
                <div className="space-y-4">
                  <DotLine totalAhead={3} size="sm" />
                  <DotLine totalAhead={3} size="md" />
                  <DotLine totalAhead={3} size="lg" />
                </div>
              </SubSection>

              <SubSection title="Overflow">
                <DotLine totalAhead={15} maxDots={8} size="md" />
              </SubSection>

              <SubSection title="Looping (Hero)">
                <DotLineLoop size="md" />
              </SubSection>
            </Section>

            <Separator />

            {/* Avatars */}
            <Section id="avatars" title="Avatars" description="User profile images with fallback initials.">
              <ShowcaseRow>
                <Avatar className="h-8 w-8">
                  <AvatarFallback>AB</AvatarFallback>
                </Avatar>
                <Avatar>
                  <AvatarFallback>JD</AvatarFallback>
                </Avatar>
                <Avatar className="h-12 w-12">
                  <AvatarFallback>QM</AvatarFallback>
                </Avatar>
                <Avatar className="h-16 w-16">
                  <AvatarFallback>
                    <Users className="h-6 w-6" />
                  </AvatarFallback>
                </Avatar>
              </ShowcaseRow>
            </Section>

            <Separator />

            {/* Dialogs */}
            <Section id="dialogs" title="Dialogs" description="Modal overlays for focused interactions.">
              <ShowcaseRow>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button>Open Dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Confirm Action</DialogTitle>
                      <DialogDescription>
                        Are you sure you want to proceed? This action cannot be undone.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="outline">Cancel</Button>
                      <Button>Confirm</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="destructive">Delete Dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Delete Queue?</DialogTitle>
                      <DialogDescription>
                        This will permanently delete the queue and all associated tickets. This action cannot be undone.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="outline">Cancel</Button>
                      <Button variant="destructive"><Trash2 className="h-4 w-4" /> Delete</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </ShowcaseRow>
            </Section>

            <Separator />

            {/* Tabs & Switch */}
            <Section id="tabs" title="Tabs & Switch" description="Tab navigation and toggle controls.">
              <SubSection title="Tabs">
                <Tabs defaultValue="queue" className="max-w-md">
                  <TabsList>
                    <TabsTrigger value="queue">Queue</TabsTrigger>
                    <TabsTrigger value="appointments">Appointments</TabsTrigger>
                    <TabsTrigger value="analytics">Analytics</TabsTrigger>
                  </TabsList>
                  <TabsContent value="queue">
                    <Card className="mt-2">
                      <CardContent className="pt-6">
                        <p className="text-sm text-[hsl(var(--muted-foreground))]">
                          Manage your walk-in queue, view waiting customers, and call next.
                        </p>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  <TabsContent value="appointments">
                    <Card className="mt-2">
                      <CardContent className="pt-6">
                        <p className="text-sm text-[hsl(var(--muted-foreground))]">
                          View and manage upcoming appointments and booking requests.
                        </p>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  <TabsContent value="analytics">
                    <Card className="mt-2">
                      <CardContent className="pt-6">
                        <p className="text-sm text-[hsl(var(--muted-foreground))]">
                          Track wait times, completion rates, and customer satisfaction.
                        </p>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </SubSection>

              <SubSection title="Switch">
                <div className="space-y-4 max-w-sm">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="switch-notif">Enable Notifications</Label>
                    <Switch
                      id="switch-notif"
                      checked={switchChecked}
                      onCheckedChange={setSwitchChecked}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="switch-on">Always On</Label>
                    <Switch id="switch-on" checked={true} />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="switch-off">Always Off</Label>
                    <Switch id="switch-off" checked={false} />
                  </div>
                  <div className="flex items-center justify-between opacity-50">
                    <Label htmlFor="switch-disabled">Disabled</Label>
                    <Switch id="switch-disabled" disabled checked={true} />
                  </div>
                </div>
              </SubSection>
            </Section>

            <Separator />

            {/* Progress */}
            <Section id="progress" title="Progress" description="Visual indicators for completion and loading.">
              <div className="space-y-6 max-w-md">
                <SubSection title="Variants">
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span>Default</span>
                        <span className="text-[hsl(var(--muted-foreground))]">{progressValue}%</span>
                      </div>
                      <Progress value={progressValue} />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span>Success</span>
                        <span className="text-[hsl(var(--muted-foreground))]">100%</span>
                      </div>
                      <Progress value={100} variant="success" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span>Warning</span>
                        <span className="text-[hsl(var(--muted-foreground))]">75%</span>
                      </div>
                      <Progress value={75} variant="warning" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span>Destructive</span>
                        <span className="text-[hsl(var(--muted-foreground))]">90%</span>
                      </div>
                      <Progress value={90} variant="destructive" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span>Info</span>
                        <span className="text-[hsl(var(--muted-foreground))]">45%</span>
                      </div>
                      <Progress value={45} variant="info" />
                    </div>
                  </div>
                </SubSection>

                <SubSection title="Interactive">
                  <div className="space-y-3">
                    <Progress value={progressValue} />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={progressValue}
                      onChange={(e) => setProgressValue(Number(e.target.value))}
                      className="w-full accent-[hsl(var(--primary))]"
                    />
                  </div>
                </SubSection>
              </div>
            </Section>

            <Separator />

            {/* Skeletons */}
            <Section id="skeletons" title="Skeletons" description="Loading placeholders that mirror real content shapes.">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-3">
                  <h4 className="text-sm font-medium">Skeleton Shapes</h4>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <Skeleton className="h-32 w-full" />
                </div>
                <div className="space-y-3">
                  <h4 className="text-sm font-medium">Text Skeleton</h4>
                  <SkeletonText lines={4} />
                </div>
                <div className="space-y-3">
                  <h4 className="text-sm font-medium">Card Skeleton</h4>
                  <SkeletonCard />
                </div>
              </div>
              <div className="max-w-sm">
                <h4 className="text-sm font-medium mb-3">Chart Skeleton</h4>
                <SkeletonChart />
              </div>
            </Section>

            <Separator />

            {/* Tooltips */}
            <Section id="tooltips" title="Tooltips" description="Contextual information on hover.">
              <ShowcaseRow>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline" size="icon"><Info className="h-4 w-4" /></Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Helpful information</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon"><Settings className="h-4 w-4" /></Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    <p>Settings</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon"><Bell className="h-4 w-4" /></Button>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    <p>3 new notifications</p>
                  </TooltipContent>
                </Tooltip>
              </ShowcaseRow>
            </Section>

            <Separator />

            {/* Typography */}
            <Section id="typography" title="Typography" description="Font scale and text styles using Inter.">
              <div className="space-y-4 max-w-2xl">
                <div>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] font-mono">text-4xl / 36px / bold</span>
                  <h1 className="text-4xl font-bold tracking-tight">Know your turn before you arrive</h1>
                </div>
                <div>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] font-mono">text-3xl / 30px / bold</span>
                  <h2 className="text-3xl font-bold tracking-tight">Queue Management</h2>
                </div>
                <div>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] font-mono">text-2xl / 24px / semibold</span>
                  <h3 className="text-2xl font-semibold">Dashboard Overview</h3>
                </div>
                <div>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] font-mono">text-xl / 20px / semibold</span>
                  <h4 className="text-xl font-semibold">Active Queues</h4>
                </div>
                <div>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] font-mono">text-lg / 18px / medium</span>
                  <p className="text-lg font-medium">Section heading</p>
                </div>
                <div>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] font-mono">text-base / 16px / normal</span>
                  <p className="text-base">Body text for paragraphs and general content. This is the default reading size for comfortable consumption.</p>
                </div>
                <div>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] font-mono">text-sm / 14px / normal</span>
                  <p className="text-sm text-[hsl(var(--muted-foreground))]">Secondary text, descriptions, and supporting information use this smaller size.</p>
                </div>
                <div>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] font-mono">text-xs / 12px / medium</span>
                  <p className="text-xs font-medium">Labels, captions, and metadata.</p>
                </div>
                <div>
                  <span className="text-xs text-[hsl(var(--muted-foreground))] font-mono">font-mono</span>
                  <p className="font-mono text-sm">Ticket: A-042 • ETA: 12 min • Queue: 7/25</p>
                </div>
              </div>
            </Section>

            <Separator />

            {/* Colors */}
            <Section id="colors" title="Colors" description="Design system color palette and semantic tokens.">
              <SubSection title="Brand Palette (#7C0E44, #AA5E7A, #D49A9A, #F2DACE)">
                <div className="flex flex-wrap gap-3">
                  <ColorSwatch color="var(--que-brand)" label="Wine (#7C0E44)" />
                  <ColorSwatch color="var(--palette-rose)" label="Mauve Rose (#AA5E7A)" />
                  <ColorSwatch color="var(--palette-blush)" label="Blush (#D49A9A)" />
                  <ColorSwatch color="var(--palette-cream)" label="Almond Cream (#F2DACE)" border />
                  <ColorSwatch color="var(--que-brand-hover)" label="Brand Hover" />
                  <ColorSwatch color="var(--que-brand-dark)" label="Brand Dark" />
                </div>
              </SubSection>

              <SubSection title="Semantic">
                <div className="flex flex-wrap gap-3">
                  <ColorSwatch color="var(--primary)" label="Primary" />
                  <ColorSwatch color="var(--secondary)" label="Secondary" />
                  <ColorSwatch color="var(--destructive)" label="Destructive" />
                  <ColorSwatch color="var(--success)" label="Success" />
                  <ColorSwatch color="var(--warning)" label="Warning" />
                  <ColorSwatch color="var(--info)" label="Info" />
                </div>
              </SubSection>

              <SubSection title="Surfaces">
                <div className="flex flex-wrap gap-3">
                  <ColorSwatch color="var(--background)" label="Background" border />
                  <ColorSwatch color="var(--background-subtle)" label="BG Subtle" border />
                  <ColorSwatch color="var(--background-muted)" label="BG Muted" border />
                  <ColorSwatch color="var(--card)" label="Card" border />
                  <ColorSwatch color="var(--muted)" label="Muted" border />
                </div>
              </SubSection>

              <SubSection title="Queue Status">
                <div className="flex flex-wrap gap-3">
                  <ColorSwatch color="var(--status-waiting)" label="Waiting" />
                  <ColorSwatch color="var(--status-called)" label="Called" />
                  <ColorSwatch color="var(--status-serving)" label="Serving" />
                  <ColorSwatch color="var(--status-completed)" label="Completed" />
                  <ColorSwatch color="var(--status-cancelled)" label="Cancelled" />
                  <ColorSwatch color="var(--status-noshow)" label="No-show" />
                  <ColorSwatch color="var(--status-skipped)" label="Skipped" />
                </div>
              </SubSection>
            </Section>

            <Separator />

            {/* Motion */}
            <Section id="motion" title="Motion" description="Animation patterns and timing. Toggle 'Reduce Motion' to see behavior.">
              <SubSection title="Card Hover (lift + shadow)">
                <div className="flex gap-4">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} hover className="w-40 p-4 text-center">
                      <p className="text-sm font-medium">Hover me</p>
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">Card #{i}</p>
                    </Card>
                  ))}
                </div>
              </SubSection>

              <SubSection title="Staggered List">
                <div className="space-y-2 max-w-sm">
                  {['First item', 'Second item', 'Third item', 'Fourth item'].map((text, i) => (
                    <motion.div
                      key={text}
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.05, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                      className="flex items-center gap-3 p-3 rounded-[var(--radius-lg)] bg-[hsl(var(--card))] border border-[hsl(var(--border))]"
                    >
                      <div className="h-8 w-8 rounded-full bg-[hsl(var(--primary)/0.1)] flex items-center justify-center text-[hsl(var(--primary))]">
                        <span className="text-sm font-bold">{i + 1}</span>
                      </div>
                      <span className="text-sm font-medium">{text}</span>
                    </motion.div>
                  ))}
                </div>
              </SubSection>

              <SubSection title="Gradient Mesh Background">
                <div className="gradient-mesh rounded-[var(--radius-xl)] h-40 flex items-center justify-center border border-[hsl(var(--border))]">
                  <span className="text-lg font-semibold text-[hsl(var(--foreground-muted))]">Gradient Mesh</span>
                </div>
              </SubSection>

              <SubSection title="Glass Effect">
                <div className="gradient-mesh rounded-[var(--radius-xl)] h-40 flex items-center justify-center border border-[hsl(var(--border))] relative overflow-hidden">
                  <div className="glass rounded-[var(--radius-xl)] px-8 py-4 shadow-[var(--shadow-lg)]">
                    <p className="font-semibold">Glassmorphism</p>
                    <p className="text-sm text-[hsl(var(--muted-foreground))]">Frosted glass overlay</p>
                  </div>
                </div>
              </SubSection>

              <SubSection title="Glow Effects">
                <ShowcaseRow>
                  <div className="h-16 w-16 rounded-full bg-[hsl(var(--primary))] shadow-[var(--shadow-glow)] animate-pulse" />
                  <div className="h-16 w-16 rounded-[var(--radius-xl)] bg-[hsl(var(--primary))] shadow-[var(--shadow-glow-lg)]" />
                </ShowcaseRow>
              </SubSection>
            </Section>

            {/* Footer */}
            <div className="py-8 text-center text-sm text-[hsl(var(--muted-foreground))]">
              <p>Que Component Gallery • {resolvedTheme === 'dark' ? '🌙 Dark' : '☀️ Light'} Mode • {reduceMotion ? 'Reduced Motion' : 'Full Motion'}</p>
            </div>
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}

function ColorSwatch({ color, label, border }) {
  return (
    <div className="space-y-1.5 text-center">
      <div
        className={cn(
          'h-12 w-12 rounded-[var(--radius-md)] shadow-[var(--shadow-xs)]',
          border && 'border border-[hsl(var(--border))]'
        )}
        style={{ backgroundColor: `hsl(${color})` }}
      />
      <span className="text-[10px] font-medium text-[hsl(var(--muted-foreground))]">{label}</span>
    </div>
  );
}
