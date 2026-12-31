<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  checkAdminSession,
  checkApiHealth,
  clearLocalSettings,
  createBlogPost,
  createGalleryItem,
  deleteBlogPostApi,
  deleteGalleryItemApi,
  fetchBlogPosts,
  fetchGalleryItems,
  fetchSiteSettings,
  getStoredAdminToken,
  loadLocalSettings,
  loginAdmin,
  logoutAdmin,
  saveLocalSettings,
  updateSiteSettings,
  uploadImageFile,
} from '../lib/api'
import {
  COPYRIGHT_TEXT,
  MOOD_OPTIONS,
  type BlogPost,
  type GalleryItem,
  type IceCreamMood,
  type SiteSettings,
  type ThemePreset,
} from '../lib/types'

type UploadTarget = 'gallery' | 'blog'

const serverOnline = ref(false)
const authChecking = ref(true)
const isAuthenticated = ref(false)
const currentUser = ref('')

// Login form state
const loginUsername = ref('')
const loginPassword = ref('')
const showPassword = ref(false)
const loginLoading = ref(false)
const loginError = ref('')

const settings = ref<SiteSettings>(loadLocalSettings())
const blogPosts = ref<BlogPost[]>([])
const galleryItems = ref<GalleryItem[]>([])

const activeTab = ref<'upload' | 'settings' | 'manage'>('upload')

// Upload form state
const uploadTarget = ref<UploadTarget>('gallery')
const uploadTitle = ref('')
const uploadMaker = ref<'Avicha Putri Kanaya' | 'Ahmad Ilham Kurniawan' | 'Custom'>('Avicha Putri Kanaya')
const customMaker = ref('')
const uploadCaption = ref('')
const uploadMood = ref<IceCreamMood | ''>('Strawberry')
const uploadBlogContent = ref('')
const uploadFile = ref<File | null>(null)
const uploadPreview = ref('')
const fileInputRef = ref<HTMLInputElement | null>(null)
const uploading = ref(false)

const statusMessage = ref('')
const errorMessage = ref('')

const mainSiteOrigin = computed(() => {
  if (typeof window === 'undefined') return 'http://localhost:3008'
  const protocol = window.location.protocol
  const host = window.location.hostname || 'localhost'
  return `${protocol}//${host}:3008`
})

const resolvedMaker = computed(() => {
  if (uploadMaker.value === 'Custom') return customMaker.value.trim() || 'Aviham'
  return uploadMaker.value
})

function notify(message: string) {
  errorMessage.value = ''
  statusMessage.value = message
  window.setTimeout(() => {
    if (statusMessage.value === message) statusMessage.value = ''
  }, 3800)
}

function notifyError(message: string) {
  statusMessage.value = ''
  errorMessage.value = message
}

async function refreshAll() {
  const health = await checkApiHealth()
  serverOnline.value = health.ok

  if (!health.ok) return

  const [blogRes, galleryRes, settingsRes] = await Promise.allSettled([
    fetchBlogPosts(),
    fetchGalleryItems(),
    fetchSiteSettings(),
  ])

  if (blogRes.status === 'fulfilled') blogPosts.value = blogRes.value
  if (galleryRes.status === 'fulfilled') galleryItems.value = galleryRes.value
  if (settingsRes.status === 'fulfilled') settings.value = settingsRes.value
}

async function verifySession() {
  authChecking.value = true
  try {
    const health = await checkApiHealth()
    serverOnline.value = health.ok

    const token = getStoredAdminToken()
    if (!token || !health.ok) {
      isAuthenticated.value = false
      currentUser.value = ''
      return
    }

    const session = await checkAdminSession(token)
    if (session.authenticated) {
      isAuthenticated.value = true
      currentUser.value = session.username || 'admin'
      await refreshAll()
    } else {
      isAuthenticated.value = false
      currentUser.value = ''
    }
  } finally {
    authChecking.value = false
  }
}

async function handleLogin() {
  loginError.value = ''
  const user = loginUsername.value.trim()
  const pass = loginPassword.value

  if (!user || !pass) {
    loginError.value = 'Username dan password wajib diisi.'
    return
  }

  loginLoading.value = true
  try {
    const result = await loginAdmin(user, pass)
    isAuthenticated.value = true
    currentUser.value = result.username
    loginPassword.value = ''
    await refreshAll()
    notify(`Selamat datang, ${result.username}!`)
  } catch (err) {
    loginError.value = err instanceof Error ? err.message : 'Gagal login ke panel.'
  } finally {
    loginLoading.value = false
  }
}

async function handleLogout() {
  await logoutAdmin()
  isAuthenticated.value = false
  currentUser.value = ''
  loginPassword.value = ''
  loginError.value = ''
  statusMessage.value = ''
  errorMessage.value = ''
}

function handleAuthFailure(err: unknown, fallback: string) {
  const message = err instanceof Error ? err.message : fallback
  if (message.toLowerCase().includes('sesi login') || message.toLowerCase().includes('unauthorized')) {
    isAuthenticated.value = false
    currentUser.value = ''
    loginError.value = 'Sesi login berakhir. Silakan login kembali.'
    return
  }
  notifyError(message)
}

onMounted(() => {
  void verifySession()
})

onUnmounted(() => {
  if (uploadPreview.value.startsWith('blob:')) {
    URL.revokeObjectURL(uploadPreview.value)
  }
})

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  errorMessage.value = ''

  if (!file) {
    clearUploadFile()
    return
  }
  if (!file.type.startsWith('image/')) {
    notifyError('Pilih file gambar (PNG, JPG, WEBP, GIF, atau AVIF).')
    clearUploadFile()
    return
  }
  if (file.size > 8 * 1024 * 1024) {
    notifyError('Ukuran gambar maksimal 8 MB.')
    clearUploadFile()
    return
  }

  if (uploadPreview.value.startsWith('blob:')) {
    URL.revokeObjectURL(uploadPreview.value)
  }
  uploadFile.value = file
  uploadPreview.value = URL.createObjectURL(file)
}

function clearUploadFile() {
  if (uploadPreview.value.startsWith('blob:')) {
    URL.revokeObjectURL(uploadPreview.value)
  }
  uploadFile.value = null
  uploadPreview.value = ''
  if (fileInputRef.value) fileInputRef.value.value = ''
}

async function submitUpload() {
  const cleanTitle = uploadTitle.value.trim()
  if (!cleanTitle) {
    notifyError('Judul wajib diisi.')
    return
  }
  if (uploadTarget.value === 'gallery' && !uploadFile.value) {
    notifyError('Pilih file gambar terlebih dahulu untuk Gallery.')
    return
  }
  if (!serverOnline.value) {
    notifyError('Server panel belum aktif. Jalankan "bun run start" terlebih dahulu.')
    return
  }

  uploading.value = true

  try {
    let imageUrl: string | undefined
    if (uploadFile.value) {
      const uploaded = await uploadImageFile(uploadFile.value)
      imageUrl = uploaded.url
    }

    if (uploadTarget.value === 'gallery') {
      const item = await createGalleryItem({
        title: cleanTitle,
        maker: resolvedMaker.value,
        description: uploadCaption.value.trim() || cleanTitle,
        imageUrl: imageUrl!,
      })
      galleryItems.value.unshift(item)
      notify('Gambar berhasil diunggah dan ditambahkan ke Gallery publik!')
    } else {
      const post = await createBlogPost({
        title: cleanTitle,
        author: resolvedMaker.value,
        mood: uploadMood.value,
        content: uploadBlogContent.value.trim() || uploadCaption.value.trim() || cleanTitle,
        imageUrl,
      })
      blogPosts.value.unshift(post)
      notify(imageUrl ? 'Gambar & postingan berhasil diterbitkan ke Blog publik!' : 'Postingan blog berhasil diterbitkan!')
    }

    uploadTitle.value = ''
    uploadCaption.value = ''
    uploadBlogContent.value = ''
    if (uploadMaker.value === 'Custom') customMaker.value = ''
    clearUploadFile()
  } catch (err) {
    handleAuthFailure(err, 'Gagal mengunggah gambar.')
  } finally {
    uploading.value = false
  }
}

async function toggleSound() {
  const nextValue = !settings.value.soundEnabled
  settings.value = {
    ...settings.value,
    soundEnabled: nextValue,
    updatedAt: new Date().toISOString(),
  }
  saveLocalSettings(settings.value)

  if (serverOnline.value) {
    try {
      const updated = await updateSiteSettings({ soundEnabled: nextValue })
      settings.value = updated
      notify(`Suara SFX ${nextValue ? 'diaktifkan' : 'dinonaktifkan'} di server & lokal.`)
    } catch (err) {
      handleAuthFailure(err, 'Gagal menyimpan pengaturan suara.')
    }
  } else {
    notify(`Suara SFX ${nextValue ? 'diaktifkan' : 'dinonaktifkan'} secara lokal.`)
  }
}

async function setTheme(theme: ThemePreset) {
  settings.value = {
    ...settings.value,
    theme,
    updatedAt: new Date().toISOString(),
  }
  saveLocalSettings(settings.value)

  if (serverOnline.value) {
    try {
      const updated = await updateSiteSettings({ theme })
      settings.value = updated
      notify(`Tema diubah ke "${theme}".`)
    } catch (err) {
      handleAuthFailure(err, 'Gagal menyimpan tema.')
    }
  } else {
    notify(`Tema lokal diubah ke "${theme}".`)
  }
}

async function saveAnnouncement() {
  saveLocalSettings(settings.value)
  if (!serverOnline.value) {
    notify('Pengumuman disimpan lokal (server offline).')
    return
  }
  try {
    const updated = await updateSiteSettings({ announcement: settings.value.announcement })
    settings.value = updated
    notify('Pengumuman website berhasil diperbarui!')
  } catch (err) {
    handleAuthFailure(err, 'Gagal menyimpan pengumuman.')
  }
}

async function handleDeleteBlog(id: string) {
  try {
    await deleteBlogPostApi(id)
    blogPosts.value = blogPosts.value.filter((p) => p.id !== id)
    notify('Postingan blog dihapus.')
  } catch (err) {
    handleAuthFailure(err, 'Gagal menghapus postingan blog.')
  }
}

async function handleDeleteGallery(id: string) {
  try {
    await deleteGalleryItemApi(id)
    galleryItems.value = galleryItems.value.filter((g) => g.id !== id)
    notify('Item gallery dihapus.')
  } catch (err) {
    handleAuthFailure(err, 'Gagal menghapus item gallery.')
  }
}

function resetLocalPreferences() {
  clearLocalSettings()
  settings.value = loadLocalSettings()
  notify('Pengaturan lokal browser berhasil di-reset.')
}

function exportBackupJson() {
  const payload = {
    exportedAt: new Date().toISOString(),
    settings: settings.value,
    galleryItems: galleryItems.value,
    blogPosts: blogPosts.value,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `aviham-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  notify('Backup JSON berhasil diunduh!')
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}
</script>

<template>
  <!-- Loading session check -->
  <div v-if="authChecking" class="paper-grid flex min-h-screen items-center justify-center p-4">
    <div class="scrapbook-card rounded-3xl px-8 py-6 text-center">
      <p class="text-lg font-extrabold text-[#5c403e]">Memuat Panel Kontrol Aviham...</p>
    </div>
  </div>

  <!-- Login Screen -->
  <div v-else-if="!isAuthenticated" class="paper-grid flex min-h-screen flex-col">
    <main class="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-3 py-8 sm:px-4 sm:py-12">
      <section class="scrapbook-card relative w-full rounded-3xl p-5 sm:p-8">
        <span class="scrapbook-tape -top-3 left-1/2 -translate-x-1/2 -rotate-1" aria-hidden="true"></span>

        <div class="mb-6 text-center">
          <div class="mx-auto mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#f0b2c8] bg-[#ffe3ec] text-3xl shadow-sm">
            🍨
          </div>
          <p class="font-hand text-lg text-[#b94e76]">panel kontrol</p>
          <h1 class="text-2xl font-extrabold text-[#5c403e]">Login Admin Aviham</h1>
          <p class="mt-1 text-xs font-semibold text-[#8c6b67]">
            Masuk untuk mengelola Gallery, Blog, dan pengaturan website.
          </p>
        </div>

        <div
          v-if="!serverOnline"
          class="mb-4 rounded-xl border border-[#ecd29b] bg-[#fff3d6] px-3.5 py-2.5 text-xs font-bold text-[#8a5628]"
        >
          Server belum terhubung. Pastikan sudah menjalankan <code>bun run start</code>.
        </div>

        <div
          v-if="loginError"
          class="mb-4 rounded-xl border border-[#f0b2c8] bg-[#ffe6ec] px-3.5 py-2.5 text-xs font-bold text-[#a13457]"
        >
          {{ loginError }}
        </div>

        <form class="space-y-4" @submit.prevent="handleLogin">
          <div>
            <label for="login-username" class="mb-1.5 block text-sm font-bold text-[#5c403e]">
              Username
            </label>
            <input
              id="login-username"
              v-model="loginUsername"
              type="text"
              autocomplete="username"
              placeholder="admin"
              class="w-full rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2.5 text-base text-[#5c403e] focus:border-[#e68fb0] focus:outline-none sm:text-sm"
            />
          </div>

          <div>
            <label for="login-password" class="mb-1.5 block text-sm font-bold text-[#5c403e]">
              Password
            </label>
            <div class="relative">
              <input
                id="login-password"
                v-model="loginPassword"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="Masukkan password"
                class="w-full rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2.5 pr-20 text-base text-[#5c403e] focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-bold text-[#9c3f63] hover:bg-[#ffe3ec]"
                @click="showPassword = !showPassword"
              >
                {{ showPassword ? 'Sembunyi' : 'Lihat' }}
              </button>
            </div>
          </div>

          <button
            type="submit"
            :disabled="loginLoading"
            class="w-full rounded-full border-2 border-[#d97c9f] bg-[#ffdbe7] px-6 py-3 text-sm font-extrabold text-[#5c3642] shadow-[3px_4px_0_rgba(185,78,118,0.28)] transition hover:-translate-y-0.5 hover:bg-[#ffcce0] disabled:opacity-60"
          >
            {{ loginLoading ? 'Memeriksa login...' : 'Masuk ke Panel' }}
          </button>
        </form>

        <div class="mt-6 border-t border-dashed border-[#ebd0c7] pt-4 text-center">
          <a
            :href="mainSiteOrigin"
            class="text-xs font-bold text-[#8c6b67] transition hover:text-[#9c3f63] hover:underline"
          >
            ← Kembali ke Website Utama (3008)
          </a>
        </div>
      </section>
    </main>

    <footer class="footer">
      <p class="font-semibold text-[#ffe8ed]">{{ COPYRIGHT_TEXT }}</p>
    </footer>
  </div>

  <!-- Authenticated Panel Dashboard -->
  <div v-else class="paper-grid flex min-h-screen flex-col">
    <!-- Top Header -->
    <header class="sticky top-0 z-20 border-b border-[#ecd0c8] bg-[#fffaf5]/95 backdrop-blur-sm">
      <div class="mx-auto flex max-w-6xl flex-col gap-2.5 px-3 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-6 sm:py-3">
        <div class="flex items-center justify-between gap-2.5 sm:justify-start">
          <div class="flex items-center gap-2.5">
            <span class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#f0b2c8] bg-[#ffe3ec] text-lg">
              🍨
            </span>
            <div class="min-w-0">
              <h1 class="truncate text-base font-extrabold leading-tight text-[#5c403e] sm:text-lg">
                Panel Kontrol Aviham
              </h1>
              <p class="truncate text-[11px] font-semibold text-[#8c6b67]">Port 3009 · Login: {{ currentUser || 'admin' }}</p>
            </div>
          </div>
          <span
            class="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold sm:hidden"
            :class="serverOnline ? 'border-[#a7d4ba] bg-[#e3f3ea] text-[#2f5e48]' : 'border-[#ecd29b] bg-[#fff3d6] text-[#8a5628]'"
          >
            <span class="h-2 w-2 rounded-full" :class="serverOnline ? 'bg-[#3b8c66]' : 'bg-[#c98b2c]'"></span>
            {{ serverOnline ? 'Terhubung' : 'Offline' }}
          </span>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <span
            class="hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold sm:inline-flex"
            :class="serverOnline ? 'border-[#a7d4ba] bg-[#e3f3ea] text-[#2f5e48]' : 'border-[#ecd29b] bg-[#fff3d6] text-[#8a5628]'"
          >
            <span class="h-2 w-2 rounded-full" :class="serverOnline ? 'bg-[#3b8c66]' : 'bg-[#c98b2c]'"></span>
            {{ serverOnline ? 'Terhubung' : 'Offline' }}
          </span>
          <a
            :href="mainSiteOrigin"
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-full border border-[#d97c9f] bg-[#ffdbe7] px-3 py-1.5 text-xs font-extrabold text-[#5c3642] transition hover:bg-[#ffcce0] sm:px-3.5"
          >
            Buka Website (3008) ↗
          </a>
          <button
            type="button"
            class="rounded-full border border-[#e3c3ba] bg-white px-3 py-1.5 text-xs font-extrabold text-[#7a5b58] transition hover:border-[#e68fb0] hover:bg-[#ffeef3] hover:text-[#9c3f63] sm:px-3.5"
            @click="handleLogout"
          >
            Logout
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-3 pb-14 pt-5 sm:px-6 sm:pb-16 sm:pt-8">
      <!-- Quick stats & site links -->
      <section class="mb-6 grid grid-cols-2 gap-3 sm:mb-7 sm:gap-4 lg:grid-cols-4">
        <div class="rounded-2xl border-2 border-[#f0b2c8] bg-[#fffdf9] p-3.5 shadow-sm sm:p-4">
          <p class="text-[11px] font-bold text-[#9c3f63] sm:text-xs">Artikel Blog Publik</p>
          <p class="mt-1 text-2xl font-extrabold text-[#5c403e] sm:text-3xl">{{ blogPosts.length }}</p>
        </div>
        <div class="rounded-2xl border-2 border-[#a7d4ba] bg-[#fffdf9] p-3.5 shadow-sm sm:p-4">
          <p class="text-[11px] font-bold text-[#2f5e48] sm:text-xs">Upload Gallery Publik</p>
          <p class="mt-1 text-2xl font-extrabold text-[#5c403e] sm:text-3xl">{{ galleryItems.length }}</p>
        </div>
        <div class="rounded-2xl border-2 border-[#ecd29b] bg-[#fffdf9] p-3.5 shadow-sm sm:p-4">
          <p class="text-[11px] font-bold text-[#8a5628] sm:text-xs">Status SFX / Suara</p>
          <p class="mt-1 text-lg font-extrabold text-[#5c403e] sm:text-2xl">
            {{ settings.soundEnabled ? 'Aktif ♪' : 'Nonaktif ×' }}
          </p>
        </div>
        <div class="rounded-2xl border-2 border-[#e3c3ba] bg-[#fffdf9] p-3.5 shadow-sm sm:p-4">
          <p class="text-[11px] font-bold text-[#7a5b58] sm:text-xs">Tautan Cepat (3008)</p>
          <div class="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold sm:text-xs">
            <a :href="`${mainSiteOrigin}/`" target="_blank" rel="noopener noreferrer" class="rounded-full bg-[#ffeef3] px-2.5 py-0.5 text-[#9c3f63] hover:underline">Home</a>
            <a :href="`${mainSiteOrigin}/gallery`" target="_blank" rel="noopener noreferrer" class="rounded-full bg-[#e3f3ea] px-2.5 py-0.5 text-[#2f5e48] hover:underline">Gallery</a>
            <a :href="`${mainSiteOrigin}/about`" target="_blank" rel="noopener noreferrer" class="rounded-full bg-[#fff3d6] px-2.5 py-0.5 text-[#8a5628] hover:underline">About</a>
            <a :href="`${mainSiteOrigin}/blog.html`" target="_blank" rel="noopener noreferrer" class="rounded-full bg-[#f3e8ff] px-2.5 py-0.5 text-[#6b3fa0] hover:underline">Blog</a>
          </div>
        </div>
      </section>

      <!-- Feedback banners -->
      <div v-if="statusMessage" class="mb-5 rounded-xl border border-[#a7d4ba] bg-[#e3f3ea] px-4 py-3 text-sm font-bold text-[#2f5e48]">
        {{ statusMessage }}
      </div>
      <div v-if="errorMessage" class="mb-5 rounded-xl border border-[#f0b2c8] bg-[#ffe6ec] px-4 py-3 text-sm font-bold text-[#a13457]">
        {{ errorMessage }}
      </div>

      <!-- Tab Switcher -->
      <div class="mb-5 flex flex-wrap gap-2 sm:mb-6">
        <button
          type="button"
          class="rounded-full border-2 px-3.5 py-2 text-xs font-extrabold transition sm:px-5 sm:text-sm"
          :class="activeTab === 'upload' ? 'border-[#d97c9f] bg-[#ffdbe7] text-[#5c3642]' : 'border-[#e5c9c0] bg-[#fffdf9] text-[#7a5b58] hover:border-[#e68fb0]'"
          @click="activeTab = 'upload'"
        >
          1. Upload Gambar
        </button>
        <button
          type="button"
          class="rounded-full border-2 px-3.5 py-2 text-xs font-extrabold transition sm:px-5 sm:text-sm"
          :class="activeTab === 'settings' ? 'border-[#7bb898] bg-[#e5f5ec] text-[#2d5944]' : 'border-[#e5c9c0] bg-[#fffdf9] text-[#7a5b58] hover:border-[#7bb898]'"
          @click="activeTab = 'settings'"
        >
          2. Kontrol Website
        </button>
        <button
          type="button"
          class="rounded-full border-2 px-3.5 py-2 text-xs font-extrabold transition sm:px-5 sm:text-sm"
          :class="activeTab === 'manage' ? 'border-[#d9b06c] bg-[#fff3d6] text-[#7d5019]' : 'border-[#e5c9c0] bg-[#fffdf9] text-[#7a5b58] hover:border-[#d9b06c]'"
          @click="activeTab = 'manage'"
        >
          3. Kelola Konten &amp; Backup
        </button>
      </div>

      <!-- TAB 1: UPLOAD GAMBAR -->
      <section v-if="activeTab === 'upload'" class="scrapbook-card rounded-3xl p-4 sm:p-8">
        <span class="scrapbook-tape -top-3 left-8 -rotate-2" aria-hidden="true"></span>
        <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="font-hand text-lg text-[#b94e76]">publik ke VPS</p>
            <h2 class="text-2xl font-extrabold text-[#5c403e]">Upload Gambar ke Gallery atau Blog</h2>
          </div>
          <div class="flex rounded-full border-2 border-[#ebd0c7] bg-[#fffaf5] p-1">
            <button
              type="button"
              class="rounded-full px-4 py-1.5 text-xs font-extrabold transition"
              :class="uploadTarget === 'gallery' ? 'bg-[#ffdbe7] text-[#5c3642]' : 'text-[#7a5b58]'"
              @click="uploadTarget = 'gallery'"
            >
              Ke Gallery
            </button>
            <button
              type="button"
              class="rounded-full px-4 py-1.5 text-xs font-extrabold transition"
              :class="uploadTarget === 'blog' ? 'bg-[#e5f5ec] text-[#2d5944]' : 'text-[#7a5b58]'"
              @click="uploadTarget = 'blog'"
            >
              Ke Blog
            </button>
          </div>
        </div>

        <form class="grid gap-6 lg:grid-cols-12" @submit.prevent="submitUpload">
          <div class="space-y-4 lg:col-span-7">
            <div>
              <label for="panel-title" class="mb-1.5 block text-sm font-bold text-[#5c403e]">
                Judul {{ uploadTarget === 'gallery' ? 'Gambar' : 'Postingan Blog' }}
              </label>
              <input
                id="panel-title"
                v-model="uploadTitle"
                type="text"
                maxlength="140"
                placeholder="Contoh: Ilustrasi baru Avicha & Ilham"
                class="w-full rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2.5 text-base text-[#5c403e] focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <span class="mb-1.5 block text-sm font-bold text-[#5c403e]">Pembuat / Penulis</span>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="option in (['Avicha Putri Kanaya', 'Ahmad Ilham Kurniawan', 'Custom'] as const)"
                  :key="option"
                  type="button"
                  class="rounded-full border px-3 py-1.5 text-xs font-bold transition"
                  :class="uploadMaker === option ? 'border-[#d97c9f] bg-[#ffdbe7] text-[#5c3642]' : 'border-[#e6cbc2] bg-[#fffaf5] text-[#7a5b58]'"
                  @click="uploadMaker = option"
                >
                  {{ option === 'Custom' ? 'Nama lain...' : option }}
                </button>
              </div>
              <input
                v-if="uploadMaker === 'Custom'"
                v-model="customMaker"
                type="text"
                placeholder="Nama pembuat / penulis"
                class="mt-2.5 w-full rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2 text-base focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              />
            </div>

            <div v-if="uploadTarget === 'blog'">
              <label for="panel-mood" class="mb-1.5 block text-sm font-bold text-[#5c403e]">
                Tag / Mood Ice Cream
              </label>
              <select
                id="panel-mood"
                v-model="uploadMood"
                class="w-full rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2.5 text-base focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              >
                <option value="">Tanpa tag</option>
                <option v-for="item in MOOD_OPTIONS" :key="item.label" :value="item.label">
                  {{ item.emoji }} {{ item.label }}
                </option>
              </select>
            </div>

            <div>
              <label for="panel-caption" class="mb-1.5 block text-sm font-bold text-[#5c403e]">
                {{ uploadTarget === 'gallery' ? 'Caption / Deskripsi' : 'Isi Postingan Blog' }}
              </label>
              <textarea
                v-if="uploadTarget === 'blog'"
                id="panel-caption"
                v-model="uploadBlogContent"
                rows="4"
                placeholder="Tulis isi postingan blog..."
                class="w-full resize-y rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2.5 text-base focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              />
              <textarea
                v-else
                id="panel-caption"
                v-model="uploadCaption"
                rows="3"
                placeholder="Cerita singkat tentang gambar ini..."
                class="w-full resize-y rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2.5 text-base focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              />
            </div>

            <button
              type="submit"
              :disabled="uploading"
              class="rounded-full border-2 border-[#d97c9f] bg-[#ffdbe7] px-6 py-3 text-sm font-extrabold text-[#5c3642] shadow-[3px_4px_0_rgba(185,78,118,0.28)] transition hover:-translate-y-0.5 hover:bg-[#ffcce0] disabled:opacity-60"
            >
              {{
                uploading
                  ? 'Menyimpan ke VPS...'
                  : uploadTarget === 'gallery'
                    ? 'Upload ke Gallery Publik'
                    : 'Terbitkan ke Blog Publik'
              }}
            </button>
          </div>

          <div class="lg:col-span-5">
            <label class="mb-1.5 block text-sm font-bold text-[#5c403e]">
              File Gambar
              <span class="font-normal text-[#8e6e6b]">
                ({{ uploadTarget === 'blog' ? 'opsional, maks 8 MB' : 'wajib, maks 8 MB' }})
              </span>
            </label>
            <input
              ref="fileInputRef"
              type="file"
              accept="image/*"
              class="block w-full cursor-pointer rounded-xl border-2 border-dashed border-[#e8c3b8] bg-[#fffaf5] px-3 py-2.5 text-xs text-[#6d4f4c] file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#ffe3ec] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#9c3f63]"
              @change="onFileChange"
            />
            <div class="mt-4 flex min-h-[240px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#e5c1b8] bg-[#fff7f3] p-4 text-center">
              <template v-if="uploadPreview">
                <img :src="uploadPreview" alt="Preview upload gambar" class="max-h-60 w-auto rounded-lg object-contain" />
                <button
                  type="button"
                  class="mt-3 rounded-full border border-[#ecc0cd] bg-white px-3 py-1 text-xs font-bold text-[#a13d62]"
                  @click="clearUploadFile"
                >
                  Ganti / hapus file
                </button>
              </template>
              <template v-else>
                <span class="text-3xl" aria-hidden="true">🖼️</span>
                <p class="font-hand mt-2 text-lg text-[#9a736f]">preview gambar akan tampil di sini</p>
              </template>
            </div>
          </div>
        </form>
      </section>

      <!-- TAB 2: KONTROL WEBSITE -->
      <section v-if="activeTab === 'settings'" class="grid gap-5 md:grid-cols-2 md:gap-6">
        <div class="scrapbook-card rounded-3xl p-5 sm:p-6">
          <h2 class="text-xl font-extrabold text-[#5c403e]">Kontrol SFX &amp; Tampilan</h2>
          <p class="mt-1 text-sm text-[#7a5b58]">Pengaturan otomatis tersimpan untuk Website utama.</p>

          <div class="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-[#ebd0c7] bg-[#fffaf5] p-4">
            <div>
              <p class="text-sm font-extrabold text-[#5c403e]">SFX / Suara Kertas</p>
              <p class="text-xs text-[#7a5b58]">Aman tanpa error meski file audio belum tersedia.</p>
            </div>
            <button
              type="button"
              class="rounded-full border-2 px-4 py-2 text-xs font-extrabold transition"
              :class="settings.soundEnabled ? 'border-[#7bb898] bg-[#e3f3ea] text-[#2f5e48]' : 'border-[#d9b6b0] bg-[#fff0f2] text-[#9c3f63]'"
              @click="toggleSound"
            >
              {{ settings.soundEnabled ? 'Aktif ♪' : 'Nonaktif ×' }}
            </button>
          </div>

          <div class="mt-5">
            <p class="mb-2 text-sm font-bold text-[#5c403e]">Nuansa Tema Ice Cream</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="t in (['strawberry', 'vanilla', 'mint'] as const)"
                :key="t"
                type="button"
                class="rounded-full border-2 px-4 py-2 text-xs font-extrabold capitalize transition"
                :class="settings.theme === t ? 'border-[#d97c9f] bg-[#ffdbe7] text-[#5c3642]' : 'border-[#e5c9c0] bg-[#fffaf5] text-[#7a5b58]'"
                @click="setTheme(t)"
              >
                {{ t === 'strawberry' ? '🍓 Strawberry' : t === 'vanilla' ? '🍦 Vanilla' : '🌿 Mint' }}
              </button>
            </div>
          </div>

          <div class="mt-5">
            <label for="site-announcement" class="mb-1.5 block text-sm font-bold text-[#5c403e]">
              Catatan Pengumuman Singkat
            </label>
            <div class="flex flex-col gap-2 sm:flex-row">
              <input
                id="site-announcement"
                v-model="settings.announcement"
                type="text"
                maxlength="220"
                placeholder="Contoh: Update gallery baru minggu ini!"
                class="min-w-0 flex-1 rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3 py-2 text-base focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              />
              <button
                type="button"
                class="shrink-0 rounded-xl border-2 border-[#7bb898] bg-[#e5f5ec] px-4 py-2 text-xs font-extrabold text-[#2f5e48]"
                @click="saveAnnouncement"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>

        <div class="scrapbook-card rounded-3xl p-5 sm:p-6">
          <h2 class="text-xl font-extrabold text-[#5c403e]">Akun Admin &amp; Backup</h2>
          <p class="mt-1 text-sm text-[#7a5b58]">
            Kamu sedang login sebagai <strong>{{ currentUser || 'admin' }}</strong>.
          </p>

          <div class="mt-5 rounded-2xl border border-[#ebd0c7] bg-[#fffaf5] p-4 text-xs text-[#7a5b58]">
            <p class="font-bold text-[#5c403e]">Status Panel</p>
            <p class="mt-1">
              {{ serverOnline ? 'Panel terhubung langsung ke server Website (3008 & 3009).' : 'Server belum berjalan. Jalankan "bun run start".' }}
            </p>
          </div>

          <div class="mt-6 space-y-2.5 border-t border-dashed border-[#ebd0c7] pt-5">
            <button
              type="button"
              class="w-full rounded-xl border-2 border-[#8ec4a8] bg-[#e6f6ed] px-4 py-2.5 text-sm font-extrabold text-[#2f5e48] transition hover:bg-[#d5eedf]"
              @click="exportBackupJson"
            >
              Ekspor Backup JSON (Blog + Gallery + Settings)
            </button>
            <button
              type="button"
              class="w-full rounded-xl border-2 border-[#e8b6c3] bg-[#fff0f4] px-4 py-2.5 text-sm font-extrabold text-[#a13d62] transition hover:bg-[#ffe1ea]"
              @click="resetLocalPreferences"
            >
              Reset Pengaturan Lokal Browser
            </button>
            <button
              type="button"
              class="w-full rounded-xl border-2 border-[#e3c3ba] bg-white px-4 py-2.5 text-sm font-extrabold text-[#7a5b58] transition hover:bg-[#fff3f5] hover:text-[#9c3f63]"
              @click="handleLogout"
            >
              Logout dari Panel
            </button>
          </div>
        </div>
      </section>

      <!-- TAB 3: KELOLA KONTEN -->
      <section v-if="activeTab === 'manage'" class="grid gap-5 lg:grid-cols-2 lg:gap-6">
        <div class="scrapbook-card rounded-3xl p-4 sm:p-6">
          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-xl font-extrabold text-[#5c403e]">Postingan Blog ({{ blogPosts.length }})</h2>
            <button type="button" class="text-xs font-bold text-[#b94e76] hover:underline" @click="refreshAll">
              Refresh
            </button>
          </div>

          <p v-if="blogPosts.length === 0" class="py-6 text-center text-sm text-[#8a6a67]">
            Belum ada postingan blog di server.
          </p>
          <ul v-else class="space-y-3">
            <li
              v-for="post in blogPosts"
              :key="post.id"
              class="flex items-start justify-between gap-3 rounded-xl border border-[#ebd0c7] bg-[#fffaf5] p-3.5"
            >
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-extrabold text-[#5c403e]">{{ post.title }}</p>
                <p class="text-xs text-[#8a6a67]">{{ post.author }} · {{ formatDate(post.createdAt) }}</p>
              </div>
              <button
                type="button"
                class="shrink-0 rounded-full border border-[#ecc0cd] bg-[#fff2f6] px-3 py-1 text-xs font-bold text-[#a13d62] hover:bg-[#ffe0ea]"
                @click="handleDeleteBlog(post.id)"
              >
                Hapus
              </button>
            </li>
          </ul>
        </div>

        <div class="scrapbook-card rounded-3xl p-4 sm:p-6">
          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-xl font-extrabold text-[#5c403e]">Upload Gallery ({{ galleryItems.length }})</h2>
            <button type="button" class="text-xs font-bold text-[#2f5e48] hover:underline" @click="refreshAll">
              Refresh
            </button>
          </div>

          <p v-if="galleryItems.length === 0" class="py-6 text-center text-sm text-[#8a6a67]">
            Belum ada gambar tambahan yang diunggah ke Gallery.
          </p>
          <ul v-else class="space-y-3">
            <li
              v-for="item in galleryItems"
              :key="item.id"
              class="flex items-center gap-3 rounded-xl border border-[#ebd0c7] bg-[#fffaf5] p-3"
            >
              <img :src="item.imageUrl" :alt="item.title" class="h-14 w-14 shrink-0 rounded-lg border border-[#ebd0c7] bg-white object-contain" />
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-extrabold text-[#5c403e]">{{ item.title }}</p>
                <p class="text-xs text-[#8a6a67]">oleh {{ item.maker }}</p>
              </div>
              <button
                type="button"
                class="shrink-0 rounded-full border border-[#ecc0cd] bg-[#fff2f6] px-3 py-1 text-xs font-bold text-[#a13d62] hover:bg-[#ffe0ea]"
                @click="handleDeleteGallery(item.id)"
              >
                Hapus
              </button>
            </li>
          </ul>
        </div>
      </section>
    </main>

    <footer class="footer">
      <p class="font-semibold text-[#ffe8ed]">{{ COPYRIGHT_TEXT }}</p>
      <div class="footer-meta justify-center">
        <span>Panel Kontrol Aviham (port 3009) · Website Utama (port 3008)</span>
      </div>
    </footer>
  </div>
</template>
