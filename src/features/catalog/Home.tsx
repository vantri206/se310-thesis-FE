import { dataSource } from '../../api'
import { ApiHome } from './ApiHome'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { demoPolicy, money } from '../../domain'
import { products } from '../../seed'
import * as svc from '../../services'
import { ProductCard } from '../../components/ProductCard'

export function Home() {
  return dataSource === 'api' ? <ApiHome /> : <DemoHome />
}

function DemoHome() {
  svc.useDemoState()
  return (
    <>
      <section className="hero">
        <img
          className="hero-art"
          src="/images/products/P17-1.webp"
          alt="Người mẫu mặc áo thun trắng"
        />
        <div className="container hero-content">
          <p className="eyebrow">THEMIS / EVERYDAY EDITION</p>
          <h1>
            <span className="hero-line">Mặc đẹp</span>{' '}
            <em>
              <span className="hero-line">theo cách</span>{' '}
              <span className="hero-line">của bạn.</span>
            </em>
          </h1>
          <p>Những món đồ tinh gọn, dễ phối cho mọi chuyển động thường ngày.</p>
          <Link className="button primary hero-cta" to="/products">
            KHÁM PHÁ BỘ SƯU TẬP <ArrowRight size={17} />
          </Link>
        </div>
      </section>
      <div className="store-perks">
        <div className="container perks-inner">
          <span>Chọn đúng phong cách</span>
          <span>Miễn phí vận chuyển từ {money(demoPolicy.freeShippingThreshold)}</span>
          <span>Hỗ trợ đổi trả trong {demoPolicy.returnWindowDays} ngày</span>
        </div>
      </div>
      <section className="container section">
        <div className="section-head">
          <div>
            <p className="eyebrow">NEW ARRIVALS</p>
            <h2>Thiết kế mới</h2>
          </div>
          <Link to="/products">Xem tất cả →</Link>
        </div>
        <div className="product-grid">
          {['P17', 'P03', 'P05', 'P14']
            .map((id) => products.find((product) => product.id === id)!)
            .map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
        </div>
      </section>
      <section className="container editorial">
        <img
          src="/images/editorial-coolmate-polo.jpg"
          alt="Người mẫu mặc áo polo xanh"
          loading="lazy"
        />
        <div className="editorial-copy">
          <p className="eyebrow">THEMIS FASHION STUDIO</p>
          <h2>
            Ít hơn, <em>chất hơn.</em>
          </h2>
          <p>
            Từ chiếc áo thun quen thuộc đến những lớp phối mới, tìm thiết kế có thể đi cùng bạn qua
            nhiều khoảnh khắc.
          </p>
          <Link className="button outline" to="/products?category=CAT1">
            KHÁM PHÁ ÁO THUN <ArrowRight size={17} />
          </Link>
        </div>
      </section>
      <section className="container section">
        <div className="section-head">
          <div>
            <p className="eyebrow">THEMIS EDIT</p>
            <h2>{svc.currentUser()?.consentRecommendations ? 'Gợi ý cho bạn' : 'Được quan tâm'}</h2>
          </div>
        </div>
        <div className="product-grid">
          {svc.recommendations().map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </>
  )
}
