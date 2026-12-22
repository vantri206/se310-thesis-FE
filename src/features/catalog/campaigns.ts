import type { StoreProduct } from './useStoreProducts'

export type HeroSlideConfig = {
  id: string
  artworkMode: boolean
  imageFile: string
  alt: string
  eyebrow?: string
  title: string
  subtitle: string
  ctaLabel: string
  href: string
  previewSlugs?: string[]
}

export type CampaignConfig = {
  id: string
  anchorId: string
  eyebrow: string
  title: string
  subtitle: string
  ctaLabel: string
  ctaHref: string
  bannerFile: string
  artworkMode: boolean
  alt: string
  surface: 'light' | 'muted'
  productSlugs: string[]
}

// Hero slides in priority order: Noel, Winter Puffer, Year-End Shock Sale, New Year Party, Dong Giao.
export const heroSlideConfigs: HeroSlideConfig[] = [
  {
    id: 'hero-noel',
    artworkMode: true,
    imageFile: '/images/campaigns/hero-noel.jpg',
    alt: 'Giáng sinh 2026 — BST đồ ấm mùa lễ hội',
    title: 'Mùa Lễ Hội Giáng Sinh 2026',
    subtitle: 'Set đồ Giáng sinh ấm áp với áo phao Ultrawarm, áo giữ nhiệt và hoodie đỏ đô.',
    ctaLabel: 'Xem Set Đồ Noel',
    href: '#campaign-winter',
  },
  {
    id: 'hero-winter',
    artworkMode: false,
    imageFile: '/images/campaigns/hero-winter.jpg',
    alt: 'Thu Đông 2026 — Áo phao & layering giữ ấm',
    eyebrow: 'THU ĐÔNG 2026',
    title: 'Áo Phao & Layering Giữ Ấm',
    subtitle: 'Áo phao siêu nhẹ, áo khoác da lộn và nỉ cotton giữ nhiệt tối đa cho ngày đại hàn.',
    ctaLabel: 'Khám phá BST Thu Đông',
    href: '#campaign-winter',
    previewSlugs: [
      'coolmate-ao-phao-ultrawarm-puffer',
      'yody-ao-khoac-gio-2-mat',
      'torano-ao-khoac-da-lon-velora',
    ],
  },
  {
    id: 'hero-sale',
    artworkMode: true,
    imageFile: '/images/campaigns/hero-sale.webp',
    alt: 'Giảm giá sốc cuối năm đến 70%',
    title: 'Giảm Giá Sốc Cuối Năm đến 70%',
    subtitle: 'Săn ngay áo khoác, hoodie zip và denim giá tốt nhất mùa xả kho cuối năm.',
    ctaLabel: 'Săn Deal Cuối Năm',
    href: '/sale',
  },
  {
    id: 'hero-newyear',
    artworkMode: true,
    imageFile: '/images/campaigns/hero-newyear.jpg',
    alt: 'Set Năm Mới & Tiệc Cuối Năm lịch lãm',
    title: 'Set Năm Mới & Tiệc Cuối Năm',
    subtitle: 'Blazer Premio, sơ mi tinh tế và quần âu slimfit cho mọi buổi tiệc tất niên.',
    ctaLabel: 'Chọn Set Tiệc Năm Mới',
    href: '#campaign-office',
  },
  {
    id: 'hero-main',
    artworkMode: true,
    imageFile: '/images/campaigns/hero-main.jpg',
    alt: 'THEMIS Đông Giao — Bộ sưu tập lễ hội cuối năm',
    title: 'Đông Giao — BST Lễ Hội Cuối Năm',
    subtitle: 'Sự giao thoa giữa phom dáng cấu trúc và bảng màu lễ hội cuối năm.',
    ctaLabel: 'Khám phá Đông Giao',
    href: '#campaign-office',
  },
]

export const campaignConfigs: CampaignConfig[] = [
  {
    id: 'winter',
    anchorId: 'campaign-winter',
    eyebrow: 'THU ĐÔNG & NOEL 2026',
    title: 'Thu Đông & Set Noel Giữ Ấm',
    subtitle:
      'Áo phao Ultrawarm, áo khoác gió 2 mặt, da lộn Velora và set nỉ Cotton Fleece cho mùa Noel & đại hàn.',
    ctaLabel: 'Mua Đồ Thu Đông',
    ctaHref: '/products?suitableFor=outdoor',
    bannerFile: '/images/campaigns/hero-winter.jpg',
    artworkMode: false,
    alt: 'Chiến dịch Thu Đông & Set Noel Giữ Ấm',
    surface: 'light',
    productSlugs: [
      'yody-ao-khoac-gio-2-mat',
      'coolmate-ao-phao-ultrawarm-puffer',
      'torano-ao-khoac-da-lon-velora',
      'torano-ao-ni-chui-dau-gwtw901',
      'torano-quan-ni-bo-tron-gwbs502',
    ],
  },
  {
    id: 'street',
    anchorId: 'campaign-street',
    eyebrow: 'YEAR-END SHOCK SALE',
    title: 'Giảm Giá Sốc Cuối Năm & Streetwear Denim',
    subtitle:
      'Hoodie Zip Đỏ Đô đón Noel giảm sâu, quần jeans straight/baggy và sơ mi flannel trẻ trung.',
    ctaLabel: 'Săn Deal Streetwear',
    ctaHref: '/sale',
    bannerFile: '/images/campaigns/hero-street.jpg',
    artworkMode: true,
    alt: 'Chiến dịch Giảm Giá Sốc Cuối Năm & Streetwear Denim',
    surface: 'muted',
    productSlugs: [
      '160store-ao-hoodie-zip-orgnls',
      '160store-ao-thun-homefield',
      '160store-quan-jean-stration-straight',
      '160store-quan-jean-rugged-baggy',
      '160store-ao-so-mi-gridline-loose',
    ],
  },
  {
    id: 'office',
    anchorId: 'campaign-office',
    eyebrow: 'NEW YEAR PARTY EDIT',
    title: 'Set Năm Mới & Tiệc Cuối Năm Smart-Casual',
    subtitle:
      'Blazer nhung tăm, sơ mi dài tay chuẩn phom, polo tối giản và quần âu cho tiệc tất niên & đầu năm.',
    ctaLabel: 'Khám Phá Set Tiệc',
    ctaHref: '/products?suitableFor=work',
    bannerFile: '/images/campaigns/hero-office.jpg',
    artworkMode: true,
    alt: 'Chiến dịch Set Năm Mới & Tiệc Cuối Năm Smart-Casual',
    surface: 'light',
    productSlugs: [
      'aristino-blazer-premio-1bz0120h0',
      'aristino-so-mi-regular-als151f0h2',
      'torano-so-mi-dai-tay-hatb301',
      'torano-ao-polo-tron-estp038',
      'torano-quan-au-slimfit-gabt006',
    ],
  },
  {
    id: 'sport',
    anchorId: 'campaign-sport',
    eyebrow: 'ACTIVEWEAR 360°',
    title: 'Thể Thao & Chạy Bộ Activewear',
    subtitle:
      'Áo khoác gió Flexline, bộ chạy bộ phản quang 360Reflect™ và quần jogger thấm hút ExDry.',
    ctaLabel: 'Khám Phá Activewear',
    ctaHref: '/products?suitableFor=sport',
    bannerFile: '/images/campaigns/hero-sport.jpg',
    artworkMode: false,
    alt: 'Chiến dịch Thể Thao & Chạy Bộ Activewear',
    surface: 'muted',
    productSlugs: [
      'coolmate-ao-khoac-flexline-active',
      'coolmate-ao-khoac-chay-bo-360reflect',
      'coolmate-ao-thun-chay-bo-360reflect',
      'coolmate-quan-shorts-fast-free-v3',
      'coolmate-quan-jogger-exdry',
    ],
  },
]

export function resolveProductsBySlugs(slugs: string[], products: StoreProduct[]): StoreProduct[] {
  const bySlug = new Map<string, StoreProduct>()
  for (const product of products) {
    if (product.slug) bySlug.set(product.slug, product)
  }
  return slugs.flatMap((slug) => {
    const found = bySlug.get(slug)
    return found ? [found] : []
  })
}
