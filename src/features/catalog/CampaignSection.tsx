import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { ListingCard } from './ListingCard'
import { resolveProductsBySlugs, type CampaignConfig } from './campaigns'
import type { StoreProduct } from './useStoreProducts'

export function CampaignSection({
  campaign,
  products,
}: {
  campaign: CampaignConfig
  products: StoreProduct[]
}) {
  const matched = resolveProductsBySlugs(campaign.productSlugs, products)
  if (products.length > 0 && matched.length === 0) return null

  return (
    <section
      id={campaign.anchorId}
      className={`campaign-section campaign-surface-${campaign.surface}`}
      aria-labelledby={`${campaign.anchorId}-heading`}
    >
      {campaign.artworkMode ? (
        <Link className="campaign-banner artwork artwork-only" to={campaign.ctaHref} aria-label={campaign.title}>
          <img className="campaign-banner-bg" src={campaign.bannerFile} alt={campaign.alt} loading="lazy" />
          <span className="campaign-cta-pill">
            {campaign.ctaLabel} <ArrowRight size={15} aria-hidden="true" />
          </span>
        </Link>
      ) : (
        <div className="campaign-banner editorial-mode">
          <img className="campaign-banner-bg" src={campaign.bannerFile} alt={campaign.alt} loading="lazy" />
          <div className="campaign-banner-scrim" aria-hidden="true" />
          <div className="container campaign-banner-copy">
            <span className="campaign-eyebrow">{campaign.eyebrow}</span>
            <h2 id={`${campaign.anchorId}-heading`}>{campaign.title}</h2>
            <p>{campaign.subtitle}</p>
            <Link className="button campaign-cta-btn" to={campaign.ctaHref}>
              {campaign.ctaLabel} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {matched.length > 0 && (
        <div className="container campaign-shelf-wrap">
          <div className="section-head campaign-shelf-head">
            <div>
              {campaign.artworkMode && <h2 id={`${campaign.anchorId}-heading`}>{campaign.title}</h2>}
              {!campaign.artworkMode && <h3>Sản phẩm trong bộ sưu tập</h3>}
            </div>
            <Link to={campaign.ctaHref}>Xem tất cả →</Link>
          </div>
          <ul className="campaign-product-grid" aria-label={campaign.title}>
            {matched.map((product) => (
              <li key={product.productId}>
                <ListingCard product={product} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
