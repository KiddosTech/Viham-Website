import { randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { basename, extname, join, resolve } from 'node:path'

// Note: Using plain Bun APIs with strict TypeScript types (no `any`).

export type IceCreamMood =
  | 'Vanilla'
  | 'Strawberry'
  | 'Mint'
  | 'Matcha'
  | 'Caramel'
  | 'Blueberry'

export type ThemePreset = 'strawberry' | 'vanilla' | 'mint'

export interface BlogPost {
  id: string
  title: string
  author: string
  mood: IceCreamMood | ''
  content: string
  imageUrl?: string
  createdAt: string
}

export interface GalleryItem {
  id: string
  title: string
  maker: string
  description: string
  imageUrl: string
  createdAt: string
}

export interface SiteSettings {
  soundEnabled: boolean
  theme: ThemePreset
  announcement: string
  updatedAt: string
}

const ROOT_DIR = process.cwd()
const DATA_DIR = resolve(ROOT_DIR, process.env.AVIHAM_DATA_DIR || 'data')
const UPLOADS_DIR = join(DATA_DIR, 'uploads')
const BLOG_FILE = join(DATA_DIR, 'blog-posts.json')
const GALLERY_FILE = join(DATA_DIR, 'gallery-items.json')
const SETTINGS_FILE = join(DATA_DIR, 'settings.json')
const DIST_WEB_DIR = resolve(ROOT_DIR, 'dist')
const DIST_PANEL_DIR = resolve(ROOT_DIR, 'dist-panel')

const WEB_PORT = Number(process.env.WEB_PORT || 3008)
const PANEL_PORT = Number(process.env.PANEL_PORT || 3009)
const API_PORT = Number(process.env.API_PORT || 3010)
const ADMIN_USER = (process.env.AVIHAM_ADMIN_USER || 'admin').trim()
const ADMIN_PASS = process.env.AVIHAM_ADMIN_PASS || 'admin1234'
const ADMIN_TOKEN = (process.env.AVIHAM_ADMIN_TOKEN || '').trim()
const SESSION_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024 // 8 MB
const API_ONLY = process.argv.includes('--api-only')

interface AdminSession {
  username: string
  createdAt: number
  expiresAt: number
}

const sessions = new Map<string, AdminSession>()

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
}

const DEFAULT_POSTS: BlogPost[] = [
  {
    id: 'sample-welcome',
    title: 'Halo! Selamat datang di buku blog Aviham',
    author: 'Avicha Putri Kanaya',
    mood: 'Strawberry',
    content:
      'Ini adalah postingan contoh publik dari server Aviham. Kamu bisa menulis cerita baru, melampirkan gambar, memilih mood ice cream favoritmu, dan langsung membagikannya agar bisa dilihat oleh semua pengunjung.',
    createdAt: '2026-12-30T10:00:00.000Z',
  },
  {
    id: 'sample-coding',
    title: 'Catatan ngoding website scrapbook & panel kontrol',
    author: 'Ahmad Ilham Kurniawan',
    mood: 'Mint',
    content:
      'Website utama sekarang berjalan di port 3008 dan Panel Kontrol Aviham di port 3009, lengkap dengan backend Bun + TypeScript agar postingan blog dan gambar galeri tersimpan di VPS untuk semua orang.',
    createdAt: '2026-12-30T11:30:00.000Z',
  },
]

const DEFAULT_SETTINGS: SiteSettings = {
  soundEnabled: true,
  theme: 'strawberry',
  announcement: '',
  updatedAt: new Date().toISOString(),
}

async function ensureStorage(): Promise<void> {
  await mkdir(UPLOADS_DIR, { recursive: true })
  if (!existsSync(BLOG_FILE)) {
    await writeJson(BLOG_FILE, DEFAULT_POSTS)
  }
  if (!existsSync(GALLERY_FILE)) {
    await writeJson(GALLERY_FILE, [])
  }
  if (!existsSync(SETTINGS_FILE)) {
    await writeJson(SETTINGS_FILE, DEFAULT_SETTINGS)
  }
}

async function readJson<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(filePath, 'utf-8')
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

async function writeJson<T>(filePath: string, value: T): Promise<void> {
  await writeFile(filePath, JSON.stringify(value, null, 2), 'utf-8')
}

function getCorsHeaders(req: Request): HeadersInit {
  const origin = req.headers.get('origin') || '*'
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token',
    'Access-Control-Max-Age': '86400',
  }
}

function jsonResponse(req: Request, payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...getCorsHeaders(req),
    },
  })
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

function extractToken(req: Request): string {
  const authHeader = req.headers.get('authorization') || ''
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim()
  }
  const xToken = (req.headers.get('x-admin-token') || '').trim()
  if (xToken) return xToken
  return ''
}

function getValidSession(req: Request): AdminSession | null {
  const token = extractToken(req)
  if (!token) return null
  const session = sessions.get(token)
  if (!session) return null
  if (Date.now() > session.expiresAt) {
    sessions.delete(token)
    return null
  }
  return session
}

function isAuthorized(req: Request): boolean {
  if (getValidSession(req)) return true
  const token = extractToken(req)
  if (ADMIN_TOKEN && token && safeEqual(token, ADMIN_TOKEN)) return true
  return false
}

function sanitizeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (!trimmed) return undefined
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/')) return trimmed
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed
  return undefined
}

function sanitizeMood(value: unknown): IceCreamMood | '' {
  const allowed: IceCreamMood[] = ['Vanilla', 'Strawberry', 'Mint', 'Matcha', 'Caramel', 'Blueberry']
  if (typeof value === 'string' && allowed.includes(value as IceCreamMood)) {
    return value as IceCreamMood
  }
  return ''
}

function sanitizeTheme(value: unknown): ThemePreset | undefined {
  const allowed: ThemePreset[] = ['strawberry', 'vanilla', 'mint']
  if (typeof value === 'string' && allowed.includes(value as ThemePreset)) {
    return value as ThemePreset
  }
  return undefined
}

async function handleUpload(req: Request): Promise<Response> {
  if (!isAuthorized(req)) {
    return jsonResponse(req, { error: 'Sesi login diperlukan. Silakan login terlebih dahulu.' }, 401)
  }

  let formData: FormData
  try {
    formData = await req.formData()
  } catch {
    return jsonResponse(req, { error: 'Invalid multipart form data' }, 400)
  }

  const file = formData.get('file')
  if (!(file instanceof File)) {
    return jsonResponse(req, { error: 'No image file provided in field "file"' }, 400)
  }

  const ext = ALLOWED_IMAGE_TYPES[file.type.toLowerCase()]
  if (!ext) {
    return jsonResponse(
      req,
      { error: 'Format gambar tidak didukung. Gunakan PNG, JPG, WEBP, GIF, atau AVIF.' },
      400,
    )
  }

  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return jsonResponse(
      req,
      { error: 'Ukuran gambar harus di antara 1 byte hingga 8 MB.' },
      400,
    )
  }

  const safeId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  const filename = `aviham-${safeId}${ext}`
  const targetPath = join(UPLOADS_DIR, filename)

  try {
    const buffer = await file.arrayBuffer()
    await Bun.write(targetPath, buffer)
    return jsonResponse(
      req,
      {
        filename,
        url: `/uploads/${filename}`,
        size: file.size,
        mimeType: file.type,
      },
      201,
    )
  } catch {
    return jsonResponse(req, { error: 'Gagal menyimpan file di VPS.' }, 500)
  }
}

async function serveUpload(req: Request, rawPath: string): Promise<Response> {
  const requested = basename(decodeURIComponent(rawPath.slice('/uploads/'.length)))
  if (!requested || !/^[a-zA-Z0-9._-]+$/.test(requested)) {
    return new Response('Invalid filename', { status: 400, headers: getCorsHeaders(req) })
  }

  const filePath = resolve(UPLOADS_DIR, requested)
  if (!filePath.startsWith(UPLOADS_DIR)) {
    return new Response('Forbidden', { status: 403, headers: getCorsHeaders(req) })
  }

  const file = Bun.file(filePath)
  if (!(await file.exists())) {
    return new Response('Not found', { status: 404, headers: getCorsHeaders(req) })
  }

  return new Response(file, {
    headers: {
      'Cache-Control': 'public, max-age=604800',
      ...getCorsHeaders(req),
    },
  })
}

async function tryRemoveLocalUpload(imageUrl?: string): Promise<void> {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return
  const safeName = basename(imageUrl.slice('/uploads/'.length))
  if (!safeName || !/^[a-zA-Z0-9._-]+$/.test(safeName)) return
  const fullPath = resolve(UPLOADS_DIR, safeName)
  if (!fullPath.startsWith(UPLOADS_DIR)) return
  try {
    await unlink(fullPath)
  } catch {
    // Ignore missing file on delete.
  }
}

async function handleApi(req: Request, url: URL): Promise<Response> {
  const path = url.pathname
  const method = req.method.toUpperCase()

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: getCorsHeaders(req) })
  }

  if (path === '/api/health' && method === 'GET') {
    return jsonResponse(req, {
      ok: true,
      service: 'aviham-server',
      authRequired: true,
      timestamp: new Date().toISOString(),
    })
  }

  // ---- Auth Endpoints ----
  if (path === '/api/auth/login' && method === 'POST') {
    let body: Record<string, unknown>
    try {
      body = (await req.json()) as Record<string, unknown>
    } catch {
      return jsonResponse(req, { error: 'Format login tidak valid.' }, 400)
    }

    const username = typeof body.username === 'string' ? body.username.trim() : ''
    const password = typeof body.password === 'string' ? body.password : ''

    if (!safeEqual(username, ADMIN_USER) || !safeEqual(password, ADMIN_PASS)) {
      return jsonResponse(req, { error: 'Username atau password salah.' }, 401)
    }

    const token = randomBytes(32).toString('hex')
    const now = Date.now()
    sessions.set(token, {
      username: ADMIN_USER,
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    })

    return jsonResponse(req, {
      ok: true,
      token,
      username: ADMIN_USER,
      expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
    })
  }

  if (path === '/api/auth/me' && method === 'GET') {
    const session = getValidSession(req)
    if (session) {
      return jsonResponse(req, { authenticated: true, username: session.username })
    }
    if (ADMIN_TOKEN && isAuthorized(req)) {
      return jsonResponse(req, { authenticated: true, username: ADMIN_USER })
    }
    return jsonResponse(req, { authenticated: false }, 401)
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    const token = extractToken(req)
    if (token) sessions.delete(token)
    return jsonResponse(req, { ok: true })
  }

  if (path === '/api/upload' && method === 'POST') {
    return handleUpload(req)
  }

  // ---- Blog Endpoints ----
  if (path === '/api/blog' && method === 'GET') {
    const posts = await readJson<BlogPost[]>(BLOG_FILE, DEFAULT_POSTS)
    return jsonResponse(req, posts)
  }

  if (path === '/api/blog' && method === 'POST') {
    if (!isAuthorized(req)) {
      return jsonResponse(req, { error: 'Sesi login diperlukan. Silakan login terlebih dahulu.' }, 401)
    }

    let body: Record<string, unknown>
    try {
      body = (await req.json()) as Record<string, unknown>
    } catch {
      return jsonResponse(req, { error: 'Invalid JSON body' }, 400)
    }

    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : ''
    const author =
      typeof body.author === 'string' && body.author.trim()
        ? body.author.trim().slice(0, 60)
        : 'Anonim'
    const content = typeof body.content === 'string' ? body.content.trim().slice(0, 10000) : ''
    const mood = sanitizeMood(body.mood)
    const imageUrl = sanitizeUrl(body.imageUrl)

    if (!title || !content) {
      return jsonResponse(req, { error: 'Judul dan isi blog wajib diisi.' }, 400)
    }

    const newPost: BlogPost = {
      id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      author,
      mood,
      content,
      imageUrl,
      createdAt: new Date().toISOString(),
    }

    const posts = await readJson<BlogPost[]>(BLOG_FILE, [])
    posts.unshift(newPost)
    await writeJson(BLOG_FILE, posts)
    return jsonResponse(req, newPost, 201)
  }

  if (path.startsWith('/api/blog/') && method === 'DELETE') {
    if (!isAuthorized(req)) {
      return jsonResponse(req, { error: 'Sesi login diperlukan. Silakan login terlebih dahulu.' }, 401)
    }

    const id = decodeURIComponent(path.slice('/api/blog/'.length))
    const posts = await readJson<BlogPost[]>(BLOG_FILE, [])
    const target = posts.find((item) => item.id === id)
    if (!target) {
      return jsonResponse(req, { error: 'Postingan tidak ditemukan.' }, 404)
    }

    const next = posts.filter((item) => item.id !== id)
    await writeJson(BLOG_FILE, next)
    await tryRemoveLocalUpload(target.imageUrl)
    return jsonResponse(req, { ok: true, id })
  }

  // ---- Gallery Endpoints ----
  if (path === '/api/gallery' && method === 'GET') {
    const items = await readJson<GalleryItem[]>(GALLERY_FILE, [])
    return jsonResponse(req, items)
  }

  if (path === '/api/gallery' && method === 'POST') {
    if (!isAuthorized(req)) {
      return jsonResponse(req, { error: 'Sesi login diperlukan. Silakan login terlebih dahulu.' }, 401)
    }

    let body: Record<string, unknown>
    try {
      body = (await req.json()) as Record<string, unknown>
    } catch {
      return jsonResponse(req, { error: 'Invalid JSON body' }, 400)
    }

    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : ''
    const maker =
      typeof body.maker === 'string' && body.maker.trim()
        ? body.maker.trim().slice(0, 60)
        : 'Aviham'
    const description =
      typeof body.description === 'string' && body.description.trim()
        ? body.description.trim().slice(0, 300)
        : title
    const imageUrl = sanitizeUrl(body.imageUrl)

    if (!title || !imageUrl) {
      return jsonResponse(req, { error: 'Judul dan URL gambar wajib diisi.' }, 400)
    }

    const newItem: GalleryItem = {
      id: `gal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      maker,
      description,
      imageUrl,
      createdAt: new Date().toISOString(),
    }

    const items = await readJson<GalleryItem[]>(GALLERY_FILE, [])
    items.unshift(newItem)
    await writeJson(GALLERY_FILE, items)
    return jsonResponse(req, newItem, 201)
  }

  if (path.startsWith('/api/gallery/') && method === 'DELETE') {
    if (!isAuthorized(req)) {
      return jsonResponse(req, { error: 'Sesi login diperlukan. Silakan login terlebih dahulu.' }, 401)
    }

    const id = decodeURIComponent(path.slice('/api/gallery/'.length))
    const items = await readJson<GalleryItem[]>(GALLERY_FILE, [])
    const target = items.find((item) => item.id === id)
    if (!target) {
      return jsonResponse(req, { error: 'Item gallery tidak ditemukan.' }, 404)
    }

    const next = items.filter((item) => item.id !== id)
    await writeJson(GALLERY_FILE, next)
    await tryRemoveLocalUpload(target.imageUrl)
    return jsonResponse(req, { ok: true, id })
  }

  // ---- Site Settings Endpoints ----
  if (path === '/api/settings' && method === 'GET') {
    const settings = await readJson<SiteSettings>(SETTINGS_FILE, DEFAULT_SETTINGS)
    return jsonResponse(req, settings)
  }

  if (path === '/api/settings' && method === 'PATCH') {
    if (!isAuthorized(req)) {
      return jsonResponse(req, { error: 'Sesi login diperlukan. Silakan login terlebih dahulu.' }, 401)
    }

    let body: Record<string, unknown>
    try {
      body = (await req.json()) as Record<string, unknown>
    } catch {
      return jsonResponse(req, { error: 'Invalid JSON body' }, 400)
    }

    const current = await readJson<SiteSettings>(SETTINGS_FILE, DEFAULT_SETTINGS)
    const next: SiteSettings = {
      soundEnabled:
        typeof body.soundEnabled === 'boolean' ? body.soundEnabled : current.soundEnabled,
      theme: sanitizeTheme(body.theme) ?? current.theme,
      announcement:
        typeof body.announcement === 'string'
          ? body.announcement.trim().slice(0, 220)
          : current.announcement,
      updatedAt: new Date().toISOString(),
    }

    await writeJson(SETTINGS_FILE, next)
    return jsonResponse(req, next)
  }

  return jsonResponse(req, { error: 'API route not found' }, 404)
}

async function serveStatic(baseDir: string, pathname: string, fallbackFile: string): Promise<Response> {
  const cleanPath = pathname === '/' ? `/${fallbackFile}` : pathname
  const candidate = resolve(baseDir, `.${cleanPath}`)

  if (candidate.startsWith(baseDir)) {
    const file = Bun.file(candidate)
    if (await file.exists()) {
      return new Response(file)
    }
  }

  // SPA fallback only for extensionless routes (e.g. /gallery, /about)
  if (!extname(pathname)) {
    const fallback = Bun.file(join(baseDir, fallbackFile))
    if (await fallback.exists()) {
      return new Response(fallback)
    }
  }

  return new Response('Not found', { status: 404 })
}

async function main(): Promise<void> {
  await ensureStorage()

  if (API_ONLY) {
    Bun.serve({
      port: API_PORT,
      hostname: '0.0.0.0',
      async fetch(req) {
        const url = new URL(req.url)
        if (url.pathname.startsWith('/api/')) return handleApi(req, url)
        if (url.pathname.startsWith('/uploads/')) return serveUpload(req, url.pathname)
        return jsonResponse(req, { ok: true, service: 'aviham-vps-api (api-only mode)' })
      },
    })
    console.log(`[aviham-api] Listening on http://0.0.0.0:${API_PORT}`)
    console.log(`[aviham-api] Data & uploads stored in: ${DATA_DIR}`)
    return
  }

  // Main Website Server (port 3008): serves dist/ (index.html, blog.html) + /api + /uploads
  Bun.serve({
    port: WEB_PORT,
    hostname: '0.0.0.0',
    async fetch(req) {
      const url = new URL(req.url)
      if (url.pathname.startsWith('/api/')) return handleApi(req, url)
      if (url.pathname.startsWith('/uploads/')) return serveUpload(req, url.pathname)
      if (url.pathname === '/blog') return serveStatic(DIST_WEB_DIR, '/blog.html', 'blog.html')
      return serveStatic(DIST_WEB_DIR, url.pathname, 'index.html')
    },
  })

  // Control Panel Server (port 3009): serves dist-panel/ (panel.html) + /api + /uploads
  Bun.serve({
    port: PANEL_PORT,
    hostname: '0.0.0.0',
    async fetch(req) {
      const url = new URL(req.url)
      if (url.pathname.startsWith('/api/')) return handleApi(req, url)
      if (url.pathname.startsWith('/uploads/')) return serveUpload(req, url.pathname)
      return serveStatic(DIST_PANEL_DIR, url.pathname, 'panel.html')
    },
  })

  console.log(`[aviham] Website running on       http://0.0.0.0:${WEB_PORT}`)
  console.log(`[aviham] Control Panel running on http://0.0.0.0:${PANEL_PORT}`)
  console.log(`[aviham] Public storage dir:      ${DATA_DIR}`)
}

void main()
