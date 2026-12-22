import type { StoreProduct } from './useStoreProducts'

export type LookTheme = 'winter' | 'party' | 'active'

export type Look = {
  key: 'look-1' | 'look-2' | 'look-3' | 'look-4' | 'look-5' | 'look-6'
  theme: LookTheme
  title: string
  text: string
  occasion: string
  photo: string
  slugs: string[]
}

export const lookFilterTabs: { key: 'all' | LookTheme; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'winter', label: 'Mùa Đông & Noel' },
  { key: 'party', label: 'Tiệc Năm Mới' },
  { key: 'active', label: 'Street & Thể Thao' },
]

export const looks: Look[] = [
  {
    key: 'look-3',
    theme: 'winter',
    title: 'Layering Da Lộn & Nỉ Thu Đông',
    text: 'Áo khoác da lộn Velora khoác ngoài áo nỉ Cotton Fleece và quần jeans straight.',
    occasion: 'outdoor',
    photo: '/images/campaigns/look-3.webp',
    slugs: [
      'torano-ao-khoac-da-lon-velora',
      'torano-ao-ni-chui-dau-gwtw901',
      '160store-quan-jean-stration-straight',
    ],
  },
  {
    key: 'look-4',
    theme: 'winter',
    title: 'Set Ấm Đại Hàn & Noel',
    text: 'Áo phao dày có mũ Ultrawarm phối quần nỉ tối màu giữ nhiệt tối đa.',
    occasion: 'outdoor',
    photo: '/images/campaigns/look-4.jpg',
    slugs: ['coolmate-ao-phao-ultrawarm-puffer', 'torano-quan-ni-bo-tron-gwbs502'],
  },
  {
    key: 'look-5',
    theme: 'party',
    title: 'Lịch Lãm Tiệc Tất Niên & Năm Mới',
    text: 'Blazer Business Premio phối sơ mi kẻ Aristino và quần âu slimfit.',
    occasion: 'work',
    photo: '/images/campaigns/look-5.jpg',
    slugs: [
      'aristino-blazer-premio-1bz0120h0',
      'aristino-so-mi-regular-als151f0h2',
      'torano-quan-au-slimfit-gabt006',
    ],
  },
  {
    key: 'look-6',
    theme: 'active',
    title: 'Streetwear Dạo Phố Cuối Năm',
    text: 'Áo thun Homefield phối quần jeans straight và hoodie zip đỏ đô.',
    occasion: 'casual',
    photo: '/images/campaigns/look-6.jpg',
    slugs: [
      '160store-ao-thun-homefield',
      '160store-quan-jean-stration-straight',
      '160store-ao-hoodie-zip-orgnls',
    ],
  },
  {
    key: 'look-1',
    theme: 'active',
    title: 'Chạy Bộ Đêm Phản Quang 360°',
    text: 'Áo khoác chạy bộ phản quang 360° phối quần shorts 2 lớp Fast & Free III.',
    occasion: 'sport',
    photo: '/images/campaigns/look-1.jpg',
    slugs: ['coolmate-ao-khoac-chay-bo-360reflect', 'coolmate-quan-shorts-fast-free-v3'],
  },
  {
    key: 'look-2',
    theme: 'active',
    title: 'Năng Động Đường Chạy & Phòng Tập',
    text: 'Áo khoác thể thao Flexline Active Navy phối quần jogger ExDry.',
    occasion: 'sport',
    photo: '/images/campaigns/look-2.jpg',
    slugs: ['coolmate-ao-khoac-flexline-active', 'coolmate-quan-jogger-exdry'],
  },
]

// Return matched products in the configured lookbook order (preserving availability checks).
export const lookItems = (look: Look, products: StoreProduct[]) =>
  look.slugs.flatMap((slug) =>
    products.filter((item) => item.slug === slug && item.inStock && item.priceMin !== null),
  )
