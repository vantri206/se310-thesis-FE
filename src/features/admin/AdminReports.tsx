import { useState } from 'react'
import { Link } from 'react-router-dom'
import { downloadCsv, httpApi } from '../../api'
import { useApiResource } from '../../useApiResource'
import { queryString } from '../../adminApi'
import { dateTime, money } from '../../domain'
import { errorText } from '../../lib/errorText'
import { label } from '../../lib/labels'
import { Notice } from '../../components/feedback'
import { AdminForm, DataTable, Filters, ResourceState } from './shared'
import type { Dashboard, Report } from '../../adminTypes'

export function AdminReports({ dashboard = false }: { dashboard?: boolean }) {
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const resource = useApiResource<Report | Dashboard>(
    '/admin/' + (dashboard ? 'dashboard' : 'reports') + '?' + query,
    true,
  )
  const data = resource.data
  const peakRevenue = Math.max(
    1,
    ...(data?.series.map((point) => Math.abs(point.netRevenue)) ?? []),
  )
  return (
    <>
      <h1>{dashboard ? 'Tổng quan cửa hàng' : 'Báo cáo kinh doanh'}</h1>
      <Filters
        query={query}
        onSearch={(form) => {
          setQuery(
            queryString({
              from: String(form.get('from')),
              to: String(form.get('to')),
              groupBy: dashboard ? undefined : String(form.get('groupBy')),
            }),
          )
        }}
      >
        <label>
          Từ ngày
          <input type="date" name="from" />
        </label>
        <label>
          Đến ngày
          <input type="date" name="to" />
        </label>
        {!dashboard && (
          <label>
            Nhóm theo
            <select name="groupBy">
              <option value="day">Ngày</option>
              <option value="week">Tuần</option>
            </select>
          </label>
        )}
      </Filters>
      <ResourceState
        error={resource.error}
        loading={!data && !resource.error}
        reload={resource.reload}
      />
      <Notice text={error} />
      {data && (
        <>
          <p>
            {new Date(data.range.from + 'T00:00:00+07:00').toLocaleDateString('vi-VN', {
              timeZone: 'Asia/Ho_Chi_Minh',
            })}{' '}
            –{' '}
            {new Date(data.range.to + 'T00:00:00+07:00').toLocaleDateString('vi-VN', {
              timeZone: 'Asia/Ho_Chi_Minh',
            })}{' '}
            · {data.range.days} ngày
          </p>
          <div className="admin-kpis">
            {Object.entries({
              'Đơn hàng': String(data.kpis.orderCount),
              'Đã giao': String(data.kpis.deliveredCount),
              'Sản phẩm đã bán': String(data.kpis.unitsSold),
              'Doanh thu': money(data.kpis.grossRevenue),
              'Hoàn tiền': money(data.kpis.refundAmount),
              'Doanh thu thuần': money(data.kpis.netRevenue),
            }).map(([title, value]) => (
              <article className="panel" key={title}>
                <span>{title}</span>
                <strong>{value}</strong>
              </article>
            ))}
          </div>
          {'counters' in data && (
            <div className="admin-action-cards">
              <Link to="/admin/orders">Đơn cần xử lý {data.counters.ordersNeedingAction}</Link>
              <Link to="/admin/returns">Trả hàng chờ xử lý {data.counters.pendingReturns}</Link>
              <Link to="/admin/inventory">Tồn kho thấp {data.counters.lowStockCount}</Link>
            </div>
          )}
          <section className="panel">
            <h2>Doanh thu thuần theo kỳ</h2>
            <p className="admin-chart-legend">
              Đơn vị: VND · Cam: doanh thu dương · Tím: doanh thu âm (hoàn tiền vượt doanh thu). Xem
              giá trị chính xác trong bảng.
            </p>
            <div className="revenue-chart" role="img" aria-label="Doanh thu thuần theo kỳ">
              {data.series.map((point) => (
                <div key={point.period} title={point.period + ' · ' + money(point.netRevenue)}>
                  <div className="chart-track">
                    <span
                      className={'chart-bar' + (point.netRevenue < 0 ? ' negative' : '')}
                      style={{
                        height: (Math.abs(point.netRevenue) / peakRevenue) * 90,
                      }}
                    />
                  </div>
                  <small>
                    {point.netRevenue < 0 ? '−' : ''}
                    {new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(
                      Math.abs(point.netRevenue),
                    )}
                  </small>
                  <small>{point.period}</small>
                </div>
              ))}
            </div>
            <details open={!dashboard}>
              <summary>Xem số liệu chi tiết theo kỳ ({data.series.length})</summary>
              <DataTable
                rows={data.series}
                rowKey={(row) => row.period}
                columns={[
                  { label: 'Kỳ', render: (row) => row.period },
                  { label: 'Đơn', render: (row) => row.orderCount },
                  { label: 'Đã giao', render: (row) => row.deliveredCount },
                  { label: 'Doanh thu thuần', render: (row) => money(row.netRevenue) },
                ]}
              />
            </details>
          </section>
          {'recentOrders' in data && (
            <section className="panel">
              <h2>Đơn gần đây</h2>
              <DataTable
                rows={data.recentOrders}
                rowKey={(row) => row.orderCode}
                columns={[
                  {
                    label: 'Mã đơn',
                    render: (row) => (
                      <Link to={'/admin/orders/' + row.orderCode}>{row.orderCode}</Link>
                    ),
                  },
                  { label: 'Khách', render: (row) => row.customerName },
                  { label: 'Ngày', render: (row) => dateTime(row.placedAt) },
                  { label: 'Tổng', render: (row) => money(row.totalAmount) },
                  { label: 'Trạng thái', render: (row) => label(row.status) },
                ]}
              />
            </section>
          )}
          {'topProducts' in data && data.topProducts && (
            <section className="panel">
              <h2>Sản phẩm bán chạy</h2>
              <DataTable
                rows={data.topProducts}
                rowKey={(row) => String(row.productId) + row.sku}
                columns={[
                  { label: 'Sản phẩm', render: (row) => row.productName },
                  { label: 'SKU', render: (row) => row.sku },
                  { label: 'Số lượng', render: (row) => row.units },
                  { label: 'Doanh thu', render: (row) => money(row.revenue) },
                ]}
              />
            </section>
          )}
          <section className="panel">
            <h2>Tồn kho cần chú ý</h2>
            <DataTable
              rows={data.lowStock}
              rowKey={(row) => row.variantId}
              columns={[
                { label: 'Sản phẩm', render: (row) => row.productName },
                { label: 'SKU', render: (row) => row.sku },
                { label: 'Khả dụng', render: (row) => row.available },
                { label: 'Ngưỡng', render: (row) => row.threshold },
              ]}
            />
          </section>
          {!dashboard && (
            <button
              className="button primary"
              disabled={pending}
              onClick={async () => {
                setPending(true)
                setError('')
                try {
                  await downloadCsv('/admin/reports/export?' + query)
                } catch (e) {
                  setError(errorText(e))
                } finally {
                  setPending(false)
                }
              }}
            >
              {pending ? 'Đang xuất…' : 'Xuất CSV'}
            </button>
          )}
          <section className="panel">
            <h2>Cách tính</h2>
            {Object.entries(data.definitions).map(([key, value]) => (
              <p key={key}>{value}</p>
            ))}
          </section>
        </>
      )}
    </>
  )
}
export function CreateAdmin() {
  const [notice, setNotice] = useState('')
  return (
    <>
      <h1>Tạo quản trị viên</h1>
      <Notice text={notice} />
      <AdminForm
        fields={[
          { name: 'fullName', label: 'Họ và tên', required: true, min: 2, max: 100 },
          { name: 'phone', label: 'Số điện thoại', required: true },
          { name: 'email', label: 'Email', type: 'email' },
          { name: 'password', label: 'Mật khẩu', type: 'password', required: true, min: 8 },
        ]}
        onSave={async (values) => {
          await httpApi.request(
            '/admin/admins',
            { method: 'POST', body: JSON.stringify(values) },
            true,
          )
          setNotice('Đã tạo quản trị viên.')
        }}
      />
    </>
  )
}
