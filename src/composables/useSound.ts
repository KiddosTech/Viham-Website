import { onMounted, ref } from 'vue'
import { fetchSiteSettings, loadLocalSettings, saveLocalSettings } from '../lib/api'

export type PaperSound = 'flip' | 'open'

const sources: Record<PaperSound, string> = {
  flip: '/audio/paper-flip.mp3',
  open: '/audio/paper-open.mp3',
}

export function useSound() {
  const initial = typeof window !== 'undefined' ? loadLocalSettings() : null
  const muted = ref(initial ? !initial.soundEnabled : false)
  const players = new Map<PaperSound, HTMLAudioElement>()

  onMounted(async () => {
    try {
      const settings = await fetchSiteSettings()
      muted.value = !settings.soundEnabled
    } catch {
      // Keep local preference when API is offline.
    }
  })

  function play(name: PaperSound): void {
    if (muted.value || typeof window === 'undefined' || typeof Audio === 'undefined') {
      return
    }

    try {
      let player = players.get(name)
      if (!player) {
        player = new Audio(sources[name])
        player.preload = 'auto'
        player.addEventListener('error', () => {
          // Silently ignore missing or unreadable audio assets.
        })
        players.set(name, player)
      }

      player.currentTime = 0
      const playback = player.play()
      if (playback && typeof playback.catch === 'function') {
        playback.catch(() => {
          // Browsers may block autoplay or audio file may be absent.
        })
      }
    } catch {
      // Optional sound effects must never break UI interactions.
    }
  }

  function toggleMute(): void {
    muted.value = !muted.value
    try {
      const current = loadLocalSettings()
      saveLocalSettings({
        ...current,
        soundEnabled: !muted.value,
        updatedAt: new Date().toISOString(),
      })
    } catch {
      // Ignore storage errors.
    }
  }

  return { muted, play, toggleMute }
}
