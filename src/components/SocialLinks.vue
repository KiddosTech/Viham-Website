<script setup lang="ts">
export interface SocialLinkItem {
  platform: 'Instagram' | 'TikTok'
  handle: string
  url: string
}

export interface CreatorProfile {
  name: string
  role: string
  flavor: string
  badgeBg: string
  badgeText: string
  cardBorder: string
  socials: SocialLinkItem[]
}

const profiles: CreatorProfile[] = [
  {
    name: 'Ilham',
    role: 'Developer & Coder',
    flavor: 'Mint Chocolate Chip',
    badgeBg: 'bg-[#e3f3ea]',
    badgeText: 'text-[#2f5e48]',
    cardBorder: 'border-[#a7d4ba]',
    socials: [
      {
        platform: 'Instagram',
        handle: '@kiddostech2013',
        url: 'https://www.instagram.com/kiddostech2013/',
      },
      {
        platform: 'TikTok',
        handle: '@KiddosTech',
        url: 'https://www.tiktok.com/KiddosTech',
      },
    ],
  },
  {
    name: 'Vicha',
    role: 'Designer & Illustrator',
    flavor: 'Strawberry Cream',
    badgeBg: 'bg-[#ffe3ec]',
    badgeText: 'text-[#9c3f63]',
    cardBorder: 'border-[#f0b2c8]',
    socials: [
      {
        platform: 'Instagram',
        handle: '@callmevichaa',
        url: 'https://www.instagram.com/callmevichaa/',
      },
      {
        platform: 'TikTok',
        handle: '@call.me.vichaazzz',
        url: 'https://www.tiktok.com/@call.me.vichaazzz',
      },
      {
        platform: 'TikTok',
        handle: '@cilokbumbukacang77',
        url: 'https://www.tiktok.com/@cilokbumbukacang77',
      },
    ],
  },
]
</script>

<template>
  <section id="social-media" class="mt-14 border-t-2 border-dashed border-[#e6c1b7] pt-12" aria-labelledby="social-heading">
    <div class="mb-8 text-center">
      <p class="font-hand text-xl text-[#b94e76]">say hi to us!</p>
      <h2 id="social-heading" class="text-3xl font-extrabold tracking-tight text-[#5c403e] sm:text-4xl">
        Sosial Media
      </h2>
      <p class="mx-auto mt-2 max-w-md text-sm text-[#7a5b58]">
        Temukan karya, cerita, dan proyek terbaru dari Ilham dan Vicha di akun media sosial kami.
      </p>
    </div>

    <div class="grid gap-6 md:grid-cols-2">
      <article
        v-for="profile in profiles"
        :key="profile.name"
        class="rounded-2xl border-2 bg-[#fffdf9] p-6 shadow-[5px_6px_0_rgba(117,73,63,0.1)]"
        :class="profile.cardBorder"
      >
        <div class="mb-4 flex items-start justify-between gap-3 border-b border-dashed border-[#ebd1c9] pb-4">
          <div>
            <h3 class="text-2xl font-extrabold text-[#5c403e]">{{ profile.name }}</h3>
            <p class="text-sm font-medium text-[#7e605d]">{{ profile.role }}</p>
          </div>
          <span
            class="rounded-full px-3 py-1 text-xs font-bold"
            :class="[profile.badgeBg, profile.badgeText]"
          >
            {{ profile.flavor }}
          </span>
        </div>

        <ul class="space-y-2.5">
          <li v-for="link in profile.socials" :key="link.url">
            <a
              :href="link.url"
              target="_blank"
              rel="noopener noreferrer"
              class="group flex items-center justify-between gap-3 rounded-xl border border-[#ead4cd] bg-[#fffaf5] px-4 py-3 text-sm font-bold text-[#5c403e] transition duration-200 hover:-translate-y-0.5 hover:border-[#d97c9f] hover:bg-[#fff0f4]"
            >
              <span class="flex min-w-0 items-center gap-2.5">
                <span
                  class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold"
                  :class="link.platform === 'Instagram' ? 'bg-[#ffe0ea] text-[#a53860]' : 'bg-[#e3f3ea] text-[#285440]'"
                  aria-hidden="true"
                >
                  {{ link.platform === 'Instagram' ? 'IG' : 'TT' }}
                </span>
                <span class="min-w-0">
                  <span class="block text-xs font-medium text-[#8b6b68]">{{ link.platform }}</span>
                  <span class="block break-all sm:break-normal">{{ link.handle }}</span>
                </span>
              </span>
              <span class="shrink-0 text-[#b94e76] transition-transform group-hover:translate-x-0.5" aria-hidden="true">↗</span>
            </a>
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>
