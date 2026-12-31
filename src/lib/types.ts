export type IceCreamMood =
  | 'Vanilla'
  | 'Strawberry'
  | 'Mint'
  | 'Matcha'
  | 'Caramel'
  | 'Blueberry'

export type ThemePreset = 'strawberry' | 'vanilla' | 'mint'

export interface BlogPost {
  id: string
  title: string
  author: string
  mood: IceCreamMood | ''
  content: string
  imageUrl?: string
  createdAt: string
}

export interface GalleryItem {
  id: string
  title: string
  maker: string
  description: string
  imageUrl: string
  createdAt: string
}

export interface SiteSettings {
  soundEnabled: boolean
  theme: ThemePreset
  announcement: string
  updatedAt: string
}

export interface UploadResponse {
  filename: string
  url: string
  size: number
  mimeType: string
}

export const MOOD_OPTIONS: { label: IceCreamMood; emoji: string; badgeClass: string }[] = [
  { label: 'Vanilla', emoji: '🍦', badgeClass: 'bg-[#fff3d6] text-[#8a5628] border-[#ecd29b]' },
  { label: 'Strawberry', emoji: '🍓', badgeClass: 'bg-[#ffe3ec] text-[#9c3f63] border-[#f0b2c8]' },
  { label: 'Mint', emoji: '🌿', badgeClass: 'bg-[#e3f3ea] text-[#2f5e48] border-[#a7d4ba]' },
  { label: 'Matcha', emoji: '🍵', badgeClass: 'bg-[#ebf5de] text-[#456129] border-[#c2d9a0]' },
  { label: 'Caramel', emoji: '🍮', badgeClass: 'bg-[#f8e4d1] text-[#7d4923] border-[#e2bd9b]' },
  { label: 'Blueberry', emoji: '🫐', badgeClass: 'bg-[#e6eafc] text-[#3d4d8f] border-[#b7c1ef]' },
]

export const COPYRIGHT_TEXT = '© 2026 Ahmad Ilham Kurniawan & Avicha Putri Kanaya'
