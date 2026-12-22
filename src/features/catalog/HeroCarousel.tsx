import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { money } from '../../domain'
import type { StoreProduct } from './useStoreProducts'

export type HeroSlide = {
  id: string
  artworkMode: boolean
  imageFile: string
  alt: string
  eyebrow?: string
  title: string
  subtitle: string
  ctaLabel: string
  href: string
  previewProducts?: StoreProduct[]
}

const INTERVAL_MS = 6500

function scrollIfAnchor(event: React.MouseEvent<HTMLAnchorElement>, href: string) {
  if (!href.startsWith('#')) return
  const target = document.getElementById(href.slice(1))
  if (!target) return
  event.preventDefault()
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0)
  // Respect reduced motion preferences on initial load.
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [held, setHeld] = useState(false)
  const touchStart = useRef<number | null>(null)
  const count = slides.length
  const current = count > 0 ? index % count : 0
  const move = (step: number) => setIndex((current + step + count) % count)

  useEffect(() => {
    if (!playing || held || count < 2) return
    const timer = setTimeout(() => setIndex((current + 1) % count), INTERVAL_MS)
    return () => clearTimeout(timer)
  }, [playing, held, count, current])

  if (count === 0) return null

  return (
    <section
      className="hero-carousel"
      aria-roledescription="băng chuyền"
      aria-label="Chiến dịch nổi bật"
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onTouchStart={(event) => (touchStart.current = event.touches[0].clientX)}
      onTouchEnd={(event) => {
        const distance = event.changedTouches[0].clientX - (touchStart.current ?? 0)
        if (touchStart.current !== null && Math.abs(distance) > 48) move(distance < 0 ? 1 : -1)
        touchStart.current = null
      }}
    >
      {slides.map((slide, position) => {
        const isCurrent = position === current
        const isAnchor = slide.href.startsWith('#')
        return (
          <div
            key={slide.id}
            className={
              'hero-slide' +
              (slide.artworkMode ? ' artwork-mode artwork-only' : ' editorial-mode') +
              (isCurrent ? ' current' : '')
            }
            role="group"
            aria-roledescription="trang"
            aria-label={`${position + 1} trên ${count}`}
            aria-hidden={!isCurrent}
            inert={!isCurrent}
          >
            {slide.artworkMode ? (
              isAnchor ? (
                <a
                  className="hero-artwork-link"
                  href={slide.href}
                  aria-label={slide.title}
                  onClick={(e) => scrollIfAnchor(e, slide.href)}
                >
                  <img
                    className="hero-slide-bg"
                    src={slide.imageFile}
                    alt={slide.alt}
                    loading={position === 0 ? 'eager' : 'lazy'}
                  />
                  <span className="hero-artwork-pill">
                    {slide.ctaLabel} <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </a>
              ) : (
                <Link className="hero-artwork-link" to={slide.href} aria-label={slide.title}>
                  <img
                    className="hero-slide-bg"
                    src={slide.imageFile}
                    alt={slide.alt}
                    loading={position === 0 ? 'eager' : 'lazy'}
                  />
                  <span className="hero-artwork-pill">
                    {slide.ctaLabel} <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </Link>
              )
            ) : (
              <>
                <img
                  className="hero-slide-bg campaign-banner-bg"
                  src={slide.imageFile}
                  alt={slide.alt}
                  loading={position === 0 ? 'eager' : 'lazy'}
                />
                <div className="hero-editorial-scrim" aria-hidden="true" />
                <div className="container hero-editorial-layout">
                  <div className="hero-slide-copy">
                    {slide.eyebrow && <span className="hero-eyebrow">{slide.eyebrow}</span>}
                    <h2>{slide.title}</h2>
                    <p>{slide.subtitle}</p>
                    {isAnchor ? (
                      <a
                        className="button hero-slide-cta"
                        href={slide.href}
                        onClick={(e) => scrollIfAnchor(e, slide.href)}
                      >
                        {slide.ctaLabel} <ArrowRight size={16} aria-hidden="true" />
                      </a>
                    ) : (
                      <Link className="button hero-slide-cta" to={slide.href}>
                        {slide.ctaLabel} <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                  {slide.previewProducts && slide.previewProducts.length > 0 && (
                    <div className="hero-preview-chips" aria-label="Sản phẩm gợi ý">
                      {slide.previewProducts.map((product) => (
                        <Link
                          key={product.productId}
                          className="hero-preview-chip"
                          to={'/products/' + product.productId}
                        >
                          {product.image?.imageUrl && (
                            <img
                              src={product.image.imageUrl}
                              alt=""
                              loading={position === 0 ? 'eager' : 'lazy'}
                            />
                          )}
                          <span>
                            <strong>{product.name}</strong>
                            {product.priceMin !== null && <b>{money(product.priceMin)}</b>}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )
      })}

      {count > 1 && (
        <>
          <div className="hero-arrows">
            <button type="button" aria-label="Banner trước" onClick={() => move(-1)}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Banner sau" onClick={() => move(1)}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="hero-dots" role="tablist" aria-label="Chọn banner">
            {slides.map((slide, position) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={position === current}
                aria-label={`Banner ${position + 1}: ${slide.title}`}
                className={position === current ? 'active' : ''}
                onClick={() => setIndex(position)}
              />
            ))}
            <button
              type="button"
              className="hero-play-toggle"
              aria-label={playing ? 'Tạm dừng banner' : 'Tự chuyển banner'}
              onClick={() => setPlaying(!playing)}
            >
              {playing ? (
                <Pause size={13} aria-hidden="true" />
              ) : (
                <Play size={13} aria-hidden="true" />
              )}
            </button>
          </div>
        </>
      )}
    </section>
  )
}
