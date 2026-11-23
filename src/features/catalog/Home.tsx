import { dataSource } from '../../api'
import { PublicCoupons } from '../customer/Benefits'
import { ApiHomeProducts } from './ApiHomeProducts'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { demoPolicy, money } from '../../domain'
import { categories, products } from '../../seed'
import * as svc from '../../services'
import { ProductCard } from '../../components/ProductCard'

export function Home() {
  svc.useDemoState()
  const api = dataSource === 'api'
  const categoryQuery: Record<string, string> = {
    CAT1: 'áo thun',
    CAT2: 'sơ mi',
    CAT3: 'quần',
    CAT4: 'áo',
  }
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
      {api && (
        <div className="container section">
          <PublicCoupons />
        </div>
      )}
      <section className="container section">
        <div className="section-head">
          <div>
            <p className="eyebrow">DANH MỤC</p>
            <h2>Khám phá Themis</h2>
          </div>
        </div>
        <div className="category-grid">
          {categories.map((c, i) => (
            <Link
              key={c.id}
              className="category-card"
              to={
                api
                  ? '/products?' +
                    new URLSearchParams({ category: c.id.slice(3), q: categoryQuery[c.id] })
                  : `/products?category=${c.id}`
              }
            >
              <img src={`/images/products/P${String(i * 4 + 1).padStart(2, '0')}-1.jpg`} alt="" />
              <span>
                {c.name} <ArrowRight size={17} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="container section">
        <div className="section-head">
          <div>
            <p className="eyebrow">{api ? 'THEMIS COLLECTION' : 'NEW ARRIVALS'}</p>
            <h2>{api ? 'Áo cho mỗi ngày' : 'Thiết kế mới'}</h2>
          </div>
          <Link to={api ? '/products?q=áo' : '/products'}>Xem tất cả →</Link>
        </div>
        {api ? (
          <ApiHomeProducts query="áo" />
        ) : (
          <div className="product-grid">
            {['P17', 'P03', 'P05', 'P14']
              .map((id) => products.find((product) => product.id === id)!)
              .map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
          </div>
        )}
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
          <Link
            className="button outline"
            to={api ? '/products?category=1&q=áo+thun' : '/products?category=CAT1'}
          >
            KHÁM PHÁ ÁO THUN <ArrowRight size={17} />
          </Link>
        </div>
      </section>
      <section className="container section">
        <div className="section-head">
          <div>
            <p className="eyebrow">THEMIS EDIT</p>
            <h2>
              {api
                ? 'Quần dễ phối'
                : svc.currentUser()?.consentRecommendations
                  ? 'Gợi ý cho bạn'
                  : 'Được quan tâm'}
            </h2>
          </div>
        </div>
        {api ? (
          <ApiHomeProducts query="quần" category="3" />
        ) : (
          <div className="product-grid">
            {svc.recommendations().map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </>
  )
}
