import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './layouts/StoreLayout'
import { CustomerOnly } from './layouts/CustomerOnly'
import { Profile } from './features/account/Profile'
import { Addresses } from './features/account/Addresses'
import { Login } from './features/auth/Login'
import { Register } from './features/auth/Register'
import { Home } from './features/catalog/Home'
import { Catalog } from './features/catalog/Catalog'
import { ProductDetail } from './features/catalog/ProductDetail'
import { CartPage } from './features/checkout/CartPage'
import { Checkout } from './features/checkout/Checkout'
import { Success } from './features/checkout/Success'
import { Orders } from './features/orders/Orders'
import { OrderDetail } from './features/orders/OrderDetail'
import { Returns } from './features/returns/Returns'
import { NewReturn } from './features/returns/NewReturn'
import { ReturnDetail } from './features/returns/ReturnDetail'
import { ReturnPolicyPage } from './features/returns/ReturnPolicyPage'
import { Reviews } from './features/reviews/Reviews'
import { NotFound } from './pages/NotFound'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Catalog />} />
          <Route path="/products/:productId" element={<ProductDetail />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/checkout/success/:orderCode" element={<Success />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/policies/returns" element={<ReturnPolicyPage />} />
          <Route element={<CustomerOnly />}>
            <Route path="/account/profile" element={<Profile />} />
            <Route path="/account/addresses" element={<Addresses />} />
            <Route path="/account/orders" element={<Orders />} />
            <Route path="/account/orders/:orderCode" element={<OrderDetail />} />
            <Route path="/account/returns" element={<Returns />} />
            <Route path="/account/returns/new" element={<NewReturn />} />
            <Route path="/account/returns/:returnId" element={<ReturnDetail />} />
            <Route path="/account/reviews" element={<Reviews />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
