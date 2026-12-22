import { AdminAttributeCatalog } from './features/admin/AdminAttributeCatalog'
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom'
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
import { RouteTitle } from './lib/RouteTitle'
import { useRestoreSession } from './useApiSession'
import { Empty } from './components/feedback'
import { ApiOrders, ApiOrderDetail, ApiActionableOrders } from './features/customer/ApiOrders'
import { ChangePassword } from './features/account/ChangePassword'
import { AdminSuppliers, AdminReceipts, AdminReceiptEditor } from './features/admin/AdminPurchasing'
import { ApiCatalog } from './features/catalog/ApiCatalog'
import { SalePage } from './features/catalog/SalePage'
import { AdminDashboard } from './features/admin/AdminDashboard'
import { ApiProductDetail, ApiCartPage, ApiMyReviews } from './features/catalog/ApiCommerce'
import { Notifications, VoucherWallet } from './features/customer/Benefits'
import { ApiCheckout } from './features/customer/ApiCheckout'
import { ApiReturns, ApiReturnDetail, ApiNewReturn } from './features/customer/ApiReturns'
import { AdminReports, CreateAdmin } from './features/admin/AdminReports'
import { AdminCategories, AdminAttributes, AdminSizeCharts } from './features/admin/AdminTaxonomy'
import { AdminProducts, AdminProductEditor } from './features/admin/AdminProducts'
import { AdminInventory } from './features/admin/AdminInventory'
import {
  AdminOrders,
  AdminOrderDetail,
  AdminReturns,
  AdminReturnDetail,
} from './features/admin/AdminOrders'
import { AdminCustomers, AdminReviews } from './features/admin/AdminCustomers'
import {
  AdminCampaigns,
  AdminCampaignForm,
  AdminCampaignDetail,
} from './features/admin/AdminCampaigns'
import './App.css'
import './features/catalog/storefront.css'

function App() {
  useRestoreSession()
  const api = dataSource === 'api'
  return (
    <BrowserRouter>
      <RouteTitle />
      <Routes>
        <Route path="/admin" element={<AdminDashboard />}>
          <Route index element={<AdminReports dashboard />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="products/new" element={<AdminProductEditor />} />
          <Route path="products/:id/edit" element={<AdminProductEditor />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="attributes" element={<AdminAttributes />} />
          <Route path="materials" element={<AdminAttributeCatalog kind="materials" />} />
          <Route path="occasions" element={<AdminAttributeCatalog kind="occasions" />} />
          <Route path="size-charts" element={<AdminSizeCharts />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="suppliers" element={<AdminSuppliers />} />
          <Route path="goods-receipts" element={<AdminReceipts />} />
          <Route path="goods-receipts/new" element={<AdminReceiptEditor />} />
          <Route path="goods-receipts/:code" element={<AdminReceiptEditor />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="orders/:orderCode" element={<AdminOrderDetail />} />
          <Route path="returns" element={<AdminReturns />} />
          <Route path="returns/:returnCode" element={<AdminReturnDetail />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="reviews" element={<AdminReviews />} />
          <Route path="campaigns" element={<AdminCampaigns />} />
          <Route path="campaigns/new" element={<AdminCampaignForm />} />
          <Route path="campaigns/:id" element={<AdminCampaignDetail />} />
          <Route path="admins" element={<CreateAdmin />} />
          <Route path="password" element={<ChangePassword admin />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route
          element={
            <Layout>
              <Outlet />
            </Layout>
          }
        >
          <Route path="/" element={<Home />} />
          <Route path="/products" element={api ? <ApiCatalog /> : <Catalog />} />
          {api && <Route path="/sale" element={<SalePage />} />}
          <Route
            path="/products/:productId"
            element={api ? <ApiProductDetail /> : <ProductDetail />}
          />
          <Route path="/cart" element={api ? <ApiCartPage /> : <CartPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/policies/returns" element={<ReturnPolicyPage />} />
          <Route element={<CustomerOnly />}>
            <Route path="/checkout" element={api ? <ApiCheckout /> : <Checkout />} />
            <Route
              path="/checkout/success/:orderCode"
              element={api ? <ApiOrderDetail /> : <Success />}
            />
            <Route path="/account/profile" element={<Profile />} />
            <Route path="/account/addresses" element={<Addresses />} />
            <Route path="/account/actions" element={<ApiActionableOrders />} />
            <Route path="/account/orders/actions" element={<ApiActionableOrders />} />
            <Route path="/account/orders" element={api ? <ApiOrders /> : <Orders />} />
            <Route path="/account/password" element={<ChangePassword />} />
            <Route
              path="/account/orders/:orderCode"
              element={api ? <ApiOrderDetail /> : <OrderDetail />}
            />
            <Route path="/account/returns" element={api ? <ApiReturns /> : <Returns />} />
            <Route path="/account/returns/new" element={api ? <ApiNewReturn /> : <NewReturn />} />
            <Route
              path="/account/returns/:returnId"
              element={api ? <ApiReturnDetail /> : <ReturnDetail />}
            />
            <Route path="/account/reviews" element={api ? <ApiMyReviews /> : <Reviews />} />
            <Route
              path="/account/notifications"
              element={api ? <Notifications /> : <Empty title="Chưa có thông báo trong bản demo" />}
            />
            <Route
              path="/account/vouchers"
              element={
                api ? <VoucherWallet /> : <Empty title="Chưa có ví voucher trong bản demo" />
              }
            />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
export default App
