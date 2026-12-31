<script setup lang="ts">
import { RouterLink } from 'vue-router'
import SiteFooter from '../components/SiteFooter.vue'
</script>

<template>
  <div class="min-h-screen flex flex-col bg-[#fffaf5]">
    <main class="relative flex-1 isolate overflow-hidden">
      <!-- Responsive decorative background -->
      <picture class="pointer-events-none absolute inset-0 -z-10 select-none" aria-hidden="true">
        <source media="(max-width: 767px)" srcset="/assets/home/background-mobile.png" />
        <img
          src="/assets/home/background-desktop.png"
          alt=""
          class="h-full w-full object-cover object-top md:object-fill"
        />
      </picture>

      <!-- Top compact navigation bar -->
      <header class="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:gap-3 sm:px-6 sm:pt-4 lg:px-8">
        <RouterLink
          :to="{ name: 'home' }"
          class="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-[#f0b2c8] bg-[#fffdf8]/95 px-3 py-1 text-base font-extrabold tracking-tight text-[#5c403e] shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 sm:gap-1.5 sm:px-4 sm:py-1.5 sm:text-lg"
        >
          viham
          <span class="text-sm text-[#e07099]" aria-hidden="true">♥</span>
        </RouterLink>

        <nav class="flex items-center gap-1.5 sm:gap-2.5" aria-label="Main navigation">
          <RouterLink
            :to="{ name: 'gallery' }"
            class="rounded-full border border-[#e3c3ba] bg-[#fffdf8]/95 px-2.5 py-1.5 text-xs font-bold text-[#684b49] shadow-sm transition hover:-translate-y-0.5 hover:border-[#e68fb0] hover:bg-[#ffeef3] sm:px-3.5 sm:text-sm"
          >
            Gallery
          </RouterLink>
          <RouterLink
            :to="{ name: 'about' }"
            class="rounded-full border border-[#e3c3ba] bg-[#fffdf8]/95 px-2.5 py-1.5 text-xs font-bold text-[#684b49] shadow-sm transition hover:-translate-y-0.5 hover:border-[#e68fb0] hover:bg-[#ffeef3] sm:px-3.5 sm:text-sm"
          >
            About
          </RouterLink>
          <a
            href="/blog.html"
            class="inline-flex items-center gap-1 rounded-full border-2 border-[#8ec4a8] bg-[#e6f6ed]/95 px-2.5 py-1.5 text-xs font-bold text-[#2f5e48] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#d7f0e2] sm:gap-1.5 sm:px-3.5 sm:text-sm"
          >
            <span aria-hidden="true">✎</span>
            Blog
          </a>
        </nav>
      </header>

      <!-- Main Hero & Scrapbook Stage -->
      <section class="relative z-10 mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8 lg:pb-24 lg:pt-12">
        <div class="grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
          <!-- Left column: Welcome Sign + Ice Cream Decoration -->
          <div class="relative flex flex-col items-center lg:col-span-5 lg:items-start">
            <img
              src="/assets/home/welcome-sign.png"
              alt="Welcome to our website!"
              class="pointer-events-none w-full max-w-[300px] object-contain drop-shadow-md sm:max-w-[400px] lg:max-w-full"
            />
            <img
              src="/assets/home/ice-cream.png"
              alt="Sweet pastel ice cream illustration"
              class="pointer-events-none -mt-3 mr-2 w-28 self-end object-contain drop-shadow-sm sm:-mt-6 sm:w-40 lg:-mt-10 lg:mr-6 lg:w-48"
            />
          </div>

          <!-- Right column: Action buttons + Scrapbook info panel + Clickable Gallery Sticky Note -->
          <div class="lg:col-span-7">
            <!-- Navigation buttons positioned ABOVE the short explanation panel -->
            <div class="mb-5 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 lg:justify-start">
              <RouterLink
                :to="{ name: 'about' }"
                class="group inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#d97c9f] bg-[#ffdbe7] px-5 py-2.5 text-sm font-extrabold text-[#5c3642] shadow-[3px_4px_0_rgba(185,78,118,0.28)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#ffcce0] hover:shadow-[4px_6px_0_rgba(185,78,118,0.34)] sm:w-auto sm:text-base"
              >
                <span class="transition-transform group-hover:rotate-12" aria-hidden="true">🍨</span>
                <span>more about us</span>
                <span class="text-[#b94e76] transition-transform group-hover:translate-x-0.5" aria-hidden="true">→</span>
              </RouterLink>

              <a
                href="/blog.html"
                class="group inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#7bb898] bg-[#e5f5ec] px-5 py-2.5 text-sm font-bold text-[#2d5944] shadow-[3px_4px_0_rgba(61,117,89,0.22)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#d5eedf] sm:w-auto sm:text-base"
              >
                <span aria-hidden="true">📓</span>
                <span>tulis blog sendiri</span>
                <span class="transition-transform group-hover:translate-x-0.5" aria-hidden="true">↗</span>
              </a>
            </div>

            <!-- Side-by-side Explanation Panel + Gallery Sticky Note -->
            <div class="grid items-center gap-6 md:grid-cols-12">
              <!-- Scrapbook Explanation Panel (text from Copies of information text.docx) -->
              <article class="scrapbook-card rounded-2xl p-5 sm:p-7 md:col-span-7">
                <span
                  class="scrapbook-tape -top-3 left-6 -rotate-3"
                  aria-hidden="true"
                ></span>
                <span
                  class="scrapbook-tape -top-2.5 right-6 rotate-3"
                  aria-hidden="true"
                ></span>

                <p class="font-hand mb-1 text-lg text-[#b94e76]">a little note from us</p>
                <h1 class="mb-3 text-2xl font-extrabold tracking-tight text-[#5c403e] sm:text-3xl">
                  Some information
                </h1>
                <p class="text-sm leading-relaxed text-[#644846] sm:text-[15px]">
                  This is a website designed by me, Vicha, and my cute friend who actually coded the
                  website, Ilham. So for short, we are some middle schoolers in Indonesia with
                  similar interests. Because he can code and I can design, we can work together and
                  make fun projects—I design the websites and he brings them to life in code.
                </p>
                <p class="mt-3 text-sm leading-relaxed text-[#644846] sm:text-[15px]">
                  For more information about our story and socials, click the
                  <RouterLink
                    :to="{ name: 'about' }"
                    class="font-bold text-[#b94e76] underline decoration-[#f3a2bf] decoration-2 underline-offset-4 hover:text-[#96385c]"
                  >
                    "more about us"
                  </RouterLink>
                  button above.
                </p>

                <div class="mt-5 flex flex-wrap gap-2 border-t border-dashed border-[#e8c7be] pt-4">
                  <span class="rounded-full bg-[#fff1d6] px-3 py-1 text-xs font-bold text-[#8a5628]">
                    🍦 vanilla cream
                  </span>
                  <span class="rounded-full bg-[#ffe5ee] px-3 py-1 text-xs font-bold text-[#9c3f63]">
                    🍓 strawberry scrapbook
                  </span>
                  <span class="rounded-full bg-[#e3f3ea] px-3 py-1 text-xs font-bold text-[#356651]">
                    🍵 handmade journal
                  </span>
                </div>
              </article>

              <!-- Clickable Sticky Note to Gallery -->
              <div class="flex flex-col items-center md:col-span-5">
                <RouterLink
                  :to="{ name: 'gallery' }"
                  aria-label="Open our Gallery journal"
                  class="group relative block w-full max-w-[230px] rounded-xl p-2 transition duration-300 ease-out hover:-translate-y-2 hover:-rotate-3 hover:scale-105 focus-visible:-translate-y-2 focus-visible:scale-105"
                >
                  <img
                    src="/assets/home/sticky-gallery.png"
                    alt="Sticky note button to open the Gallery journal"
                    class="pointer-events-none h-auto w-full object-contain drop-shadow-md transition duration-300 group-hover:drop-shadow-xl"
                  />
                  <span
                    class="font-hand mt-1 block text-center text-base text-[#8f4965] opacity-90 transition group-hover:text-[#b94e76]"
                  >
                    klik untuk buka gallery ♡
                  </span>
                </RouterLink>
              </div>
            </div>
          </div>
        </div>

        <!-- Subtle second scrapbook strip highlighting the collaboration -->
        <div class="mt-12 grid gap-4 rounded-2xl border-2 border-dashed border-[#e8c3b8] bg-[#fffdf9]/90 p-6 shadow-sm sm:grid-cols-3 sm:p-7">
          <div class="flex flex-col gap-1">
            <span class="font-hand text-lg text-[#b94e76]">01 · design</span>
            <h2 class="text-base font-extrabold text-[#5c403e]">Vicha draws the world</h2>
            <p class="text-sm text-[#765855]">
              Every sticky note, journal spread, ice cream sprite, and cozy pastel layout starts as
              her sketch.
            </p>
          </div>
          <div class="flex flex-col gap-1 border-t border-dashed border-[#ebd1c9] pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <span class="font-hand text-lg text-[#356651]">02 · code</span>
            <h2 class="text-base font-extrabold text-[#5c403e]">Ilham brings it alive</h2>
            <p class="text-sm text-[#765855]">
              Built with Bun, Vue 3, TypeScript, and Tailwind CSS so the scrapbook works smoothly on
              phones and PCs.
            </p>
          </div>
          <div class="flex flex-col gap-1 border-t border-dashed border-[#ebd1c9] pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <span class="font-hand text-lg text-[#8a5628]">03 · journal</span>
            <h2 class="text-base font-extrabold text-[#5c403e]">Write your own notes</h2>
            <p class="text-sm text-[#765855]">
              Flip through the gallery book or open
              <a href="/blog.html" class="font-bold text-[#2f5e48] underline underline-offset-2">
                blog.html
              </a>
              to post your own thoughts in localStorage.
            </p>
          </div>
        </div>
      </section>
    </main>

    <SiteFooter />
  </div>
</template>
