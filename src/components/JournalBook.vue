<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import type { PaperSound } from '../composables/useSound'

const props = defineProps<{
  journalOpen: boolean
  page: number
}>()

const emit = defineEmits<{
  (e: 'open'): void
  (e: 'close'): void
  (e: 'turn', direction: number): void
  (e: 'toggleNote'): void
  (e: 'playSound', name: PaperSound): void
}>()

const noteOpen = computed(() => props.page === 3)

const desktopSpread = computed(() => {
  if (props.page < 2) return '/assets/gallery/us-spread.png'
  return noteOpen.value
    ? '/assets/gallery/ilh-spread-note-opened.png'
    : '/assets/gallery/ilh-spread-note-closed.png'
})

const mobileSpread = computed(() => {
  if (props.page === 0) return '/assets/gallery/us-mobile-page-one.png'
  if (props.page === 1) return '/assets/gallery/us-mobile-page-two.png'
  return noteOpen.value
    ? '/assets/gallery/ilh-mobile-note-opened.png'
    : '/assets/gallery/ilh-mobile-note-closed.png'
})

const desktopPageLabel = computed(() =>
  props.page < 2 ? 'us, together (spread 1 / 2)' : noteOpen.value ? 'ilh’s page · letter opened (spread 2 / 2)' : 'ilh’s page · letter closed (spread 2 / 2)',
)

const mobilePageLabel = computed(() => {
  if (props.page === 0) return 'us, page 1'
  if (props.page === 1) return 'us, page 2'
  return noteOpen.value ? 'the little letter' : 'ilh’s page'
})

function onDesktopLeftClick() {
  // On desktop, jumping by 2 moves cleanly between "us" spread and "ilh" spread
  emit('turn', props.page < 2 ? 2 : -2)
}

function onDesktopRightClick() {
  emit('turn', props.page < 2 ? 2 : -2)
}

function onKeydown(event: KeyboardEvent) {
  if (!props.journalOpen) return
  if (event.key === 'ArrowRight') emit('turn', 1)
  if (event.key === 'ArrowLeft') emit('turn', -1)
  if (event.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="mx-auto w-full max-w-[1200px] px-3 sm:px-6">
    <!-- Closed Journal Cover -->
    <div v-if="!journalOpen" class="journal-cover-stage rounded-xl">
      <picture class="block w-full">
        <source media="(max-width: 767px)" srcset="/assets/gallery/book-table-mobile.png" />
        <img
          src="/assets/gallery/journal-cover-desktop.png"
          alt="A pink checked Viham gallery journal resting on a wooden table."
          class="pointer-events-none block h-auto w-full object-contain"
        />
      </picture>

      <button
        type="button"
        class="group absolute left-[20%] top-[16%] h-[68%] w-[60%] cursor-pointer border-0 bg-transparent md:left-[37%] md:top-[22%] md:h-[56%] md:w-[26%]"
        @click="emit('open')"
      >
        <span
          class="font-hand absolute bottom-2 left-1/2 -translate-x-1/2 -rotate-2 whitespace-nowrap rounded-lg border-2 border-[#92736d] bg-[#fff1b8] px-3 py-1 text-base text-[#5c403e] shadow-[3px_4px_0_#c9958b] transition duration-200 group-hover:-translate-y-1 group-hover:rotate-2 sm:px-4 sm:py-1.5 sm:text-2xl"
        >
          open our journal
        </span>
      </button>

      <span class="font-hand pointer-events-none absolute bottom-3 right-4 hidden text-base text-[#fff8f4] drop-shadow md:block">
        click the book to open it ♡
      </span>
    </div>

    <!-- Open Journal Spread -->
    <div v-else class="relative mx-auto w-full max-w-[1200px]">
      <div class="relative overflow-hidden rounded-xl">
        <Transition name="page-turn" mode="out-in">
          <picture :key="`${desktopSpread}-${mobileSpread}`" class="open-spread block w-full">
            <source media="(max-width: 767px)" :srcset="mobileSpread" />
            <img
              :src="desktopSpread"
              :alt="page < 2 ? 'Open journal spread about Vicha and Ilham.' : 'Open journal spread of Ilham’s drawings and a pink letter.'"
              class="pointer-events-none block h-auto w-full object-contain"
            />
          </picture>
        </Transition>

        <!-- DESKTOP ONLY: Left & Right clickable page zones (NO arrow buttons on PC) -->
        <button
          type="button"
          class="group absolute inset-y-0 left-0 z-10 hidden w-1/2 cursor-w-resize items-center justify-start bg-transparent pl-5 transition hover:bg-[#fff0f4]/12 focus-visible:outline-none md:flex"
          aria-label="Click left page to turn to previous spread"
          @click="onDesktopLeftClick"
        >
          <span
            class="font-hand rounded-full border border-[#d9b2aa] bg-[#fffaf5]/90 px-3.5 py-1 text-base text-[#6d4e4b] opacity-0 shadow-sm transition duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            ← halaman sebelumnya
          </span>
        </button>

        <button
          type="button"
          class="group absolute inset-y-0 right-0 z-10 hidden w-1/2 cursor-e-resize items-center justify-end bg-transparent pr-5 transition hover:bg-[#fff0f4]/12 focus-visible:outline-none md:flex"
          aria-label="Click right page to turn to next spread"
          @click="onDesktopRightClick"
        >
          <span
            class="font-hand rounded-full border border-[#d9b2aa] bg-[#fffaf5]/90 px-3.5 py-1 text-base text-[#6d4e4b] opacity-0 shadow-sm transition duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            halaman berikutnya →
          </span>
        </button>

        <!-- Interactive hotspot for the letter on Ilh's page (sits above desktop page zones) -->
        <button
          v-if="page > 1"
          type="button"
          class="absolute left-[63%] top-[21%] z-20 h-[20%] min-h-[44px] w-[29%] cursor-pointer rounded-2xl border-2 border-dashed border-[#d97c9f]/50 bg-transparent transition hover:border-[#d97c9f] md:left-[66%] md:top-[18%] md:h-[28%] md:w-[25%] md:border-transparent"
          :aria-label="noteOpen ? 'Close the little letter' : 'Open the little letter'"
          :title="noteOpen ? 'Klik untuk menutup surat' : 'Klik untuk membuka surat'"
          @click.stop="emit('toggleNote')"
        />
      </div>

      <!-- DESKTOP status caption (NO page-turn buttons on PC) -->
      <div class="mt-4 hidden items-center justify-between gap-4 px-1 md:flex">
        <span class="font-hand text-lg text-[#7d5e5b]">
          {{ desktopPageLabel }}
        </span>
        <span class="rounded-full bg-[#fffaf5]/90 px-3.5 py-1 text-xs font-semibold text-[#876460] ring-1 ring-[#e8c7be]">
          Tip: klik sisi kiri / kanan halaman untuk berpindah lembar
        </span>
        <button
          type="button"
          class="font-hand rounded-full border border-[#e0c0b8] bg-[#fffaf5] px-4 py-1 text-base text-[#8e6360] transition hover:border-[#d97c9f] hover:text-[#b94e76]"
          @click="emit('close')"
        >
          tutup buku ×
        </button>
      </div>

      <!-- MOBILE ONLY: Left & Right arrow buttons using Arrow right.png (and flipped left) -->
      <div class="mt-4 flex flex-col items-center gap-2.5 md:hidden">
        <div class="flex w-full max-w-[340px] items-center justify-between gap-2 px-1">
          <button
            type="button"
            class="w-16 shrink-0 cursor-pointer border-0 bg-transparent p-1 transition active:scale-95 sm:w-[76px]"
            aria-label="Halaman sebelumnya"
            @click="emit('turn', -1)"
          >
            <img
              src="/assets/gallery/arrow-right.png"
              alt="Previous page arrow"
              class="pointer-events-none block h-auto w-full -scale-x-100 object-contain"
            />
          </button>

          <div class="min-w-0 flex-1 text-center">
            <span class="font-hand block truncate text-base leading-tight text-[#6b4c49] sm:text-lg">{{ mobilePageLabel }}</span>
            <span class="block text-[11px] font-bold tracking-widest text-[#a6837e]">{{ page + 1 }} / 4</span>
          </div>

          <button
            type="button"
            class="w-16 shrink-0 cursor-pointer border-0 bg-transparent p-1 transition active:scale-95 sm:w-[76px]"
            aria-label="Halaman berikutnya"
            @click="emit('turn', 1)"
          >
            <img
              src="/assets/gallery/arrow-right.png"
              alt="Next page arrow"
              class="pointer-events-none block h-auto w-full object-contain"
            />
          </button>
        </div>

        <button
          type="button"
          class="font-hand rounded-full border border-[#e0c0b8] bg-[#fffaf5]/95 px-4 py-1 text-base text-[#8e6360]"
          @click="emit('close')"
        >
          tutup buku ×
        </button>
      </div>
    </div>
  </div>
</template>
