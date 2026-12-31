<script setup lang="ts">
import { RouterLink } from 'vue-router'
import SiteFooter from '../components/SiteFooter.vue'
import SocialLinks from '../components/SocialLinks.vue'
</script>

<template>
  <div class="paper-grid flex min-h-screen flex-col">
    <!-- Header Navigation -->
    <header class="sticky top-0 z-20 border-b border-[#ecd0c8] bg-[#fffaf5]/95 backdrop-blur-sm">
      <div class="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
        <RouterLink
          :to="{ name: 'home' }"
          class="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#e3c3ba] bg-[#fffdf8] px-3 py-1.5 font-hand text-sm text-[#6a4c49] transition hover:-translate-y-0.5 hover:border-[#e68fb0] sm:gap-1.5 sm:px-3.5 sm:text-base"
        >
          <span class="text-[#d27694]" aria-hidden="true">←</span>
          <span class="hidden sm:inline">Back </span>Home
        </RouterLink>

        <RouterLink :to="{ name: 'home' }" class="text-lg font-extrabold tracking-tight text-[#5c403e] sm:text-xl">
          viham <span class="text-sm text-[#e07099]" aria-hidden="true">♥</span>
        </RouterLink>

        <nav class="flex items-center gap-1.5 sm:gap-2" aria-label="Page navigation">
          <RouterLink
            :to="{ name: 'gallery' }"
            class="rounded-full border border-[#e3c3ba] bg-[#fffdf8] px-2.5 py-1.5 text-xs font-bold text-[#684b49] transition hover:bg-[#ffeef3] sm:px-3 sm:text-sm"
          >
            Gallery
          </RouterLink>
          <a
            href="/blog.html"
            class="rounded-full border border-[#8ec4a8] bg-[#e6f6ed] px-2.5 py-1.5 text-xs font-bold text-[#2f5e48] transition hover:bg-[#d5eedf] sm:px-3 sm:text-sm"
          >
            Blog
          </a>
        </nav>
      </div>
    </header>

    <main class="mx-auto w-full max-w-5xl flex-1 px-4 pb-14 pt-8 sm:px-6 sm:pb-16 sm:pt-14">
      <!-- Intro Hero -->
      <section class="text-center">
        <p class="font-hand text-lg text-[#b94e76] sm:text-xl">behind the scrapbook</p>
        <h1 class="mt-1 text-3xl font-extrabold tracking-tight text-[#5c403e] sm:text-5xl lg:text-6xl">
          More About Us
        </h1>
        <p class="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#715350] sm:mt-4 sm:text-base">
          Cerita kecil tentang kolaborasi manis antara desain tangan Vicha dan kode dari Ilham—dua
          sahabat SMP di Indonesia yang suka bikin proyek seru bareng bertema ice cream &amp; jurnal
          scrapbook.
        </p>
      </section>

      <!-- Main Story Scrapbook Card -->
      <section class="scrapbook-card mx-auto mt-8 max-w-3xl rounded-3xl p-5 sm:mt-10 sm:p-10">
        <span class="scrapbook-tape -top-3 left-8 -rotate-3" aria-hidden="true"></span>
        <span class="scrapbook-tape -top-3 right-8 rotate-3" aria-hidden="true"></span>

        <div class="flex flex-col gap-6 sm:flex-row sm:items-center">
          <img
            src="/assets/home/ice-cream.png"
            alt="Ice cream mascot decoration"
            class="pointer-events-none mx-auto w-28 shrink-0 object-contain sm:mx-0 sm:w-32"
          />
          <div>
            <p class="font-hand text-lg text-[#b94e76]">how we started</p>
            <h2 class="text-2xl font-extrabold text-[#5c403e]">One draws it, one brings it to life</h2>
            <p class="mt-3 text-sm leading-relaxed text-[#644846] sm:text-[15px]">
              Semuanya bermula dari kesukaan kami yang sama pada hal-hal kreatif. Vicha suka
              menggambar, merancang tata letak yang imut, dan membuat nuansa scrapbook seperti buku
              jurnal asli. Sementara itu, Ilham suka ngoding dan mengubah sketsa-sketsa tersebut
              menjadi website interaktif yang bisa dibuka di HP maupun komputer.
            </p>
            <p class="mt-3 text-sm leading-relaxed text-[#644846] sm:text-[15px]">
              Jadi daripada ide kami cuma tersimpan di galeri HP, kami membangun
              <strong>viham</strong>—ruang kecil di internet untuk menyimpan kenangan, ilustrasi,
              dan catatan blog kami sendiri.
            </p>
          </div>
        </div>

        <div class="mt-8 grid gap-4 sm:grid-cols-2">
          <div class="rounded-2xl border border-[#f0b2c8] bg-[#fff4f7] p-5">
            <span class="font-hand text-lg text-[#b94e76]">Vicha's corner</span>
            <h3 class="mt-1 text-base font-extrabold text-[#5c403e]">Visual, Sprite &amp; Scrapbook</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-[#715350]">
              Mendesain background desktop &amp; mobile, tanda selamat datang, stiker gallery,
              ilustrasi halaman jurnal, dan surat lipat interaktif yang hangat dan lucu.
            </p>
          </div>

          <div class="rounded-2xl border border-[#a7d4ba] bg-[#f1faf5] p-5">
            <span class="font-hand text-lg text-[#2f5e48]">Ilham's corner</span>
            <h3 class="mt-1 text-base font-extrabold text-[#5c403e]">Code &amp; Interactivity</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-[#715350]">
              Merangkai aplikasi dengan Bun, TypeScript, Vue 3, Vue Router, dan Tailwind CSS—lengkap
              dengan mekanik halaman buku responsif, SFX kertas opsional, dan halaman blog mandiri.
            </p>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="mt-8 flex flex-wrap items-center justify-center gap-3 border-t border-dashed border-[#e8c7be] pt-6">
          <RouterLink
            :to="{ name: 'gallery' }"
            class="inline-flex items-center gap-2 rounded-full border-2 border-[#d97c9f] bg-[#ffdbe7] px-5 py-2.5 text-sm font-extrabold text-[#5c3642] transition hover:-translate-y-0.5 hover:bg-[#ffcce0]"
          >
            <span>Lihat Gallery Jurnal</span>
            <span aria-hidden="true">→</span>
          </RouterLink>
          <a
            href="/blog.html"
            class="inline-flex items-center gap-2 rounded-full border-2 border-[#7bb898] bg-[#e5f5ec] px-5 py-2.5 text-sm font-bold text-[#2d5944] transition hover:-translate-y-0.5 hover:bg-[#d5eedf]"
          >
            <span>Buka Halaman Blog</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      <!-- Social Media Section at the very bottom -->
      <SocialLinks />
    </main>

    <SiteFooter />
  </div>
</template>
