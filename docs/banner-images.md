# Storefront banner & product catalog images

To replace an image, overwrite the file and keep the same name. No code change is needed unless adding a new campaign or lookbook entry.

## Hero carousel (`public/images/campaigns/`)

Configured in `src/features/catalog/campaigns.ts` (`heroSlideConfigs`):

| File (`public/images/campaigns/`) | Dimensions | Mode | Slide | Target |
|---|---|---|---|---|
| `hero-noel.jpg` | 2048×841 | `artworkMode: true` | Mùa Lễ Hội Giáng Sinh 2026 | `#campaign-winter` |
| `hero-winter.jpg` | 1920×1194 | `artworkMode: false` | Thu Đông 2026 — Áo Phao & Layering Giữ Ấm | `#campaign-winter` (previews `coolmate-ao-phao-ultrawarm-puffer`, `yody-ao-khoac-gio-2-mat`, `torano-ao-khoac-da-lon-velora`) |
| `hero-sale.webp` | 1960×980 | `artworkMode: true` | Giảm Giá Sốc Cuối Năm đến 70% | `/sale` |
| `hero-newyear.jpg` | 2560×960 | `artworkMode: true` | Set Năm Mới & Tiệc Cuối Năm | `#campaign-office` |
| `hero-main.jpg` | 16:9 HD (THEMIS) | `artworkMode: true` | Đông Giao — BST Lễ Hội Cuối Năm | `#campaign-office` |

## Campaign strips (`public/images/campaigns/`)

Configured in `src/features/catalog/campaigns.ts` (`campaignConfigs`) and rendered by `src/features/catalog/CampaignSection.tsx`:

| Anchor ID | Banner file | Mode | Matched product slugs (5 each) |
|---|---|---|---|
| `#campaign-winter` | `hero-winter.jpg` | Editorial (`artworkMode: false`) | `yody-ao-khoac-gio-2-mat`, `coolmate-ao-phao-ultrawarm-puffer`, `torano-ao-khoac-da-lon-velora`, `torano-ao-ni-chui-dau-gwtw901`, `torano-quan-ni-bo-tron-gwbs502` |
| `#campaign-street` | `hero-street.jpg` | Artwork (`artworkMode: true`) | `160store-ao-hoodie-zip-orgnls`, `160store-ao-thun-homefield`, `160store-quan-jean-stration-straight`, `160store-quan-jean-rugged-baggy`, `160store-ao-so-mi-gridline-loose` |
| `#campaign-office` | `hero-office.jpg` | Artwork (`artworkMode: true`) | `aristino-blazer-premio-1bz0120h0`, `aristino-so-mi-regular-als151f0h2`, `torano-so-mi-dai-tay-hatb301`, `torano-ao-polo-tron-estp038`, `torano-quan-au-slimfit-gabt006` |
| `#campaign-sport` | `hero-sport.jpg` | Editorial (`artworkMode: false`) | `coolmate-ao-khoac-flexline-active`, `coolmate-ao-khoac-chay-bo-360reflect`, `coolmate-ao-thun-chay-bo-360reflect`, `coolmate-quan-shorts-fast-free-v3`, `coolmate-quan-jogger-exdry` |

## Editorial 3-tile split (`public/images/campaigns/`)

Configured in `src/features/catalog/SeasonalBanners.tsx`:

| File (`public/images/campaigns/`) | Dimensions | Tile | Target |
|---|---|---|---|
| `tile-1.jpg` | 2000×1500 | Thu Đông & Set Noel | `#campaign-winter` |
| `tile-3.jpg` | 2048×1365 | Set Tiệc Năm Mới | `#campaign-office` |
| `tile-2.jpg` | 2000×1500 | Đồ Thể Thao & Chạy Bộ | `#campaign-sport` |

## Interactive Lookbook (`public/images/campaigns/`)

Configured in `src/features/catalog/lookbook.ts` (`looks`):

| File (`public/images/campaigns/`) | Theme | Title | Matched product slugs |
|---|---|---|---|
| `look-3.webp` | `winter` | Layering Da Lộn & Nỉ Thu Đông | `torano-ao-khoac-da-lon-velora`, `torano-ao-ni-chui-dau-gwtw901`, `160store-quan-jean-stration-straight` |
| `look-4.jpg` | `winter` | Set Ấm Đại Hàn & Noel | `coolmate-ao-phao-ultrawarm-puffer`, `torano-quan-ni-bo-tron-gwbs502` |
| `look-5.jpg` | `party` | Lịch Lãm Tiệc Tất Niên & Năm Mới | `aristino-blazer-premio-1bz0120h0`, `aristino-so-mi-regular-als151f0h2`, `torano-quan-au-slimfit-gabt006` |
| `look-6.jpg` | `active` | Streetwear Dạo Phố Cuối Năm | `160store-ao-thun-homefield`, `160store-quan-jean-stration-straight`, `160store-ao-hoodie-zip-orgnls` |
| `look-1.jpg` | `active` | Chạy Bộ Đêm Phản Quang 360° | `coolmate-ao-khoac-chay-bo-360reflect`, `coolmate-quan-shorts-fast-free-v3` |
| `look-2.jpg` | `active` | Năng Động Đường Chạy & Phòng Tập | `coolmate-ao-khoac-flexline-active`, `coolmate-quan-jogger-exdry` |

## Brand catalog product photos (`public/images/brand-catalog/`)

Each of the 20 catalog products stores 3 angle/color photos in `public/images/brand-catalog/<slug>-1.<ext>`, `-2.<ext>`, `-3.<ext>`.
A sold-out or missing slug is gracefully skipped in campaigns and lookbooks; lookbook cards require at least 2 in-stock matched items to appear.
