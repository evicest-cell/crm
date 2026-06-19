# CRM Login + Dashboard — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a personal CRM web app with email/password login, client management, and a drag-and-drop sales pipeline kanban, deployed via Docker on EasyPanel.

**Architecture:** Next.js 14 App Router handles all routing. `middleware.ts` refreshes the Supabase auth session on every request and redirects unauthenticated users to `/login`. Protected routes live under an `(protected)` route group whose layout server-validates the session. Supabase provides auth, PostgreSQL, and Row Level Security. All mutations happen via Supabase client (browser or server) — no custom API routes needed.

**Tech Stack:** Next.js 14 (App Router, TypeScript strict), @supabase/ssr, @supabase/supabase-js, Tailwind CSS, shadcn/ui, @dnd-kit/core + @dnd-kit/sortable + @dnd-kit/utilities, react-hook-form, zod, @hookform/resolvers, sonner (toasts), lucide-react, Vitest (unit tests), Docker.

## Global Constraints

- Node.js ≥ 20
- Next.js 14, TypeScript strict mode
- `next.config.ts` must set `output: "standalone"` (required for Docker)
- Environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- All UI text in Portuguese (pt-BR)
- No public signup — user account created manually in Supabase Auth dashboard
- Supabase server client must be instantiated fresh per request (never module-level singleton)
- `cookies()` from `next/headers` must be `await`ed (Next.js 14)

---

## File Structure

```
/
├── app/
│   ├── layout.tsx                        # Root layout: fonts, Toaster
│   ├── page.tsx                          # Redirects → /dashboard
│   ├── login/
│   │   └── page.tsx                      # Login form (client component)
│   └── (protected)/
│       ├── layout.tsx                    # Server: validates session, renders sidebar shell
│       ├── dashboard/
│       │   └── page.tsx                  # Metrics cards + recent deals
│       ├── clientes/
│       │   ├── page.tsx                  # Fetches clients, renders ClientTable
│       │   └── [id]/
│       │       └── page.tsx              # Client profile + linked deals
│       ├── pipeline/
│       │   └── page.tsx                  # Fetches data, renders KanbanBoard
│       └── configuracoes/
│           └── page.tsx                  # Fetches stages, renders StagesManager
├── components/
│   ├── layout/
│   │   └── sidebar.tsx                   # Nav links + logout (client component)
│   ├── clientes/
│   │   ├── client-table.tsx              # Table + search + opens drawer
│   │   └── client-drawer.tsx             # Sheet with create/edit form
│   ├── pipeline/
│   │   ├── kanban-board.tsx              # DnD context, drag overlay, columns
│   │   ├── kanban-column.tsx             # Droppable column + "Novo Negócio" button
│   │   ├── deal-card.tsx                 # Draggable deal card
│   │   └── deal-dialog.tsx               # Dialog to create a new deal
│   └── configuracoes/
│       └── stages-manager.tsx            # Sortable list of stages with add/delete
├── lib/
│   ├── supabase/
│   │   ├── client.ts                     # createClient() for browser (singleton)
│   │   └── server.ts                     # createClient() for server (per-request)
│   ├── types.ts                          # Database TypeScript types
│   └── validations.ts                    # Zod schemas + inferred form types
├── middleware.ts                          # Session refresh + route guard
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql        # Tables + RLS policies
├── tests/
│   └── validations.test.ts               # Vitest unit tests for Zod schemas
├── vitest.config.ts
├── Dockerfile
├── .dockerignore
├── .env.local.example
└── next.config.ts
```

---

### Task 1: Project Scaffold + Dockerfile

**Files:**
- Create: `next.config.ts`
- Create: `.env.local.example`
- Create: `Dockerfile`
- Create: `.dockerignore`
- Create: `vitest.config.ts`

**Interfaces:**
- Produces: runnable Next.js 14 dev server at `http://localhost:3000`

- [ ] **Step 1: Scaffold Next.js app**

Run inside `C:\Users\Adolfo\desktop\aula`:
```bash
npx create-next-app@14 . --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*" --yes
```

Expected output ends with: `✓ Installation complete`

- [ ] **Step 2: Install all dependencies**

```bash
npm install @supabase/supabase-js @supabase/ssr
npm install react-hook-form @hookform/resolvers zod
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
npm install sonner lucide-react
npm install -D vitest @vitejs/plugin-react jsdom
```

- [ ] **Step 3: Initialize shadcn/ui**

```bash
npx shadcn@latest init --defaults
```

When prompted, accept defaults (New York style, zinc base color, CSS variables: yes).

- [ ] **Step 4: Add shadcn/ui components**

```bash
npx shadcn@latest add button input label form card sheet table badge textarea select dialog separator
```

- [ ] **Step 5: Write `next.config.ts`**

Replace the generated file entirely:
```typescript
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
}

export default nextConfig
```

- [ ] **Step 6: Write `.env.local.example`**

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Copy this file to `.env.local` and fill in your Supabase project values (found in Supabase dashboard → Settings → API).

- [ ] **Step 7: Write `vitest.config.ts`**

```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
})
```

- [ ] **Step 8: Add test script to `package.json`**

In `package.json`, add inside `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 9: Write `Dockerfile`**

```dockerfile
FROM node:20-alpine AS base

FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
CMD ["node", "server.js"]
```

- [ ] **Step 10: Write `.dockerignore`**

```
.git
.next
node_modules
.env.local
.env*.local
npm-debug.log*
README.md
```

- [ ] **Step 11: Verify dev server starts**

```bash
npm run dev
```

Expected: `✓ Ready in Xs` and `http://localhost:3000` loads the default Next.js page.

- [ ] **Step 12: Commit**

```bash
git init
git add .
git commit -m "feat: scaffold Next.js 14 CRM project with shadcn/ui and Docker config"
```

---

### Task 2: Database Schema + Types + Supabase Clients + Validations + Tests

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`
- Create: `lib/types.ts`
- Create: `lib/supabase/client.ts`
- Create: `lib/supabase/server.ts`
- Create: `lib/validations.ts`
- Create: `tests/validations.test.ts`

**Interfaces:**
- Produces: `Cliente`, `EtapaPipeline`, `Negocio`, `NegocioComCliente` types
- Produces: `createClient()` (browser) and `createClient()` (server) — same name, different import paths
- Produces: `clienteSchema`, `negocioSchema`, `etapaSchema`, `ClienteFormData`, `NegocioFormData`, `EtapaFormData`

- [ ] **Step 1: Write `supabase/migrations/001_initial_schema.sql`**

```sql
create extension if not exists "uuid-ossp";

create table clientes (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid references auth.users(id) on delete cascade not null,
  nome        text not null,
  email       text,
  telefone    text,
  empresa     text,
  notas       text,
  criado_em   timestamptz default now() not null
);

alter table clientes enable row level security;

create policy "owner_all" on clientes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table etapas_pipeline (
  id      uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade not null,
  nome    text not null,
  ordem   integer not null default 0,
  cor     text not null default '#6366f1'
);

alter table etapas_pipeline enable row level security;

create policy "owner_all" on etapas_pipeline
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table negocios (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid references auth.users(id) on delete cascade not null,
  titulo     text not null,
  valor      numeric(12,2),
  cliente_id uuid references clientes(id) on delete set null,
  etapa_id   uuid references etapas_pipeline(id) on delete set null,
  notas      text,
  criado_em  timestamptz default now() not null
);

alter table negocios enable row level security;

create policy "owner_all" on negocios
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

- [ ] **Step 2: Run migration in Supabase**

In Supabase dashboard → SQL Editor, paste and run the entire SQL above.
Expected: "Success. No rows returned."

- [ ] **Step 3: Write `lib/types.ts`**

```typescript
export type Cliente = {
  id: string
  user_id: string
  nome: string
  email: string | null
  telefone: string | null
  empresa: string | null
  notas: string | null
  criado_em: string
}

export type EtapaPipeline = {
  id: string
  user_id: string
  nome: string
  ordem: number
  cor: string
}

export type Negocio = {
  id: string
  user_id: string
  titulo: string
  valor: number | null
  cliente_id: string | null
  etapa_id: string | null
  notas: string | null
  criado_em: string
}

export type NegocioComCliente = Negocio & {
  clientes: { nome: string } | null
}
```

- [ ] **Step 4: Write `lib/supabase/client.ts`**

```typescript
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

- [ ] **Step 5: Write `lib/supabase/server.ts`**

```typescript
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}
```

- [ ] **Step 6: Write `lib/validations.ts`**

```typescript
import { z } from 'zod'

export const clienteSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefone: z.string().optional(),
  empresa: z.string().optional(),
  notas: z.string().optional(),
})

export const negocioSchema = z.object({
  titulo: z.string().min(1, 'Título é obrigatório'),
  valor: z.number().min(0, 'Valor deve ser positivo').nullable().optional(),
  cliente_id: z.string().nullable().optional(),
  etapa_id: z.string().min(1, 'Etapa é obrigatória'),
  notas: z.string().optional(),
})

export const etapaSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  cor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor inválida — use formato #rrggbb'),
})

export type ClienteFormData = z.infer<typeof clienteSchema>
export type NegocioFormData = z.infer<typeof negocioSchema>
export type EtapaFormData = z.infer<typeof etapaSchema>
```

- [ ] **Step 7: Write `tests/validations.test.ts`**

```typescript
import { describe, it, expect } from 'vitest'
import { clienteSchema, negocioSchema, etapaSchema } from '@/lib/validations'

describe('clienteSchema', () => {
  it('rejects empty nome', () => {
    const result = clienteSchema.safeParse({ nome: '' })
    expect(result.success).toBe(false)
  })

  it('accepts valid client with all fields', () => {
    const result = clienteSchema.safeParse({
      nome: 'João Silva',
      email: 'joao@email.com',
      telefone: '11999999999',
      empresa: 'ACME',
      notas: 'Cliente VIP',
    })
    expect(result.success).toBe(true)
  })

  it('accepts client with only nome', () => {
    const result = clienteSchema.safeParse({ nome: 'Maria' })
    expect(result.success).toBe(true)
  })

  it('rejects invalid email format', () => {
    const result = clienteSchema.safeParse({ nome: 'João', email: 'not-an-email' })
    expect(result.success).toBe(false)
  })

  it('accepts empty email string (optional)', () => {
    const result = clienteSchema.safeParse({ nome: 'João', email: '' })
    expect(result.success).toBe(true)
  })
})

describe('negocioSchema', () => {
  it('rejects empty titulo', () => {
    const result = negocioSchema.safeParse({ titulo: '', etapa_id: 'some-uuid' })
    expect(result.success).toBe(false)
  })

  it('rejects missing etapa_id', () => {
    const result = negocioSchema.safeParse({ titulo: 'Proposta', etapa_id: '' })
    expect(result.success).toBe(false)
  })

  it('rejects negative valor', () => {
    const result = negocioSchema.safeParse({ titulo: 'Deal', valor: -100, etapa_id: 'uuid' })
    expect(result.success).toBe(false)
  })

  it('accepts valid deal', () => {
    const result = negocioSchema.safeParse({
      titulo: 'Proposta ACME',
      valor: 5000,
      cliente_id: null,
      etapa_id: '550e8400-e29b-41d4-a716-446655440000',
      notas: '',
    })
    expect(result.success).toBe(true)
  })
})

describe('etapaSchema', () => {
  it('accepts valid stage', () => {
    const result = etapaSchema.safeParse({ nome: 'Prospecção', cor: '#6366f1' })
    expect(result.success).toBe(true)
  })

  it('rejects empty nome', () => {
    const result = etapaSchema.safeParse({ nome: '', cor: '#6366f1' })
    expect(result.success).toBe(false)
  })

  it('rejects invalid hex color without hash', () => {
    const result = etapaSchema.safeParse({ nome: 'Etapa', cor: 'purple' })
    expect(result.success).toBe(false)
  })

  it('rejects short hex color', () => {
    const result = etapaSchema.safeParse({ nome: 'Etapa', cor: '#abc' })
    expect(result.success).toBe(false)
  })
})
```

- [ ] **Step 8: Run tests and verify they pass**

```bash
npm test
```

Expected output:
```
✓ tests/validations.test.ts (12)
Test Files  1 passed (1)
Tests       12 passed (12)
```

- [ ] **Step 9: Commit**

```bash
git add .
git commit -m "feat: add database schema, TypeScript types, Supabase clients, and validation schemas"
```

---

### Task 3: Auth Middleware + Login Page + Root Layout

**Files:**
- Create: `middleware.ts`
- Modify: `app/layout.tsx`
- Create: `app/page.tsx`
- Create: `app/login/page.tsx`

**Interfaces:**
- Consumes: `createClient()` from `@/lib/supabase/client` (browser)
- Produces: working login page that authenticates via Supabase and redirects to `/dashboard`; unauthenticated access to any route (except `/login`) redirects to `/login`

- [ ] **Step 1: Write `middleware.ts`**

```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const PUBLIC_ROUTES = ['/login']

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  const isPublicRoute = PUBLIC_ROUTES.includes(request.nextUrl.pathname)

  if (!user && !isPublicRoute) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (user && request.nextUrl.pathname === '/login') {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
```

- [ ] **Step 2: Rewrite `app/layout.tsx`**

```typescript
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'sonner'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'CRM',
  description: 'Sistema de gestão de clientes e vendas',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}
```

- [ ] **Step 3: Write `app/page.tsx`**

```typescript
import { redirect } from 'next/navigation'

export default function Home() {
  redirect('/dashboard')
}
```

- [ ] **Step 4: Write `app/login/page.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!email || !password) {
      setError('Preencha email e senha.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)

    if (authError) {
      setError('Email ou senha incorretos.')
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl text-center">CRM</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={loading}
              />
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 5: Verify login flow manually**

1. Start dev server: `npm run dev`
2. Open `http://localhost:3000` — should redirect to `/login`
3. Enter wrong credentials — should show "Email ou senha incorretos."
4. In Supabase dashboard → Authentication → Users → Create user → enter email + password
5. Log in with correct credentials — should redirect to `/dashboard` (404 is fine for now, protected route doesn't exist yet)

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: add auth middleware, login page, and root layout"
```

---

### Task 4: Protected Layout + Sidebar Navigation

**Files:**
- Create: `app/(protected)/layout.tsx`
- Create: `components/layout/sidebar.tsx`

**Interfaces:**
- Consumes: `createClient()` from `@/lib/supabase/server`
- Consumes: `createClient()` from `@/lib/supabase/client` (for logout)
- Produces: sidebar with nav links to `/dashboard`, `/clientes`, `/pipeline`, `/configuracoes` + logout button

- [ ] **Step 1: Write `components/layout/sidebar.tsx`**

```typescript
'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutDashboard, Users, KanbanSquare, Settings, LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/clientes', label: 'Clientes', icon: Users },
  { href: '/pipeline', label: 'Pipeline', icon: KanbanSquare },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside className="w-60 min-h-screen bg-gray-900 text-white flex flex-col flex-shrink-0">
      <div className="p-6 border-b border-gray-700">
        <h1 className="text-xl font-bold tracking-tight">CRM</h1>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
              pathname.startsWith(href)
                ? 'bg-gray-700 text-white'
                : 'text-gray-400 hover:bg-gray-800 hover:text-white'
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-700">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-3 text-gray-400 hover:text-white hover:bg-gray-800"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          Sair
        </Button>
      </div>
    </aside>
  )
}
```

- [ ] **Step 2: Write `app/(protected)/layout.tsx`**

```typescript
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/layout/sidebar'

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-8 bg-gray-50 overflow-auto">
        {children}
      </main>
    </div>
  )
}
```

- [ ] **Step 3: Verify app shell renders**

1. `npm run dev`
2. Log in → should see the gray sidebar with nav links
3. Click "Sair" → should redirect to `/login`

- [ ] **Step 4: Commit**

```bash
git add .
git commit -m "feat: add protected route layout and sidebar navigation"
```

---

### Task 5: Dashboard Page

**Files:**
- Create: `app/(protected)/dashboard/page.tsx`

**Interfaces:**
- Consumes: `createClient()` from `@/lib/supabase/server`
- Consumes: `NegocioComCliente` from `@/lib/types`
- Produces: page showing total clients count, total deals count, total pipeline value, and 5 most recent deals

- [ ] **Step 1: Write `app/(protected)/dashboard/page.tsx`**

```typescript
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, TrendingUp, DollarSign } from 'lucide-react'
import type { NegocioComCliente } from '@/lib/types'

export default async function DashboardPage() {
  const supabase = await createClient()

  const [{ count: totalClientes }, { data: negocios }] = await Promise.all([
    supabase.from('clientes').select('*', { count: 'exact', head: true }),
    supabase
      .from('negocios')
      .select('*, clientes(nome)')
      .order('criado_em', { ascending: false }),
  ])

  const totalNegocios = negocios?.length ?? 0
  const valorTotal = negocios?.reduce((sum, n) => sum + (Number(n.valor) || 0), 0) ?? 0
  const recentes = (negocios as NegocioComCliente[] | null)?.slice(0, 5) ?? []

  const brl = (value: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total de Clientes</CardTitle>
            <Users className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalClientes ?? 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Negócios no Pipeline</CardTitle>
            <TrendingUp className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalNegocios}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Valor Total no Pipeline</CardTitle>
            <DollarSign className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{brl(valorTotal)}</div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-700 mb-4">Negócios Recentes</h2>
        <div className="space-y-2">
          {recentes.map((negocio) => (
            <div
              key={negocio.id}
              className="flex items-center justify-between p-4 bg-white rounded-lg border"
            >
              <div>
                <p className="font-medium text-gray-900">{negocio.titulo}</p>
                <p className="text-sm text-gray-500">{negocio.clientes?.nome ?? '—'}</p>
              </div>
              {negocio.valor != null && (
                <span className="text-sm font-semibold text-green-600">{brl(negocio.valor)}</span>
              )}
            </div>
          ))}
          {recentes.length === 0 && (
            <p className="text-gray-400 text-sm">Nenhum negócio cadastrado ainda.</p>
          )}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify dashboard renders**

1. `npm run dev`, log in
2. Open `http://localhost:3000/dashboard`
3. Should see 3 metric cards (all zeros initially) and "Nenhum negócio cadastrado ainda."

- [ ] **Step 3: Commit**

```bash
git add .
git commit -m "feat: add dashboard page with metrics and recent deals"
```

---

### Task 6: Clientes Page + Client Profile Page

**Files:**
- Create: `app/(protected)/clientes/page.tsx`
- Create: `components/clientes/client-table.tsx`
- Create: `components/clientes/client-drawer.tsx`
- Create: `app/(protected)/clientes/[id]/page.tsx`

**Interfaces:**
- Consumes: `createClient()` from `@/lib/supabase/server` and `@/lib/supabase/client`
- Consumes: `Cliente`, `NegocioComCliente` from `@/lib/types`
- Consumes: `clienteSchema`, `ClienteFormData` from `@/lib/validations`
- Produces: `/clientes` with searchable table and new-client drawer; `/clientes/[id]` with client details and linked deals

- [ ] **Step 1: Write `components/clientes/client-drawer.tsx`**

```typescript
'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { clienteSchema, type ClienteFormData } from '@/lib/validations'
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from '@/components/ui/sheet'
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import type { Cliente } from '@/lib/types'

interface ClientDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  cliente: Cliente | null
  onSaved: (cliente: Cliente) => void
}

export function ClientDrawer({ open, onOpenChange, cliente, onSaved }: ClientDrawerProps) {
  const form = useForm<ClienteFormData>({
    resolver: zodResolver(clienteSchema),
    defaultValues: { nome: '', email: '', telefone: '', empresa: '', notas: '' },
  })

  useEffect(() => {
    if (open) {
      form.reset(
        cliente
          ? {
              nome: cliente.nome,
              email: cliente.email ?? '',
              telefone: cliente.telefone ?? '',
              empresa: cliente.empresa ?? '',
              notas: cliente.notas ?? '',
            }
          : { nome: '', email: '', telefone: '', empresa: '', notas: '' }
      )
    }
  }, [open, cliente, form])

  async function onSubmit(data: ClienteFormData) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const payload = {
      nome: data.nome,
      email: data.email || null,
      telefone: data.telefone || null,
      empresa: data.empresa || null,
      notas: data.notas || null,
      user_id: user.id,
    }

    const result = cliente
      ? await supabase.from('clientes').update(payload).eq('id', cliente.id).select().single()
      : await supabase.from('clientes').insert(payload).select().single()

    if (result.error) {
      toast.error('Erro ao salvar cliente.')
      return
    }

    toast.success(cliente ? 'Cliente atualizado.' : 'Cliente criado.')
    onSaved(result.data as Cliente)
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{cliente ? 'Editar Cliente' : 'Novo Cliente'}</SheetTitle>
        </SheetHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-6">
            <FormField control={form.control} name="nome" render={({ field }) => (
              <FormItem>
                <FormLabel>Nome *</FormLabel>
                <FormControl><Input placeholder="Nome completo" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="empresa" render={({ field }) => (
              <FormItem>
                <FormLabel>Empresa</FormLabel>
                <FormControl><Input placeholder="Nome da empresa" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl><Input type="email" placeholder="email@exemplo.com" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="telefone" render={({ field }) => (
              <FormItem>
                <FormLabel>Telefone</FormLabel>
                <FormControl><Input placeholder="(11) 99999-9999" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="notas" render={({ field }) => (
              <FormItem>
                <FormLabel>Notas</FormLabel>
                <FormControl><Textarea rows={4} placeholder="Observações sobre o cliente..." {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={form.formState.isSubmitting} className="flex-1">
                {form.formState.isSubmitting ? 'Salvando...' : 'Salvar'}
              </Button>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  )
}
```

- [ ] **Step 2: Write `components/clientes/client-table.tsx`**

```typescript
'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ClientDrawer } from './client-drawer'
import type { Cliente } from '@/lib/types'

interface ClientTableProps {
  initialClientes: Cliente[]
}

export function ClientTable({ initialClientes }: ClientTableProps) {
  const [clientes, setClientes] = useState<Cliente[]>(initialClientes)
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null)

  const filtered = useMemo(
    () =>
      clientes.filter((c) =>
        [c.nome, c.empresa, c.email].some((field) =>
          field?.toLowerCase().includes(search.toLowerCase())
        )
      ),
    [clientes, search]
  )

  function handleSaved(saved: Cliente) {
    setClientes((prev) => {
      const exists = prev.find((c) => c.id === saved.id)
      if (exists) return prev.map((c) => (c.id === saved.id ? saved : c))
      return [saved, ...prev]
    })
  }

  function openNewDrawer() {
    setEditingCliente(null)
    setDrawerOpen(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Buscar por nome, empresa ou email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={openNewDrawer}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Cliente
        </Button>
      </div>

      <div className="bg-white rounded-lg border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left px-4 py-3 font-medium text-gray-600">Nome</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Empresa</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Telefone</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((cliente) => (
              <tr key={cliente.id} className="border-b last:border-0 hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <Link
                    href={`/clientes/${cliente.id}`}
                    className="font-medium text-blue-600 hover:underline"
                  >
                    {cliente.nome}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-600">{cliente.empresa ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">{cliente.email ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">{cliente.telefone ?? '—'}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-gray-400">
                  {search ? 'Nenhum cliente encontrado para essa busca.' : 'Nenhum cliente cadastrado ainda.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ClientDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        cliente={editingCliente}
        onSaved={handleSaved}
      />
    </div>
  )
}
```

- [ ] **Step 3: Write `app/(protected)/clientes/page.tsx`**

```typescript
import { createClient } from '@/lib/supabase/server'
import { ClientTable } from '@/components/clientes/client-table'
import type { Cliente } from '@/lib/types'

export default async function ClientesPage() {
  const supabase = await createClient()
  const { data: clientes } = await supabase
    .from('clientes')
    .select('*')
    .order('nome')

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
      <ClientTable initialClientes={(clientes as Cliente[]) ?? []} />
    </div>
  )
}
```

- [ ] **Step 4: Write `app/(protected)/clientes/[id]/page.tsx`**

```typescript
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import type { Cliente, NegocioComCliente } from '@/lib/types'

interface Props {
  params: { id: string }
}

export default async function ClienteProfilePage({ params }: Props) {
  const supabase = await createClient()

  const [{ data: cliente }, { data: negocios }] = await Promise.all([
    supabase.from('clientes').select('*').eq('id', params.id).single(),
    supabase
      .from('negocios')
      .select('*, clientes(nome)')
      .eq('cliente_id', params.id)
      .order('criado_em', { ascending: false }),
  ])

  if (!cliente) notFound()

  const c = cliente as Cliente
  const brl = (v: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <Link
          href="/clientes"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Clientes
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">{c.nome}</h1>
        {c.empresa && <p className="text-gray-500">{c.empresa}</p>}
      </div>

      <div className="bg-white rounded-lg border p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Informações</h2>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Email</dt>
            <dd className="mt-1 font-medium">{c.email ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Telefone</dt>
            <dd className="mt-1 font-medium">{c.telefone ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Empresa</dt>
            <dd className="mt-1 font-medium">{c.empresa ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Cadastrado em</dt>
            <dd className="mt-1 font-medium">
              {new Date(c.criado_em).toLocaleDateString('pt-BR')}
            </dd>
          </div>
        </dl>
        {c.notas && (
          <div>
            <dt className="text-gray-500 text-sm">Notas</dt>
            <dd className="mt-1 text-sm whitespace-pre-wrap text-gray-800">{c.notas}</dd>
          </div>
        )}
      </div>

      <div>
        <h2 className="font-semibold text-gray-700 mb-4">Negócios</h2>
        <div className="space-y-2">
          {(negocios as NegocioComCliente[])?.map((negocio) => (
            <div
              key={negocio.id}
              className="flex items-center justify-between p-4 bg-white rounded-lg border"
            >
              <p className="font-medium text-gray-900">{negocio.titulo}</p>
              {negocio.valor != null && (
                <span className="text-sm font-semibold text-green-600">{brl(negocio.valor)}</span>
              )}
            </div>
          ))}
          {(!negocios || negocios.length === 0) && (
            <p className="text-gray-400 text-sm">Nenhum negócio vinculado a este cliente.</p>
          )}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Verify clientes page**

1. `npm run dev`, log in, open `/clientes`
2. Click "Novo Cliente" → drawer opens
3. Submit with empty nome → validation error appears
4. Fill nome + save → client appears in table
5. Click client name → profile page with their data

- [ ] **Step 6: Commit**

```bash
git add .
git commit -m "feat: add clientes list, search, drawer form, and client profile page"
```

---

### Task 7: Configurações Page — Pipeline Stages Manager

**Files:**
- Create: `app/(protected)/configuracoes/page.tsx`
- Create: `components/configuracoes/stages-manager.tsx`

**Interfaces:**
- Consumes: `createClient()` from `@/lib/supabase/server` and `@/lib/supabase/client`
- Consumes: `EtapaPipeline` from `@/lib/types`
- Produces: sortable list of pipeline stages with add, inline rename, reorder, and delete (blocked if deals exist)

- [ ] **Step 1: Write `components/configuracoes/stages-manager.tsx`**

```typescript
'use client'

import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { GripVertical, Trash2, Plus } from 'lucide-react'
import type { EtapaPipeline } from '@/lib/types'

const DEFAULT_COLOR = '#6366f1'

function SortableStage({
  etapa,
  onDelete,
  onRename,
}: {
  etapa: EtapaPipeline
  onDelete: (id: string) => void
  onRename: (id: string, nome: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: etapa.id,
  })
  const style = { transform: CSS.Transform.toString(transform), transition }

  async function saveRename() {
    const supabase = createClient()
    const { error } = await supabase
      .from('etapas_pipeline')
      .update({ nome: etapa.nome })
      .eq('id', etapa.id)
    if (error) toast.error('Erro ao renomear etapa.')
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2 bg-white border rounded-md p-3 shadow-sm"
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <span
        className="w-4 h-4 rounded-full flex-shrink-0 border"
        style={{ backgroundColor: etapa.cor }}
      />
      <Input
        value={etapa.nome}
        onChange={(e) => onRename(etapa.id, e.target.value)}
        onBlur={saveRename}
        className="flex-1 h-8 border-0 p-0 focus-visible:ring-0 text-sm font-medium"
      />
      <button
        onClick={() => onDelete(etapa.id)}
        className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  )
}

interface StagesManagerProps {
  initialEtapas: EtapaPipeline[]
}

export function StagesManager({ initialEtapas }: StagesManagerProps) {
  const [etapas, setEtapas] = useState<EtapaPipeline[]>(initialEtapas)
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(DEFAULT_COLOR)
  const [adding, setAdding] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = etapas.findIndex((e) => e.id === active.id)
    const newIndex = etapas.findIndex((e) => e.id === over.id)
    const reordered = arrayMove(etapas, oldIndex, newIndex).map((e, i) => ({
      ...e,
      ordem: i,
    }))
    setEtapas(reordered)

    const supabase = createClient()
    await Promise.all(
      reordered.map((e) =>
        supabase.from('etapas_pipeline').update({ ordem: e.ordem }).eq('id', e.id)
      )
    )
  }

  async function handleAdd() {
    if (!newName.trim()) return
    setAdding(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setAdding(false); return }

    const { data, error } = await supabase
      .from('etapas_pipeline')
      .insert({ nome: newName.trim(), cor: newColor, ordem: etapas.length, user_id: user.id })
      .select()
      .single()

    setAdding(false)
    if (error) { toast.error('Erro ao criar etapa.'); return }

    setEtapas((prev) => [...prev, data as EtapaPipeline])
    setNewName('')
    setNewColor(DEFAULT_COLOR)
    toast.success('Etapa criada.')
  }

  async function handleDelete(id: string) {
    const supabase = createClient()
    const { count } = await supabase
      .from('negocios')
      .select('*', { count: 'exact', head: true })
      .eq('etapa_id', id)

    if (count && count > 0) {
      toast.error(`Esta etapa tem ${count} negócio(s). Mova-os antes de deletar.`)
      return
    }

    const { error } = await supabase.from('etapas_pipeline').delete().eq('id', id)
    if (error) { toast.error('Erro ao remover etapa.'); return }

    setEtapas((prev) => prev.filter((e) => e.id !== id))
    toast.success('Etapa removida.')
  }

  function handleRename(id: string, nome: string) {
    setEtapas((prev) => prev.map((e) => (e.id === id ? { ...e, nome } : e)))
  }

  return (
    <div className="space-y-4">
      {etapas.length === 0 && (
        <p className="text-sm text-gray-400">Nenhuma etapa criada ainda. Adicione a primeira abaixo.</p>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={etapas.map((e) => e.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2">
            {etapas.map((etapa) => (
              <SortableStage
                key={etapa.id}
                etapa={etapa}
                onDelete={handleDelete}
                onRename={handleRename}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <div className="flex gap-2 pt-2 border-t">
        <Input
          placeholder="Nome da nova etapa"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          className="flex-1"
        />
        <input
          type="color"
          value={newColor}
          onChange={(e) => setNewColor(e.target.value)}
          title="Escolher cor"
          className="w-10 h-10 rounded border cursor-pointer p-0.5"
        />
        <Button onClick={handleAdd} disabled={adding || !newName.trim()}>
          <Plus className="h-4 w-4 mr-1" />
          Adicionar
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write `app/(protected)/configuracoes/page.tsx`**

```typescript
import { createClient } from '@/lib/supabase/server'
import { StagesManager } from '@/components/configuracoes/stages-manager'
import type { EtapaPipeline } from '@/lib/types'

export default async function ConfiguracoesPage() {
  const supabase = await createClient()
  const { data: etapas } = await supabase
    .from('etapas_pipeline')
    .select('*')
    .order('ordem')

  return (
    <div className="space-y-6 max-w-lg">
      <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
      <div>
        <h2 className="text-lg font-semibold text-gray-700 mb-1">Etapas do Pipeline</h2>
        <p className="text-sm text-gray-500 mb-4">
          Arraste para reordenar. Clique no nome para renomear. Escolha uma cor com o seletor.
        </p>
        <StagesManager initialEtapas={(etapas as EtapaPipeline[]) ?? []} />
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Verify configurações page**

1. `npm run dev`, open `/configuracoes`
2. Add stage "Prospecção" with a color → appears in list
3. Add "Proposta", "Fechado"
4. Drag to reorder → order persists on page refresh
5. Try deleting a stage → succeeds (no deals yet)
6. Rename a stage by clicking its name and tabbing out → saved

- [ ] **Step 4: Commit**

```bash
git add .
git commit -m "feat: add configuracoes page with sortable pipeline stages manager"
```

---

### Task 8: Pipeline Kanban Board

**Files:**
- Create: `app/(protected)/pipeline/page.tsx`
- Create: `components/pipeline/deal-card.tsx`
- Create: `components/pipeline/deal-dialog.tsx`
- Create: `components/pipeline/kanban-column.tsx`
- Create: `components/pipeline/kanban-board.tsx`

**Interfaces:**
- Consumes: `createClient()` from `@/lib/supabase/server` and `@/lib/supabase/client`
- Consumes: `EtapaPipeline`, `NegocioComCliente`, `Cliente` from `@/lib/types`
- Consumes: `negocioSchema`, `NegocioFormData` from `@/lib/validations`
- Produces: drag-and-drop kanban board where dragging a card to a new column updates `etapa_id` in Supabase; "Novo Negócio" button per column opens a dialog

- [ ] **Step 1: Write `components/pipeline/deal-card.tsx`**

```typescript
'use client'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { NegocioComCliente } from '@/lib/types'

interface DealCardProps {
  negocio: NegocioComCliente
  isDragging?: boolean
}

export function DealCard({ negocio, isDragging }: DealCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: negocio.id,
  })
  const style = { transform: CSS.Transform.toString(transform), transition }
  const brl = (v: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v)

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`bg-white rounded-md border p-3 cursor-grab active:cursor-grabbing select-none ${
        isDragging ? 'opacity-40 shadow-xl ring-2 ring-blue-400' : 'hover:shadow-sm'
      }`}
    >
      <p className="font-medium text-sm text-gray-800 leading-tight">{negocio.titulo}</p>
      {negocio.clientes?.nome && (
        <p className="text-xs text-gray-500 mt-1">{negocio.clientes.nome}</p>
      )}
      {negocio.valor != null && (
        <p className="text-xs font-semibold text-green-600 mt-2">{brl(negocio.valor)}</p>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Write `components/pipeline/deal-dialog.tsx`**

```typescript
'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { negocioSchema, type NegocioFormData } from '@/lib/validations'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from '@/components/ui/form'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import type { NegocioComCliente, Cliente } from '@/lib/types'

interface DealDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultEtapaId: string
  clientes: Pick<Cliente, 'id' | 'nome'>[]
  onSaved: (negocio: NegocioComCliente) => void
}

export function DealDialog({
  open,
  onOpenChange,
  defaultEtapaId,
  clientes,
  onSaved,
}: DealDialogProps) {
  const form = useForm<NegocioFormData>({
    resolver: zodResolver(negocioSchema),
    defaultValues: {
      titulo: '',
      valor: null,
      cliente_id: null,
      etapa_id: defaultEtapaId,
      notas: '',
    },
  })

  useEffect(() => {
    if (open) form.reset({ titulo: '', valor: null, cliente_id: null, etapa_id: defaultEtapaId, notas: '' })
  }, [open, defaultEtapaId, form])

  async function onSubmit(data: NegocioFormData) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: negocio, error } = await supabase
      .from('negocios')
      .insert({
        titulo: data.titulo,
        valor: data.valor ?? null,
        cliente_id: data.cliente_id || null,
        etapa_id: data.etapa_id,
        notas: data.notas || null,
        user_id: user.id,
      })
      .select('*, clientes(nome)')
      .single()

    if (error) { toast.error('Erro ao criar negócio.'); return }

    toast.success('Negócio criado.')
    onSaved(negocio as NegocioComCliente)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo Negócio</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="titulo" render={({ field }) => (
              <FormItem>
                <FormLabel>Título *</FormLabel>
                <FormControl><Input placeholder="Ex: Proposta ACME" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="valor" render={({ field }) => (
              <FormItem>
                <FormLabel>Valor (R$)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0,00"
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(e.target.value !== '' ? Number(e.target.value) : null)
                    }
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="cliente_id" render={({ field }) => (
              <FormItem>
                <FormLabel>Cliente</FormLabel>
                <Select
                  onValueChange={(v) => field.onChange(v === '__none__' ? null : v)}
                  value={field.value ?? '__none__'}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um cliente (opcional)" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="__none__">Nenhum</SelectItem>
                    {clientes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="notas" render={({ field }) => (
              <FormItem>
                <FormLabel>Notas</FormLabel>
                <FormControl><Textarea rows={3} placeholder="Observações..." {...field} value={field.value ?? ''} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={form.formState.isSubmitting} className="flex-1">
                {form.formState.isSubmitting ? 'Salvando...' : 'Criar Negócio'}
              </Button>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 3: Write `components/pipeline/kanban-column.tsx`**

```typescript
'use client'

import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DealCard } from './deal-card'
import { DealDialog } from './deal-dialog'
import type { EtapaPipeline, NegocioComCliente, Cliente } from '@/lib/types'

interface KanbanColumnProps {
  etapa: EtapaPipeline
  negocios: NegocioComCliente[]
  clientes: Pick<Cliente, 'id' | 'nome'>[]
  onNegocioAdded: (negocio: NegocioComCliente) => void
}

export function KanbanColumn({ etapa, negocios, clientes, onNegocioAdded }: KanbanColumnProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const { setNodeRef, isOver } = useDroppable({ id: etapa.id })

  return (
    <div className="flex-shrink-0 w-72">
      <div className="flex items-center gap-2 mb-3">
        <span
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ backgroundColor: etapa.cor }}
        />
        <h3 className="font-semibold text-sm text-gray-700 truncate">{etapa.nome}</h3>
        <span className="ml-auto text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full flex-shrink-0">
          {negocios.length}
        </span>
      </div>

      <div
        ref={setNodeRef}
        className={`min-h-24 space-y-2 rounded-lg p-2 transition-colors ${
          isOver
            ? 'bg-blue-50 border-2 border-blue-300 border-dashed'
            : 'bg-gray-100 border-2 border-transparent'
        }`}
      >
        <SortableContext
          items={negocios.map((n) => n.id)}
          strategy={verticalListSortingStrategy}
        >
          {negocios.map((negocio) => (
            <DealCard key={negocio.id} negocio={negocio} />
          ))}
        </SortableContext>
      </div>

      <Button
        variant="ghost"
        size="sm"
        className="w-full mt-2 text-gray-500 hover:text-gray-700 justify-start"
        onClick={() => setDialogOpen(true)}
      >
        <Plus className="h-4 w-4 mr-1" />
        Novo Negócio
      </Button>

      <DealDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultEtapaId={etapa.id}
        clientes={clientes}
        onSaved={onNegocioAdded}
      />
    </div>
  )
}
```

- [ ] **Step 4: Write `components/pipeline/kanban-board.tsx`**

```typescript
'use client'

import { useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { KanbanColumn } from './kanban-column'
import { DealCard } from './deal-card'
import type { EtapaPipeline, NegocioComCliente, Cliente } from '@/lib/types'

interface KanbanBoardProps {
  initialEtapas: EtapaPipeline[]
  initialNegocios: NegocioComCliente[]
  clientes: Pick<Cliente, 'id' | 'nome'>[]
}

export function KanbanBoard({ initialEtapas, initialNegocios, clientes }: KanbanBoardProps) {
  const [negocios, setNegocios] = useState<NegocioComCliente[]>(initialNegocios)
  const [etapas] = useState<EtapaPipeline[]>(initialEtapas)
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  function handleDragStart(event: DragStartEvent) {
    setActiveId(event.active.id as string)
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveId(null)
    if (!over) return

    const negocioId = active.id as string
    const targetEtapaId = over.id as string

    const negocio = negocios.find((n) => n.id === negocioId)
    if (!negocio || negocio.etapa_id === targetEtapaId) return

    const prevEtapaId = negocio.etapa_id
    setNegocios((prev) =>
      prev.map((n) => (n.id === negocioId ? { ...n, etapa_id: targetEtapaId } : n))
    )

    const supabase = createClient()
    const { error } = await supabase
      .from('negocios')
      .update({ etapa_id: targetEtapaId })
      .eq('id', negocioId)

    if (error) {
      toast.error('Erro ao mover negócio.')
      setNegocios((prev) =>
        prev.map((n) => (n.id === negocioId ? { ...n, etapa_id: prevEtapaId } : n))
      )
    }
  }

  function handleNegocioAdded(negocio: NegocioComCliente) {
    setNegocios((prev) => [negocio, ...prev])
  }

  const activeNegocio = activeId ? negocios.find((n) => n.id === activeId) : null

  if (etapas.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p>Nenhuma etapa configurada.</p>
        <p className="text-sm mt-1">
          Vá em{' '}
          <a href="/configuracoes" className="text-blue-500 hover:underline">
            Configurações
          </a>{' '}
          para criar suas etapas.
        </p>
      </div>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 items-start">
        {etapas.map((etapa) => (
          <KanbanColumn
            key={etapa.id}
            etapa={etapa}
            negocios={negocios.filter((n) => n.etapa_id === etapa.id)}
            clientes={clientes}
            onNegocioAdded={handleNegocioAdded}
          />
        ))}
      </div>
      <DragOverlay>
        {activeNegocio ? <DealCard negocio={activeNegocio} isDragging /> : null}
      </DragOverlay>
    </DndContext>
  )
}
```

- [ ] **Step 5: Write `app/(protected)/pipeline/page.tsx`**

```typescript
import { createClient } from '@/lib/supabase/server'
import { KanbanBoard } from '@/components/pipeline/kanban-board'
import type { EtapaPipeline, NegocioComCliente, Cliente } from '@/lib/types'

export default async function PipelinePage() {
  const supabase = await createClient()

  const [{ data: etapas }, { data: negocios }, { data: clientes }] = await Promise.all([
    supabase.from('etapas_pipeline').select('*').order('ordem'),
    supabase.from('negocios').select('*, clientes(nome)').order('criado_em'),
    supabase.from('clientes').select('id, nome').order('nome'),
  ])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Pipeline</h1>
      <KanbanBoard
        initialEtapas={(etapas as EtapaPipeline[]) ?? []}
        initialNegocios={(negocios as NegocioComCliente[]) ?? []}
        clientes={(clientes as Pick<Cliente, 'id' | 'nome'>[]) ?? []}
      />
    </div>
  )
}
```

- [ ] **Step 6: Verify pipeline page end-to-end**

1. `npm run dev`, ensure you have stages created in `/configuracoes`
2. Open `/pipeline` → columns appear with your stage names
3. Click "Novo Negócio" in any column → dialog opens, fill title, save → card appears in that column
4. Drag the card to another column → card moves, verify in Supabase dashboard that `etapa_id` changed
5. Open `/dashboard` → new deal appears in "Negócios Recentes"
6. Open `/clientes`, click a client → if deal was linked, appears in their profile

- [ ] **Step 7: Run tests one final time**

```bash
npm test
```

Expected: `12 passed (12)`

- [ ] **Step 8: Commit**

```bash
git add .
git commit -m "feat: add pipeline kanban board with drag-and-drop between stages"
```

---

## Post-Implementation: Deploy to EasyPanel

After all tasks are done and the app works locally:

1. Push to GitHub: `git remote add origin <your-repo-url> && git push -u origin main`
2. In EasyPanel: create a new App → connect your GitHub repo → select branch `main`
3. EasyPanel auto-detects the Dockerfile and builds the image
4. Set environment variables in EasyPanel:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
5. Set port to `3000`
6. Deploy → EasyPanel builds and runs the container

---

## Self-Review

**Spec coverage check:**
- ✅ Login com email/senha → Task 3
- ✅ Sessão persistente, redirect para /login se não autenticado → Task 3 (middleware)
- ✅ Dashboard com métricas (clientes, negócios, valor) → Task 5
- ✅ Lista de clientes com busca → Task 6 (client-table)
- ✅ Drawer para novo/editar cliente → Task 6 (client-drawer)
- ✅ Perfil do cliente com negócios vinculados → Task 6 ([id]/page)
- ✅ Pipeline kanban → Task 8
- ✅ Arrastar card entre colunas → Task 8 (kanban-board DnD)
- ✅ Novo negócio por coluna → Task 8 (deal-dialog)
- ✅ Configurações: criar/renomear/reordenar/deletar etapas → Task 7
- ✅ Delete bloqueado se há negócios na etapa → Task 7 (count check)
- ✅ Toasts de sucesso e erro → all tasks (sonner)
- ✅ Validação de campos obrigatórios → Task 2 (zod schemas), applied in Task 6 + 8
- ✅ Dockerfile + output standalone → Task 1
- ✅ EasyPanel deploy instructions → Post-Implementation section
- ✅ RLS no Supabase → Task 2 (SQL migration)
- ✅ Botão "Sair" → Task 4 (sidebar)
