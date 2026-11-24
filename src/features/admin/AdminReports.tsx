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
  const [preset, setPreset] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [metric, setMetric] = useState<'netRevenue' | 'grossRevenue'>('netRevenue')
  const resource = useApiResource<Report | Dashboard>(
    '/admin/' + (dashboard ? 'dashboard' : 'reports') + '?' + query,
    true,
  )
  const data = resource.data
  const peakRevenue = Math.max(1, ...(data?.series.map((point) => Math.abs(point[metric])) ?? []))
  return (
    <div className={dashboard ? 'admin-overview' : 'admin-report'}>
      <h1>{dashboard ? 'Tổng quan cửa hàng' : 'Báo cáo kinh doanh'}</h1>
      <label>
        Khoảng thời gian
        <select
          value={preset}
          onChange={(e) => {
            setPreset(e.target.value)
            setError('')
            if (!e.target.value) return
            const now = new Date(
                new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }),
              ),
              to = new Date(now),
              from = new Date(now)
            const preset = e.target.value
            if (preset === '7' || preset === '30') from.setDate(from.getDate() - Number(preset) + 1)
            else if (preset === 'month') from.setDate(1)
            else if (preset === 'quarter') {
              from.setMonth(Math.floor(from.getMonth() / 3) * 3, 1)
            } else {
              from.setMonth(0, 1)
            }
            const day = (d: Date) =>
              `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
            setQuery(
              queryString({
                from: day(from),
                to: day(to),
                groupBy: preset === 'year' ? 'month' : 'day',
              }),
            )
          }}
        >
          <option value="">Tùy chọn</option>
          <option value="7">7 ngày</option>
          <option value="30">30 ngày</option>
          <option value="month">Tháng này</option>
          <option value="quarter">Quý này</option>
          <option value="year">Năm nay</option>
        </select>
      </label>
      <Filters
        query={query}
        onSearch={(form) => {
          setPreset('')
          const from = String(form.get('from')),
            to = String(form.get('to')),
            group = String(form.get('groupBy'))
          if (from && to) {
            const days = (Date.parse(to) - Date.parse(from)) / 86400000 + 1
            const limit = group === 'day' ? 366 : group === 'week' ? 731 : 1827
            if (days < 1 || days > limit) {
              setError(
                'Khoảng ngày không hợp lệ hoặc quá dài. Hãy chọn nhóm tháng/quý/năm khi xem khoảng dài.',
              )
              return
            }
          }
          setError('')
          setQuery(
            queryString({
              from: String(form.get('from')),
              to: String(form.get('to')),
              groupBy: String(form.get('groupBy')),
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
        {
          <label>
            Nhóm theo
            <select name="groupBy">
              <option value="day">Ngày</option>
              <option value="week">Tuần</option>
              <option value="month">Tháng</option>
              <option value="quarter">Quý</option>
              <option value="year">Năm</option>
            </select>
          </label>
        }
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
              'Giá trị đơn trung bình': money(data.kpis.averageOrderValue),
              'Tiền hàng': money(data.kpis.merchandiseRevenue),
              'Phí vận chuyển': money(data.kpis.shippingRevenue),
              'Giảm giá': money(data.kpis.discountAmount),
              'Đơn hủy': String(data.kpis.cancelledCount),
            }).map(([title, value]) => (
              <article className="panel" key={title}>
                <span>{title}</span>
                <strong>{value}</strong>
              </article>
            ))}
          </div>
          {data.comparison && (
            <details>
              <summary>
                So với kỳ trước ({data.comparison.previousRange.from} –{' '}
                {data.comparison.previousRange.to})
              </summary>
              {Object.entries(data.comparison.changePercent).map(([key, value]) => (
                <p key={key}>
                  {data.definitions[key] ??
                    (
                      {
                        grossRevenue: 'Doanh thu gộp',
                        netRevenue: 'Doanh thu thuần',
                        orderCount: 'Số đơn',
                        deliveredCount: 'Đã giao',
                        unitsSold: 'Sản phẩm đã bán',
                        averageOrderValue: 'Giá trị đơn trung bình',
                        refundAmount: 'Hoàn tiền',
                      } as Record<string, string>
                    )[key] ??
                    key}
                  :{' '}
                  {value == null
                    ? '—'
                    : `${value >= 0 ? '↑' : '↓'} ${Math.abs(value).toLocaleString('vi-VN')}%`}
                </p>
              ))}
            </details>
          )}
          {'counters' in data && (
            <div className="admin-action-cards">
              <Link to="/admin/orders">Đơn cần xử lý {data.counters.ordersNeedingAction}</Link>
              <Link to="/admin/returns">Trả hàng chờ xử lý {data.counters.pendingReturns}</Link>
              <Link to="/admin/inventory">Tồn kho thấp {data.counters.lowStockCount}</Link>
            </div>
          )}
          <section className="panel">
            <h2>Doanh thu theo kỳ</h2>
            <label>
              Chỉ số
              <select value={metric} onChange={(e) => setMetric(e.target.value as typeof metric)}>
                <option value="netRevenue">Doanh thu thuần</option>
                <option value="grossRevenue">Doanh thu gộp</option>
              </select>
            </label>
            <p className="admin-chart-legend">
              Đơn vị: VND · Cam: doanh thu dương · Tím: doanh thu âm (hoàn tiền vượt doanh thu). Xem
              giá trị chính xác trong bảng.
            </p>
            <div className="revenue-chart" role="img" aria-label="Doanh thu thuần theo kỳ">
              {data.series.map((point) => (
                <div
                  key={point.period}
                  title={(point.label ?? point.period) + ' · ' + money(point[metric])}
                >
                  <div className="chart-track">
                    <span
                      className={'chart-bar' + (point[metric] < 0 ? ' negative' : '')}
                      style={{
                        height: (Math.abs(point[metric]) / peakRevenue) * 90,
                      }}
                    />
                  </div>
                  <small>
                    {point[metric] < 0 ? '−' : ''}
                    {new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(
                      Math.abs(point[metric]),
                    )}
                  </small>
                  <small>{point.label ?? point.period}</small>
                </div>
              ))}
            </div>
            <details open={!dashboard}>
              <summary>Xem số liệu chi tiết theo kỳ ({data.series.length})</summary>
              <DataTable
                rows={data.series}
                rowKey={(row) => row.period}
                columns={[
                  { label: 'Kỳ', render: (row) => row.label ?? row.period },
                  { label: 'Đơn', render: (row) => row.orderCount },
                  { label: 'Đã giao', render: (row) => row.deliveredCount },
                  { label: 'Doanh thu thuần', render: (row) => money(row.netRevenue) },
                  { label: 'Doanh thu gộp', render: (row) => money(row.grossRevenue) },
                  { label: 'Hoàn tiền', render: (row) => money(row.refundAmount) },
                  { label: 'Sản phẩm', render: (row) => row.unitsSold },
                  { label: 'Giá trị đơn TB', render: (row) => money(row.averageOrderValue) },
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
          <details className="panel">
            <summary>Cách tính số liệu</summary>
            {Object.entries(data.definitions).map(([key, value]) => (
              <p key={key}>{value}</p>
            ))}
          </details>
        </>
      )}
    </div>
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
