import { Link } from 'react-router-dom'
import './seasonal.css'

const tiles = [
  {
    key: 'winter-noel',
    tag: 'Thu Đông 2026',
    title: 'Thu Đông & Set Noel',
    text: 'Áo phao siêu nhẹ, da lộn và nỉ cotton giữ ấm cho những ngày cuối năm.',
    cta: 'Khám phá ngay',
    imageFile: '/images/campaigns/tile-1.jpg',
    to: '#campaign-winter',
  },
  {
    key: 'newyear-party',
    tag: 'New Year Edit',
    title: 'Set Tiệc Năm Mới',
    text: 'Blazer Premio, sơ mi tinh tế và quần âu slimfit cho tiệc tất niên.',
    cta: 'Xem bộ sưu tập',
    imageFile: '/images/campaigns/tile-3.jpg',
    to: '#campaign-office',
  },
  {
    key: 'sport-active',
    tag: 'Activewear',
    title: 'Đồ Thể Thao & Chạy Bộ',
    text: 'Khoác gió phản quang 360° và vải ExDry thoáng khí đa năng.',
    cta: 'Mua đồ tập',
    imageFile: '/images/campaigns/tile-2.jpg',
    to: '#campaign-sport',
  },
]

function scrollToCampaign(event: React.MouseEvent<HTMLAnchorElement>, target: string) {
  if (!target.startsWith('#')) return
  const element = document.getElementById(target.slice(1))
  if (!element) return
  event.preventDefault()
  element.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function SeasonalBanners() {
  return (
    <section className="seasonal-tiles" aria-label="Bộ sưu tập theo mùa">
      {tiles.map((tile) =>
        tile.to.startsWith('#') ? (
          <a key={tile.key} href={tile.to} onClick={(e) => scrollToCampaign(e, tile.to)}>
            <img src={tile.imageFile} alt={tile.title} loading="lazy" />
            <span>
              <em>{tile.tag}</em>
              <strong>{tile.title}</strong>
              <small>{tile.text}</small>
              <b>{tile.cta}</b>
            </span>
          </a>
        ) : (
          <Link key={tile.key} to={tile.to}>
            <img src={tile.imageFile} alt={tile.title} loading="lazy" />
            <span>
              <em>{tile.tag}</em>
              <strong>{tile.title}</strong>
              <small>{tile.text}</small>
              <b>{tile.cta}</b>
            </span>
          </Link>
        ),
      )}
    </section>
  )
}
