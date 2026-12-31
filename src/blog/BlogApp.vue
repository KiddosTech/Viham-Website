<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  checkAdminSession,
  checkApiHealth,
  createBlogPost,
  deleteBlogPostApi,
  fetchBlogPosts,
  getStoredAdminToken,
  loginAdmin,
  logoutAdmin,
  uploadImageFile,
} from '../lib/api'
import { COPYRIGHT_TEXT, MOOD_OPTIONS, type BlogPost, type IceCreamMood } from '../lib/types'

const STORAGE_KEY = 'aviham-scrapbook-blog-posts-v2'

const defaultPosts: BlogPost[] = [
  {
    id: 'sample-welcome',
    title: 'Halo! Selamat datang di buku blog Aviham',
    author: 'Avicha Putri Kanaya',
    mood: 'Strawberry',
    content:
      'Ini adalah postingan contoh di halaman blog Aviham. Saat server API aktif di VPS, semua postingan dan gambar yang diunggah otomatis tersimpan publik dan dapat dilihat oleh semua orang.',
    createdAt: '2026-12-30T10:00:00.000Z',
  },
  {
    id: 'sample-coding',
    title: 'Catatan ngoding website scrapbook bareng',
    author: 'Ahmad Ilham Kurniawan',
    mood: 'Mint',
    content:
      'Website utama berjalan di port 3008 dan Panel Kontrol Aviham di port 3009. Coba lampirkan gambar pada form di samping dan buka juga halaman Gallery untuk melihat buku jurnal interaktif kami!',
    createdAt: '2026-12-30T11:30:00.000Z',
  },
]

const posts = ref<BlogPost[]>([])
const apiOnline = ref(false)
const authRequired = ref(false)
const isAdminLoggedIn = ref(false)
const currentAdminUser = ref('')
const loginUsername = ref('')
const loginPassword = ref('')
const loginLoading = ref(false)
const loading = ref(true)
const submitting = ref(false)

const title = ref('')
const authorChoice = ref<'Avicha Putri Kanaya' | 'Ahmad Ilham Kurniawan' | 'Custom'>('Avicha Putri Kanaya')
const customAuthor = ref('')
const mood = ref<IceCreamMood | ''>('Strawberry')
const content = ref('')

const selectedFile = ref<File | null>(null)
const previewUrl = ref('')
const fileInputRef = ref<HTMLInputElement | null>(null)

const errorMessage = ref('')
const feedbackMessage = ref('')

const resolvedAuthor = computed(() => {
  if (authorChoice.value === 'Custom') {
    return customAuthor.value.trim() || 'Anonim'
  }
  return authorChoice.value
})

function loadLocalPosts(): BlogPost[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return [...defaultPosts]
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...defaultPosts]
    return parsed as BlogPost[]
  } catch {
    return [...defaultPosts]
  }
}

function saveLocalPosts(list: BlogPost[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage errors.
  }
}

async function loadPosts() {
  loading.value = true
  const health = await checkApiHealth()
  apiOnline.value = health.ok
  authRequired.value = health.authRequired

  if (health.ok) {
    try {
      const serverPosts = await fetchBlogPosts()
      posts.value = serverPosts
      saveLocalPosts(serverPosts)
      loading.value = false
      return
    } catch {
      apiOnline.value = false
    }
  }

  posts.value = loadLocalPosts()
  loading.value = false
}

async function verifyAdminSession() {
  const token = getStoredAdminToken()
  if (!token || !apiOnline.value) {
    isAdminLoggedIn.value = false
    currentAdminUser.value = ''
    return
  }
  const session = await checkAdminSession(token)
  isAdminLoggedIn.value = session.authenticated
  currentAdminUser.value = session.authenticated ? session.username || 'admin' : ''
}

onMounted(async () => {
  await loadPosts()
  await verifyAdminSession()
})

onUnmounted(() => {
  if (previewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value)
  }
})

function showFeedback(message: string) {
  feedbackMessage.value = message
  window.setTimeout(() => {
    if (feedbackMessage.value === message) feedbackMessage.value = ''
  }, 3500)
}

function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  errorMessage.value = ''

  if (!file) {
    clearSelectedFile()
    return
  }

  if (!file.type.startsWith('image/')) {
    errorMessage.value = 'Mohon pilih file gambar (PNG, JPG, WEBP, GIF, atau AVIF).'
    clearSelectedFile()
    return
  }

  if (file.size > 8 * 1024 * 1024) {
    errorMessage.value = 'Ukuran gambar maksimal 8 MB.'
    clearSelectedFile()
    return
  }

  if (previewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value)
  }
  selectedFile.value = file
  previewUrl.value = URL.createObjectURL(file)
}

function clearSelectedFile() {
  if (previewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(previewUrl.value)
  }
  selectedFile.value = null
  previewUrl.value = ''
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Gagal membaca preview gambar.'))
    reader.readAsDataURL(file)
  })
}

async function handleAdminLogin() {
  errorMessage.value = ''
  const user = loginUsername.value.trim()
  const pass = loginPassword.value
  if (!user || !pass) {
    errorMessage.value = 'Username dan password admin wajib diisi.'
    return
  }
  loginLoading.value = true
  try {
    const result = await loginAdmin(user, pass)
    isAdminLoggedIn.value = true
    currentAdminUser.value = result.username
    loginPassword.value = ''
    showFeedback(`Berhasil login sebagai ${result.username}!`)
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Gagal login admin.'
  } finally {
    loginLoading.value = false
  }
}

async function handleAdminLogout() {
  await logoutAdmin()
  isAdminLoggedIn.value = false
  currentAdminUser.value = ''
  showFeedback('Berhasil logout dari akun admin.')
}

async function publishPost() {
  errorMessage.value = ''
  const cleanTitle = title.value.trim()
  const cleanContent = content.value.trim()

  if (!cleanTitle) {
    errorMessage.value = 'Judul blog tidak boleh kosong ya.'
    return
  }
  if (!cleanContent) {
    errorMessage.value = 'Isi blog tidak boleh kosong ya.'
    return
  }

  if (apiOnline.value && authRequired.value && !isAdminLoggedIn.value) {
    errorMessage.value = 'Silakan login admin dulu untuk menerbitkan blog ke server.'
    return
  }

  submitting.value = true

  try {
    let imageUrl: string | undefined

    if (apiOnline.value) {
      if (selectedFile.value) {
        const uploaded = await uploadImageFile(selectedFile.value)
        imageUrl = uploaded.url
      }

      const created = await createBlogPost({
        title: cleanTitle,
        author: resolvedAuthor.value,
        mood: mood.value,
        content: cleanContent,
        imageUrl,
      })
      posts.value.unshift(created)
      saveLocalPosts(posts.value)
      showFeedback('Postingan berhasil dipublikasikan ke server VPS!')
    } else {
      // Offline fallback during local development without API server
      if (selectedFile.value) {
        imageUrl = await fileToDataUrl(selectedFile.value)
      }
      const localPost: BlogPost = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle,
        author: resolvedAuthor.value,
        mood: mood.value,
        content: cleanContent,
        imageUrl,
        createdAt: new Date().toISOString(),
      }
      posts.value.unshift(localPost)
      saveLocalPosts(posts.value)
      showFeedback('API offline — disimpan sementara di localStorage browser.')
    }

    title.value = ''
    content.value = ''
    if (authorChoice.value === 'Custom') customAuthor.value = ''
    clearSelectedFile()
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menerbitkan postingan.'
    if (message.toLowerCase().includes('sesi login') || message.toLowerCase().includes('unauthorized')) {
      isAdminLoggedIn.value = false
      currentAdminUser.value = ''
      errorMessage.value = 'Sesi login berakhir. Silakan login admin kembali.'
    } else {
      errorMessage.value = message
    }
  } finally {
    submitting.value = false
  }
}

async function deletePost(id: string) {
  errorMessage.value = ''

  if (apiOnline.value && !id.startsWith('local-')) {
    if (authRequired.value && !isAdminLoggedIn.value) {
      errorMessage.value = 'Silakan login admin dulu untuk menghapus postingan.'
      return
    }
    try {
      await deleteBlogPostApi(id)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghapus postingan dari server.'
      if (message.toLowerCase().includes('sesi login') || message.toLowerCase().includes('unauthorized')) {
        isAdminLoggedIn.value = false
        currentAdminUser.value = ''
        errorMessage.value = 'Sesi login berakhir. Silakan login admin kembali.'
      } else {
        errorMessage.value = message
      }
      return
    }
  }

  posts.value = posts.value.filter((post) => post.id !== id)
  saveLocalPosts(posts.value)
  showFeedback('Postingan berhasil dihapus.')
}

function exportJson() {
  try {
    const blob = new Blob([JSON.stringify(posts.value, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `aviham-blog-posts-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    showFeedback('File JSON berhasil diunduh!')
  } catch {
    errorMessage.value = 'Gagal mengekspor JSON.'
  }
}

function getMoodMeta(value: IceCreamMood | '') {
  return MOOD_OPTIONS.find((item) => item.label === value)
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
  <div class="paper-grid flex min-h-screen flex-col">
    <!-- Top Header -->
    <header class="sticky top-0 z-20 border-b border-[#ecd0c8] bg-[#fffaf5]/95 backdrop-blur-sm">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
        <a
          href="/"
          class="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#e3c3ba] bg-[#fffdf8] px-3 py-1.5 font-hand text-sm text-[#6a4c49] transition hover:-translate-y-0.5 hover:border-[#e68fb0] sm:gap-1.5 sm:px-3.5 sm:text-base"
        >
          <span class="text-[#d27694]" aria-hidden="true">←</span>
          <span class="hidden sm:inline">Home</span><span class="sm:hidden">Back</span>
        </a>

        <a href="/" class="text-lg font-extrabold tracking-tight text-[#5c403e] sm:text-xl">
          aviham <span class="font-hand text-base font-normal text-[#b94e76] sm:text-lg">blog</span>
        </a>

        <nav class="flex items-center gap-1.5 sm:gap-2" aria-label="Blog navigation">
          <a
            href="/gallery"
            class="rounded-full border border-[#e3c3ba] bg-[#fffdf8] px-2.5 py-1.5 text-xs font-bold text-[#684b49] transition hover:bg-[#ffeef3] sm:px-3 sm:text-sm"
          >
            Gallery
          </a>
          <a
            href="/about"
            class="rounded-full border border-[#e3c3ba] bg-[#fffdf8] px-2.5 py-1.5 text-xs font-bold text-[#684b49] transition hover:bg-[#ffeef3] sm:px-3 sm:text-sm"
          >
            About
          </a>
        </nav>
      </div>
    </header>

    <main class="mx-auto w-full max-w-6xl flex-1 px-3 pb-14 pt-7 sm:px-6 sm:pb-16 sm:pt-10">
      <!-- Page Title -->
      <section class="mb-7 text-center sm:mb-9">
        <div class="mb-2 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold"
          :class="apiOnline ? 'border-[#a7d4ba] bg-[#e3f3ea] text-[#2f5e48]' : 'border-[#ecd29b] bg-[#fff3d6] text-[#8a5628]'">
          <span class="h-2 w-2 rounded-full" :class="apiOnline ? 'bg-[#3b8c66]' : 'bg-[#c98b2c]'"></span>
          {{ apiOnline ? 'Terhubung ke Server VPS Publik' : 'Mode Offline Lokal (API belum aktif)' }}
        </div>
        <h1 class="mt-2 text-3xl font-extrabold tracking-tight text-[#5c403e] sm:text-5xl">
          Ice Cream Blog Journal
        </h1>
        <p class="mx-auto mt-2.5 max-w-2xl text-sm text-[#745653] sm:mt-3 sm:text-base">
          Tulis postingan baru lengkap dengan lampiran gambar. Semua artikel yang terbit melalui
          server VPS tampil secara publik agar bisa dilihat oleh semua pengunjung.
        </p>
      </section>

      <div class="grid items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <!-- Write Post Form -->
        <section class="scrapbook-card rounded-3xl p-5 sm:p-7 lg:col-span-5" aria-labelledby="form-heading">
          <span class="scrapbook-tape -top-3 left-6 -rotate-3" aria-hidden="true"></span>
          <span class="scrapbook-tape -top-2.5 right-6 rotate-2" aria-hidden="true"></span>

          <div class="mb-5">
            <p class="font-hand text-lg text-[#b94e76]">halaman baru</p>
            <h2 id="form-heading" class="text-2xl font-extrabold text-[#5c403e]">
              Tulis Blog Baru
            </h2>
          </div>

          <form class="space-y-4" @submit.prevent="publishPost">
            <!-- Judul -->
            <div>
              <label for="blog-title" class="mb-1.5 block text-sm font-bold text-[#5c403e]">
                Judul Blog
              </label>
              <input
                id="blog-title"
                v-model="title"
                type="text"
                maxlength="140"
                placeholder="Contoh: Sore ini makan es krim stroberi..."
                class="w-full rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2.5 text-base text-[#5c403e] placeholder:text-[#b49692] focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              />
            </div>

            <!-- Penulis -->
            <div>
              <span class="mb-1.5 block text-sm font-bold text-[#5c403e]">Penulis</span>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="option in (['Avicha Putri Kanaya', 'Ahmad Ilham Kurniawan', 'Custom'] as const)"
                  :key="option"
                  type="button"
                  class="rounded-full border px-3 py-1.5 text-xs font-bold transition"
                  :class="
                    authorChoice === option
                      ? 'border-[#d97c9f] bg-[#ffdbe7] text-[#5c3642]'
                      : 'border-[#e6cbc2] bg-[#fffaf5] text-[#7a5b58] hover:border-[#e68fb0]'
                  "
                  @click="authorChoice = option"
                >
                  {{ option === 'Custom' ? 'Nama lain...' : option === 'Avicha Putri Kanaya' ? 'Avicha' : 'Ilham' }}
                </button>
              </div>
              <input
                v-if="authorChoice === 'Custom'"
                v-model="customAuthor"
                type="text"
                maxlength="60"
                placeholder="Masukkan nama penulis"
                class="mt-2.5 w-full rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2 text-base text-[#5c403e] placeholder:text-[#b49692] focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              />
            </div>

            <!-- Mood / Tag Ice Cream -->
            <div>
              <label for="blog-mood" class="mb-1.5 block text-sm font-bold text-[#5c403e]">
                Tag / Mood Ice Cream <span class="font-normal text-[#9b7d79]">(opsional)</span>
              </label>
              <select
                id="blog-mood"
                v-model="mood"
                class="w-full rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2.5 text-base text-[#5c403e] focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              >
                <option value="">Tanpa tag mood</option>
                <option v-for="item in MOOD_OPTIONS" :key="item.label" :value="item.label">
                  {{ item.emoji }} {{ item.label }}
                </option>
              </select>
            </div>

            <!-- Upload Gambar + Preview -->
            <div>
              <label for="blog-image" class="mb-1.5 block text-sm font-bold text-[#5c403e]">
                Lampirkan Gambar <span class="font-normal text-[#9b7d79]">(opsional, maks 8 MB)</span>
              </label>
              <input
                id="blog-image"
                ref="fileInputRef"
                type="file"
                accept="image/*"
                class="block w-full cursor-pointer rounded-xl border-2 border-dashed border-[#e8c3b8] bg-[#fffaf5] px-3 py-2 text-xs text-[#6d4f4c] file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#ffe3ec] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#9c3f63] hover:border-[#d97c9f]"
                @change="onFileSelected"
              />

              <div v-if="previewUrl" class="relative mt-3 overflow-hidden rounded-xl border-2 border-[#f0b2c8] bg-[#fff0f4] p-2">
                <img
                  :src="previewUrl"
                  alt="Preview gambar sebelum dipublikasikan"
                  class="mx-auto max-h-52 w-auto rounded-lg object-contain"
                />
                <button
                  type="button"
                  class="absolute right-3 top-3 rounded-full bg-[#5c403e]/90 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-[#3f2b29]"
                  @click="clearSelectedFile"
                >
                  Hapus gambar
                </button>
              </div>
            </div>

            <!-- Isi Blog -->
            <div>
              <label for="blog-content" class="mb-1.5 block text-sm font-bold text-[#5c403e]">
                Isi Postingan
              </label>
              <textarea
                id="blog-content"
                v-model="content"
                rows="5"
                placeholder="Tulis ceritamu di sini..."
                class="w-full resize-y rounded-xl border-2 border-[#ebd0c7] bg-[#fffaf5] px-3.5 py-2.5 text-base leading-relaxed text-[#5c403e] placeholder:text-[#b49692] focus:border-[#e68fb0] focus:outline-none sm:text-sm"
              />
            </div>

            <!-- Admin Login Session (replaces legacy AVIHAM_ADMIN_TOKEN prompt) -->
            <div v-if="apiOnline && authRequired" class="rounded-xl border border-[#ecd29b] bg-[#fff8e6] p-3">
              <div v-if="isAdminLoggedIn" class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-bold text-[#2f5e48]">
                  Login admin aktif: {{ currentAdminUser || 'admin' }}
                </span>
                <button
                  type="button"
                  class="rounded-full border border-[#e3c3ba] bg-white px-3 py-1 text-xs font-bold text-[#7a5b58] transition hover:bg-[#ffeef3] hover:text-[#9c3f63]"
                  @click="handleAdminLogout"
                >
                  Logout
                </button>
              </div>
              <div v-else class="space-y-2">
                <p class="text-xs font-bold text-[#8a5628]">
                  Login Admin (diperlukan untuk publish / hapus postingan)
                </p>
                <div class="grid gap-2 sm:grid-cols-2">
                  <input
                    v-model="loginUsername"
                    type="text"
                    autocomplete="username"
                    placeholder="Username (admin)"
                    class="w-full rounded-lg border border-[#e2c288] bg-white px-3 py-1.5 text-base text-[#5c403e] focus:outline-none sm:text-xs"
                  />
                  <input
                    v-model="loginPassword"
                    type="password"
                    autocomplete="current-password"
                    placeholder="Password"
                    class="w-full rounded-lg border border-[#e2c288] bg-white px-3 py-1.5 text-base text-[#5c403e] focus:outline-none sm:text-xs"
                    @keyup.enter.prevent="handleAdminLogin"
                  />
                </div>
                <button
                  type="button"
                  :disabled="loginLoading"
                  class="rounded-full border border-[#d9b06c] bg-[#fff0c7] px-4 py-1.5 text-xs font-extrabold text-[#7d5019] transition hover:bg-[#ffe5a3] disabled:opacity-60"
                  @click="handleAdminLogin"
                >
                  {{ loginLoading ? 'Memeriksa...' : 'Login Admin' }}
                </button>
              </div>
            </div>

            <p v-if="errorMessage" class="rounded-lg bg-[#ffe6ec] px-3 py-2 text-xs font-bold text-[#a13457]">
              {{ errorMessage }}
            </p>
            <p v-if="feedbackMessage" class="rounded-lg bg-[#e3f3ea] px-3 py-2 text-xs font-bold text-[#2f5e48]">
              {{ feedbackMessage }}
            </p>

            <button
              type="submit"
              :disabled="submitting"
              class="w-full rounded-full border-2 border-[#d97c9f] bg-[#ffdbe7] px-5 py-3 text-sm font-extrabold text-[#5c3642] shadow-[3px_4px_0_rgba(185,78,118,0.28)] transition hover:-translate-y-0.5 hover:bg-[#ffcce0] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ submitting ? 'Mengunggah & menyimpan...' : 'Publish / Post Blog 🍨' }}
            </button>
          </form>
        </section>

        <!-- Posts List -->
        <section class="lg:col-span-7" aria-labelledby="posts-heading">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="posts-heading" class="text-2xl font-extrabold text-[#5c403e]">
                Postingan Publik
              </h2>
              <p class="text-xs font-semibold text-[#8c6b67]">
                {{ posts.length }} artikel {{ apiOnline ? 'tersimpan publik di server VPS' : 'tersimpan lokal' }}
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                class="rounded-full border border-[#e3c3ba] bg-[#fffdf8] px-3 py-1.5 text-xs font-bold text-[#7a5b58] transition hover:bg-[#ffeef3]"
                @click="loadPosts"
              >
                Refresh
              </button>
              <button
                type="button"
                class="rounded-full border border-[#8ec4a8] bg-[#e6f6ed] px-3 py-1.5 text-xs font-bold text-[#2f5e48] transition hover:bg-[#d5eedf]"
                @click="exportJson"
              >
                Ekspor JSON
              </button>
            </div>
          </div>

          <div v-if="loading" class="rounded-2xl border-2 border-dashed border-[#e5c1b8] bg-[#fffdf9] p-10 text-center text-sm font-semibold text-[#8d6c69]">
            Memuat postingan blog...
          </div>

          <div v-else-if="posts.length === 0" class="rounded-2xl border-2 border-dashed border-[#e5c1b8] bg-[#fffdf9] p-10 text-center">
            <p class="font-hand text-2xl text-[#b94e76]">belum ada catatan nih</p>
            <p class="mt-1 text-sm text-[#7e605d]">
              Mulai tulis blog pertamamu di formulir sebelah kiri!
            </p>
          </div>

          <div v-else class="space-y-5">
            <article
              v-for="post in posts"
              :key="post.id"
              class="rounded-2xl border-2 border-[#ebd0c7] bg-[#fffdf9] p-4 shadow-[4px_5px_0_rgba(117,73,63,0.08)] sm:p-6"
            >
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="min-w-0 flex-1">
                  <div class="mb-2 flex flex-wrap items-center gap-2">
                    <span class="rounded-full bg-[#fff1e6] px-2.5 py-0.5 text-xs font-bold text-[#8a5628]">
                      oleh {{ post.author }}
                    </span>
                    <span
                      v-if="post.mood && getMoodMeta(post.mood)"
                      class="rounded-full border px-2.5 py-0.5 text-xs font-bold"
                      :class="getMoodMeta(post.mood)?.badgeClass"
                    >
                      {{ getMoodMeta(post.mood)?.emoji }} {{ post.mood }}
                    </span>
                    <time class="text-[11px] font-medium text-[#997976]" :datetime="post.createdAt">
                      {{ formatDate(post.createdAt) }}
                    </time>
                  </div>
                  <h3 class="break-words text-lg font-extrabold text-[#5c403e] sm:text-xl">
                    {{ post.title }}
                  </h3>
                </div>

                <button
                  type="button"
                  class="shrink-0 rounded-full border border-[#ecc0cd] bg-[#fff2f6] px-3 py-1 text-xs font-bold text-[#a13d62] transition hover:bg-[#ffe0ea]"
                  :aria-label="`Hapus postingan ${post.title}`"
                  @click="deletePost(post.id)"
                >
                  Hapus
                </button>
              </div>

              <div v-if="post.imageUrl" class="mt-4 overflow-hidden rounded-xl border border-[#ebd0c7] bg-[#fff5f2] p-2">
                <img
                  :src="post.imageUrl"
                  :alt="`Gambar untuk ${post.title}`"
                  loading="lazy"
                  class="mx-auto max-h-96 w-auto rounded-lg object-contain"
                />
              </div>

              <p class="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-[#644846] sm:text-[15px]">
                {{ post.content }}
              </p>
            </article>
          </div>
        </section>
      </div>
    </main>

    <footer class="footer">
      <a class="footer-name" href="/">aviham<span>♥</span></a>
      <p>made together, with a little sugar</p>
      <div class="footer-meta">
        <span class="font-semibold text-[#ffe8ed]">{{ COPYRIGHT_TEXT }}</span>
        <div class="flex gap-4">
          <a href="/" class="hover:underline">Homepage</a>
          <a href="/gallery" class="hover:underline">Gallery</a>
          <a href="/about" class="hover:underline">More About Us</a>
        </div>
      </div>
    </footer>
  </div>
</template>
