<script setup lang="ts">
import { siBun, siVuedotjs, siTypescript, siTailwindcss } from 'simple-icons'
import { RouterLink } from 'vue-router'
import { COPYRIGHT_TEXT } from '../lib/types'

const tech = [siBun, siVuedotjs, siTypescript, siTailwindcss]
</script>

<template>
  <footer class="footer text-center">
    <RouterLink class="footer-name" :to="{ name: 'home' }">aviham<span>♥</span></RouterLink>
    <p>made together, with a little sugar</p>
    <div class="footer-meta">
      <span class="font-semibold text-[#ffe8ed]">{{ COPYRIGHT_TEXT }}</span>
      <span class="tech-icons" aria-label="Built with Bun, Vue, TypeScript, and Tailwind CSS">
        <svg v-for="icon in tech" :key="icon.title" viewBox="0 0 24 24" role="img" :aria-label="icon.title">
          <path :d="icon.path" />
        </svg>
      </span>
      <div class="flex items-center gap-4">
        <a href="/blog.html" class="hover:underline">blog</a>
        <RouterLink :to="{ name: 'about' }" class="hover:underline">about</RouterLink>
        <RouterLink :to="{ name: 'home' }" class="hover:underline">back home ↑</RouterLink>
      </div>
    </div>
  </footer>
</template>
