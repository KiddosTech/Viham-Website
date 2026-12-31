import type { BlogPost, GalleryItem, SiteSettings, UploadResponse } from './types'

const TOKEN_STORAGE_KEY = 'aviham-admin-token'
const SETTINGS_LOCAL_KEY = 'aviham-local-settings-v1'

export function getStoredAdminToken(): string {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredAdminToken(token: string): void {
  try {
    const clean = token.trim()
    if (clean) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, clean)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage errors.
  }
}

function buildHeaders(extra?: HeadersInit, adminToken?: string): Headers {
  const headers = new Headers(extra)
  const token = (adminToken ?? getStoredAdminToken()).trim()
  if (token) {
    headers.set('X-Admin-Token', token)
  }
  return headers
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string }
    if (typeof data.error === 'string' && data.error.trim()) return data.error
  } catch {
    // Ignore JSON parse failures.
  }
  return fallback
}

export async function checkApiHealth(): Promise<{ ok: boolean; authRequired: boolean }> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' })
    if (!res.ok) return { ok: false, authRequired: true }
    const data = (await res.json()) as { ok?: boolean; authRequired?: boolean }
    return { ok: Boolean(data.ok), authRequired: Boolean(data.authRequired) }
  } catch {
    return { ok: false, authRequired: true }
  }
}

export async function loginAdmin(
  username: string,
  password: string,
): Promise<{ ok: boolean; token: string; username: string }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Username atau password salah.'))
  }
  const data = (await res.json()) as { ok: boolean; token: string; username: string }
  setStoredAdminToken(data.token)
  return data
}

export async function checkAdminSession(
  adminToken?: string,
): Promise<{ authenticated: boolean; username?: string }> {
  try {
    const token = (adminToken ?? getStoredAdminToken()).trim()
    if (!token) return { authenticated: false }
    const res = await fetch('/api/auth/me', {
      headers: buildHeaders(undefined, token),
      cache: 'no-store',
    })
    if (!res.ok) return { authenticated: false }
    const data = (await res.json()) as { authenticated?: boolean; username?: string }
    return { authenticated: Boolean(data.authenticated), username: data.username }
  } catch {
    return { authenticated: false }
  }
}

export async function logoutAdmin(adminToken?: string): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: buildHeaders(undefined, adminToken),
    })
  } catch {
    // Ignore logout network failures.
  } finally {
    setStoredAdminToken('')
  }
}

export async function uploadImageFile(file: File, adminToken?: string): Promise<UploadResponse> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: buildHeaders(undefined, adminToken),
    body: form,
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Gagal mengunggah gambar ke server.'))
  }
  return (await res.json()) as UploadResponse
}

export async function fetchBlogPosts(): Promise<BlogPost[]> {
  const res = await fetch('/api/blog', { cache: 'no-store' })
  if (!res.ok) throw new Error('Gagal memuat daftar blog.')
  return (await res.json()) as BlogPost[]
}

export async function createBlogPost(
  payload: Omit<BlogPost, 'id' | 'createdAt'>,
  adminToken?: string,
): Promise<BlogPost> {
  const res = await fetch('/api/blog', {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }, adminToken),
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Gagal menyimpan postingan blog.'))
  }
  return (await res.json()) as BlogPost
}

export async function deleteBlogPostApi(id: string, adminToken?: string): Promise<void> {
  const res = await fetch(`/api/blog/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: buildHeaders(undefined, adminToken),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Gagal menghapus postingan blog.'))
  }
}

export async function fetchGalleryItems(): Promise<GalleryItem[]> {
  const res = await fetch('/api/gallery', { cache: 'no-store' })
  if (!res.ok) throw new Error('Gagal memuat item gallery tambahan.')
  return (await res.json()) as GalleryItem[]
}

export async function createGalleryItem(
  payload: Omit<GalleryItem, 'id' | 'createdAt'>,
  adminToken?: string,
): Promise<GalleryItem> {
  const res = await fetch('/api/gallery', {
    method: 'POST',
    headers: buildHeaders({ 'Content-Type': 'application/json' }, adminToken),
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Gagal menambahkan item gallery.'))
  }
  return (await res.json()) as GalleryItem
}

export async function deleteGalleryItemApi(id: string, adminToken?: string): Promise<void> {
  const res = await fetch(`/api/gallery/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: buildHeaders(undefined, adminToken),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Gagal menghapus item gallery.'))
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const res = await fetch('/api/settings', { cache: 'no-store' })
  if (!res.ok) throw new Error('Gagal memuat pengaturan website.')
  const data = (await res.json()) as SiteSettings
  saveLocalSettings(data)
  return data
}

export async function updateSiteSettings(
  payload: Partial<Pick<SiteSettings, 'soundEnabled' | 'theme' | 'announcement'>>,
  adminToken?: string,
): Promise<SiteSettings> {
  const res = await fetch('/api/settings', {
    method: 'PATCH',
    headers: buildHeaders({ 'Content-Type': 'application/json' }, adminToken),
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Gagal memperbarui pengaturan website.'))
  }
  const data = (await res.json()) as SiteSettings
  saveLocalSettings(data)
  return data
}

export function loadLocalSettings(): SiteSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_LOCAL_KEY)
    if (raw) {
      return JSON.parse(raw) as SiteSettings
    }
  } catch {
    // Ignore parse/storage errors.
  }
  return {
    soundEnabled: true,
    theme: 'strawberry',
    announcement: '',
    updatedAt: new Date().toISOString(),
  }
}

export function saveLocalSettings(settings: SiteSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_LOCAL_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage errors.
  }
}

export function clearLocalSettings(): void {
  try {
    window.localStorage.removeItem(SETTINGS_LOCAL_KEY)
  } catch {
    // Ignore storage errors.
  }
}
