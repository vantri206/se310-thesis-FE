import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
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
import { dataSource } from './api'
import { useRestoreSession } from './useApiSession'
import { Empty } from './components/feedback'
import { AccountFrame } from './layouts/AccountFrame'
import { ApiCatalog } from './features/catalog/ApiCatalog'
import './App.css'

function App() {
  useRestoreSession()
  const api = dataSource === 'api'
  const storefrontPage = (demo: React.ReactNode, title: string) => api ? (
    <div className="container page"><Empty title={title} to="/products" cta="Tìm sản phẩm" /></div>
  ) : demo
  const accountPage = (demo: React.ReactNode, title: string) => api ? (
    <AccountFrame title={title}><Empty title={"API " + title.toLocaleLowerCase("vi") + " chưa được hỗ trợ"} /></AccountFrame>
  ) : demo
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={api ? <Navigate to="/products" replace /> : <Home />} />
          <Route path="/products" element={api ? <ApiCatalog /> : <Catalog />} />
          <Route path="/products/:productId" element={storefrontPage(<ProductDetail />, "Chi tiết sản phẩm chưa có API")} />
          <Route path="/cart" element={storefrontPage(<CartPage />, "Giỏ hàng chưa có API")} />
          <Route path="/checkout" element={storefrontPage(<Checkout />, "Thanh toán chưa có API")} />
          <Route path="/checkout/success/:orderCode" element={storefrontPage(<Success />, "Xác nhận đơn hàng chưa có API")} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/policies/returns" element={<ReturnPolicyPage />} />
          <Route element={<CustomerOnly />}>
            <Route path="/account/profile" element={<Profile />} />
            <Route path="/account/addresses" element={<Addresses />} />
            <Route path="/account/orders" element={accountPage(<Orders />, "Đơn hàng")} />
            <Route path="/account/orders/:orderCode" element={accountPage(<OrderDetail />, "Chi tiết đơn hàng")} />
            <Route path="/account/returns" element={accountPage(<Returns />, "Trả hàng")} />
            <Route path="/account/returns/new" element={accountPage(<NewReturn />, "Tạo yêu cầu trả hàng")} />
            <Route path="/account/returns/:returnId" element={accountPage(<ReturnDetail />, "Chi tiết trả hàng")} />
            <Route path="/account/reviews" element={accountPage(<Reviews />, "Đánh giá")} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
