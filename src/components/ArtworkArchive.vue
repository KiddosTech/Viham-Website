<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { fetchGalleryItems } from '../lib/api'
import type { GalleryItem } from '../lib/types'

interface Artwork {
  id: string
  title: string
  maker: string
  src: string
  description: string
  isUploaded?: boolean
}

const staticArtworks: Artwork[] = [
  { id: 's-1', title: 'A little wave', maker: 'Ilham', src: '/assets/gallery/ilh-cute.png', description: 'Ilham smiling and waving in his school uniform.' },
  { id: 's-2', title: 'A sleepy class', maker: 'Ilham', src: '/assets/gallery/ilh-sleeping.png', description: 'Ilham asleep during class.' },
  { id: 's-3', title: 'Birthday card', maker: 'Ilham', src: '/assets/gallery/ilh-birthday.png', description: 'A handmade birthday card for Ilham.' },
  { id: 's-4', title: 'Catboy', maker: 'Ilham', src: '/assets/gallery/ilh-catboy.png', description: 'Ilham drawn as a catboy.' },
  { id: 's-5', title: 'A soft smile', maker: 'Ilham', src: '/assets/gallery/ilh-smiling.png', description: 'A smiling portrait drawing of Ilham.' },
  { id: 's-6', title: 'Rena, take one', maker: 'Ilham', src: '/assets/gallery/ilh-rena-one.png', description: 'Ilham in a blue uniform and cap.' },
  { id: 's-7', title: 'Rena, take two', maker: 'Ilham', src: '/assets/gallery/ilh-rena-two.png', description: 'A second character portrait by Ilham.' },
  { id: 's-8', title: 'Fireworks night', maker: 'Vicha', src: '/assets/gallery/viham-fireworks.png', description: 'Two friends watching fireworks at night.' },
  { id: 's-9', title: 'Cosplay study', maker: 'Vicha', src: '/assets/gallery/viham-cosplay.png', description: 'A colorful character cosplay illustration.' },
  { id: 's-10', title: 'Behind the camera', maker: 'Vicha', src: '/assets/gallery/viham-camera.png', description: 'A camera scene with the two friends.' },
  { id: 's-11', title: 'Photo booth future', maker: 'Vicha', src: '/assets/gallery/viham-photobooth.png', description: 'A future photo booth page from the journal.' },
  { id: 's-12', title: 'Together in class', maker: 'Vicha', src: '/assets/gallery/viham-in-class.png', description: 'A warm illustration of the two friends together.' },
  { id: 's-13', title: 'Zero day', maker: 'Vicha', src: '/assets/gallery/viham-zero-day.png', description: 'A first-day memory with the two friends.' },
]

const uploadedItems = ref<GalleryItem[]>([])
const selected = ref<Artwork | null>(null)

const allArtworks = computed<Artwork[]>(() => {
  const mappedUploaded: Artwork[] = uploadedItems.value.map((item) => ({
    id: item.id,
    title: item.title,
    maker: item.maker,
    src: item.imageUrl,
    description: item.description || item.title,
    isUploaded: true,
  }))
  return [...mappedUploaded, ...staticArtworks]
})

onMounted(async () => {
  try {
    uploadedItems.value = await fetchGalleryItems()
  } catch {
    // Keep built-in gallery artworks visible even if API is offline.
  }
})
</script>

<template>
  <section class="w-full">
    <div class="mb-5 flex flex-col gap-1 border-b border-[#d9bbb5] pb-3 sm:flex-row sm:items-baseline sm:justify-between">
      <div class="flex flex-wrap items-baseline gap-2.5">
        <h3 class="m-0 text-3xl font-extrabold tracking-tight text-[#5c403e] sm:text-4xl">
          Loose pages
        </h3>
        <span
          v-if="uploadedItems.length > 0"
          class="rounded-full border border-[#a7d4ba] bg-[#e3f3ea] px-2.5 py-0.5 text-xs font-bold text-[#2f5e48]"
        >
          +{{ uploadedItems.length }} upload terbaru
        </span>
      </div>
      <p class="font-hand m-0 text-lg text-[#947775]">A few drawings that live in the book.</p>
    </div>

    <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 md:gap-4 lg:grid-cols-4">
      <button
        v-for="piece in allArtworks"
        :key="piece.id"
        class="artwork-card rounded-lg"
        type="button"
        @click="selected = piece"
      >
        <span class="relative grid aspect-[1/1.08] w-full place-items-center overflow-hidden rounded bg-[#fff0ee]">
          <img
            :src="piece.src"
            :alt="piece.description"
            loading="lazy"
            class="pointer-events-none block h-full w-full object-contain"
          />
          <span
            v-if="piece.isUploaded"
            class="absolute right-1.5 top-1.5 rounded-full bg-[#e3f3ea]/95 px-2 py-0.5 text-[10px] font-bold text-[#2f5e48] shadow-sm"
          >
            baru
          </span>
        </span>
        <span class="flex min-h-[38px] items-center justify-between gap-2 px-1 py-1.5">
          <strong class="truncate text-xs text-[#5c403e]">{{ piece.title }}</strong>
          <small class="shrink-0 text-[10px] font-semibold text-[#a17f7c]">{{ piece.maker }}</small>
        </span>
      </button>
    </div>

    <Teleport to="body">
      <div v-if="selected" class="art-backdrop" role="presentation" @click.self="selected = null">
        <button class="art-close" type="button" aria-label="Close artwork" @click="selected = null">
          ×
        </button>
        <figure class="art-lightbox rounded-xl">
          <img :src="selected.src" :alt="selected.description" />
          <figcaption>
            <strong>{{ selected.title }}</strong>
            <span>by {{ selected.maker }}</span>
          </figcaption>
        </figure>
      </div>
    </Teleport>
  </section>
</template>
