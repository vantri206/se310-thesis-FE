import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { money } from '../../domain'
import type { StoreProduct } from './useStoreProducts'

export type HeroSlide = {
  key: string
  tone: 'blush' | 'coral' | 'cocoa'
  title: string
  text: string
  cta: string
  to: string
  products: StoreProduct[]
}
const intervalMs = 7000

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0)
  // People who ask their device for less motion start with the banner standing still.
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [held, setHeld] = useState(false)
  const touchStart = useRef<number | null>(null)
  const count = slides.length
  const current = index % count
  const move = (step: number) => setIndex((current + step + count) % count)

  useEffect(() => {
    if (!playing || held || count < 2) return
    const timer = setTimeout(() => setIndex((current + 1) % count), intervalMs)
    return () => clearTimeout(timer)
  }, [playing, held, count, current])

  return (
    <section
      className="hero-carousel"
      aria-roledescription="băng chuyền"
      aria-label="Nổi bật"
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
      {slides.map((slide, position) => (
        <div
          key={slide.key}
          className={`hero-slide ${slide.tone}` + (position === current ? ' current' : '')}
          role="group"
          aria-roledescription="trang"
          aria-label={`${position + 1} trên ${count}`}
          aria-hidden={position !== current}
          inert={position !== current}
        >
          <div className="hero-slide-copy">
            <h2>{slide.title}</h2>
            <p>{slide.text}</p>
            <Link className="button hero-slide-cta" to={slide.to}>
              {slide.cta}
            </Link>
          </div>
          <div className="hero-slide-photos">
            {slide.products.map((product) => (
              <Link key={product.productId} to={'/products/' + product.productId}>
                <img
                  src={product.image!.imageUrl!}
                  alt=""
                  loading={position === 0 ? 'eager' : 'lazy'}
                />
                <span className="hero-tag">
                  <span>{product.name}</span>
                  <strong>{money(product.priceMin!)}</strong>
                  {product.compareAtPrice ? <s>{money(product.compareAtPrice)}</s> : null}
                </span>
              </Link>
            ))}
          </div>
        </div>
      ))}
      {count > 1 && (
        <div className="hero-controls">
          <button type="button" aria-label="Banner trước" onClick={() => move(-1)}>
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <span aria-live={playing ? 'off' : 'polite'}>
            {current + 1}/{count}
          </span>
          <button type="button" aria-label="Banner sau" onClick={() => move(1)}>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={playing ? 'Tạm dừng banner' : 'Tự chuyển banner'}
            onClick={() => setPlaying(!playing)}
          >
            {playing ? (
              <Pause size={18} aria-hidden="true" />
            ) : (
              <Play size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </section>
  )
}
