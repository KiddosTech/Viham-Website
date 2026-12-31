<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ArtworkArchive from '../components/ArtworkArchive.vue'
import JournalBook from '../components/JournalBook.vue'
import SiteFooter from '../components/SiteFooter.vue'
import { useSound } from '../composables/useSound'

const page = ref(0)
const journalOpen = ref(false)
const { muted, play, toggleMute } = useSound()

const noteOpen = computed(() => page.value === 3)

function openJournal() {
  journalOpen.value = true
  page.value = 0
  play('open')
}

function closeJournal() {
  journalOpen.value = false
  play('open')
}

function turnPage(direction: number) {
  if (!journalOpen.value) return
  page.value = (page.value + direction + 4) % 4
  play('flip')
}

function toggleNote() {
  if (!journalOpen.value) {
    journalOpen.value = true
    page.value = 3
  } else if (page.value < 2) {
    page.value = 3
  } else {
    page.value = noteOpen.value ? 2 : 3
  }
  play('open')
}
</script>

<template>
  <main class="flex min-h-screen flex-col bg-[#fff0f2]">
    <!-- Top Header with simple aesthetic Back button -->
    <header class="sticky top-0 z-30 border-b border-[#edd0c9] bg-[#fffaf5]/95 backdrop-blur-sm">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
        <RouterLink
          :to="{ name: 'home' }"
          class="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#e3c3ba] bg-[#fffdf8] px-3 py-1.5 font-hand text-sm text-[#6a4c49] transition hover:-translate-y-0.5 hover:border-[#e68fb0] sm:gap-1.5 sm:px-3.5 sm:text-base"
        >
          <span class="text-[#d27694]" aria-hidden="true">←</span>
          Back
        </RouterLink>

        <RouterLink :to="{ name: 'home' }" class="text-lg font-extrabold tracking-tight text-[#5c403e] sm:text-xl">
          viham <i class="pl-0.5 text-xs not-italic text-[#ed91b0]">♥</i>
        </RouterLink>

        <div class="flex items-center gap-1.5 sm:gap-2">
          <RouterLink
            :to="{ name: 'about' }"
            class="hidden rounded-full border border-[#e3c3ba] bg-[#fffdf8] px-3 py-1.5 text-xs font-bold text-[#684b49] transition hover:bg-[#ffeef3] sm:inline-flex"
          >
            About
          </RouterLink>
          <a
            href="/blog.html"
            class="hidden rounded-full border border-[#8ec4a8] bg-[#e6f6ed] px-3 py-1.5 text-xs font-bold text-[#2f5e48] transition hover:bg-[#d5eedf] sm:inline-flex"
          >
            Blog
          </a>
          <button
            type="button"
            class="rounded-full border border-[#d9bdb6] bg-[#fff8ef] px-2.5 py-1.5 font-hand text-xs text-[#6f4f4c] transition hover:border-[#d97c9f] sm:px-3 sm:text-sm"
            :aria-pressed="muted"
            :aria-label="muted ? 'Turn paper sounds on' : 'Mute paper sounds'"
            @click="toggleMute"
          >
            {{ muted ? 'off' : 'sound' }}
            <span class="ml-0.5 text-[#d27694] sm:ml-1" aria-hidden="true">{{ muted ? '×' : '♪' }}</span>
          </button>
        </div>
      </div>
    </header>

    <section class="gallery-mobile-bg flex-1 py-8 sm:py-14 lg:py-20">
      <div class="mx-auto mb-6 max-w-2xl px-4 text-center sm:mb-10">
        <p class="font-hand text-lg text-[#b94e76] sm:text-xl">Vicha + Ilham’s little scrapbook</p>
        <h1 class="mt-1 text-3xl font-extrabold tracking-tight text-[#5c403e] sm:text-6xl">
          Our gallery
        </h1>
        <p class="mt-2.5 text-sm text-[#7b5d5a] sm:mt-3 sm:text-[15px]">
          <span class="hidden md:inline">Buka buku jurnal, klik sisi kiri/kanan halaman untuk membalik lembar, dan klik surat kecilnya.</span>
          <span class="md:hidden">Buka buku jurnal, gunakan tombol panah di bawah buku untuk pindah halaman, dan ketuk surat kecilnya.</span>
        </p>
      </div>

      <!-- Modular Interactive Journal Book -->
      <JournalBook
        :journal-open="journalOpen"
        :page="page"
        @open="openJournal"
        @close="closeJournal"
        @turn="turnPage"
        @toggle-note="toggleNote"
        @play-sound="play"
      />

      <!-- Interactive Letter Bar -->
      <div class="mx-auto my-8 w-full max-w-[830px] px-3 sm:my-12 sm:px-6">
        <section
          class="flex flex-col items-center gap-3 rounded-2xl border-2 border-[#e3c4bc] bg-[#fff9ea] px-4 py-4 text-center shadow-[4px_5px_0_rgba(117,73,63,0.1)] sm:flex-row sm:gap-5 sm:px-6 sm:py-3.5 sm:text-left"
          aria-label="Interactive letter"
        >
          <button
            type="button"
            class="flex-none cursor-pointer border-0 bg-transparent p-0 transition hover:-rotate-3 hover:scale-105"
            :aria-label="noteOpen ? 'Close the letter' : 'Open the letter'"
            @click="toggleNote"
          >
            <Transition name="letter-flip" mode="out-in">
              <img
                :key="noteOpen ? 'opened' : 'closed'"
                :src="`/assets/gallery/note-${noteOpen ? 'opened' : 'closed'}.png`"
                :alt="noteOpen ? 'Opened pink note' : 'Closed pink note'"
                class="pointer-events-none block h-14 w-20 object-contain sm:h-[72px] sm:w-24"
              />
            </Transition>
          </button>

          <div class="min-w-0 flex-1">
            <span class="font-hand block text-lg text-[#b94e76]">a tiny page detail (Ilh’s letter)</span>
            <p class="mt-0.5 text-xs text-[#6d524f] sm:text-sm">
              {{
                noteOpen
                  ? 'Surat terbuka! Klik lagi gambar surat di atas atau di dalam buku untuk menutupnya kembali.'
                  : 'Klik amplop surat ini untuk membuka catatan kecil di lembar Ilham (dengan suara kertas opsional).'
              }}
            </p>
          </div>

          <img
            src="/assets/gallery/journal-book-closed.png"
            alt="Closed pink checked Viham journal"
            class="pointer-events-none hidden h-14 w-14 flex-none object-contain sm:block"
          />
        </section>
      </div>

      <!-- Loose artworks archive -->
      <div class="mx-auto w-full max-w-[1190px] px-3 sm:px-6">
        <ArtworkArchive />

        <details class="mt-14 border-t border-[#dec0b9] pt-5">
          <summary class="w-fit cursor-pointer font-hand text-xl text-[#7a5653] hover:text-[#b94e76]">
            See the original homepage design sketches
          </summary>
          <div class="mt-4 grid grid-cols-1 items-start gap-5 md:grid-cols-[1.5fr_1fr]">
            <figure class="m-0 rounded-xl border border-[#ddc9c1] bg-[#fffaf4] p-2.5">
              <img
                src="/assets/home/reference-desktop.png"
                alt="The original desktop homepage design reference."
                class="pointer-events-none block h-auto w-full rounded-lg object-contain"
              />
              <figcaption class="px-1 pt-2 font-hand text-base text-[#8d6c69]">
                Desktop homepage sketch
              </figcaption>
            </figure>
            <figure class="m-0 rounded-xl border border-[#ddc9c1] bg-[#fffaf4] p-2.5">
              <img
                src="/assets/home/reference-mobile.png"
                alt="The original mobile homepage design reference."
                class="pointer-events-none block h-auto w-full rounded-lg object-contain"
              />
              <figcaption class="px-1 pt-2 font-hand text-base text-[#8d6c69]">
                Mobile homepage sketch
              </figcaption>
            </figure>
          </div>
        </details>
      </div>
    </section>

    <SiteFooter />
  </main>
</template>
