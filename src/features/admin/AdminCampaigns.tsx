import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { adminSend, queryString } from '../../adminApi'
import { ApiError } from '../../api'
import { useApiResource } from '../../useApiResource'
import type { ApiPage } from '../../customerTypes'
import type {
  Campaign,
  CampaignRecipient,
  CampaignStats,
  CampaignUsage,
  Category,
} from '../../adminTypes'
import { AdminModal as Modal } from './shared'
import { Notice } from '../../components/feedback'
import { dateTime, money } from '../../domain'
import { label, options } from '../../lib/labels'
import { errorText } from '../../lib/errorText'
import {
  AdminForm,
  DataTable,
  Filters,
  Pager,
  ResourceState,
  StatusSelect,
  type Field,
} from './shared'

export function AdminCampaigns() {
  const [page, setPage] = useState(1),
    [query, setQuery] = useState('')
  const resource = useApiResource<ApiPage<Campaign>>(
    '/admin/campaigns?' + query + '&page=' + page,
    true,
  )
  return (
    <>
      <div className="admin-toolbar">
        <h1>Voucher</h1>
        <Link to="/admin/campaigns/new" className="button primary">
          Tạo voucher
        </Link>
      </div>
      <Filters
        query={query}
        onSearch={(form) => {
          setPage(1)
          setQuery(
            queryString({
              q: String(form.get('q')),
              status: String(form.get('status')),
              trigger: String(form.get('trigger')),
            }),
          )
        }}
      >
        <label>
          Tìm tên hoặc mã
          <input name="q" />
        </label>
        <StatusSelect values={['draft', 'scheduled', 'active', 'paused', 'ended']} />
        <label>
          Cách phát
          <select name="trigger">
            <option value="">Tất cả</option>
            {options(['none', 'signup', 'spend', 'manual']).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </Filters>
      <ResourceState
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      {resource.data && (
        <>
          <DataTable
            rows={resource.data.items}
            rowKey={(row) => row.campaignId}
            columns={[
              {
                label: 'Voucher',
                render: (row) => <Link to={'/admin/campaigns/' + row.campaignId}>{row.name}</Link>,
              },
              { label: 'Mã', render: (row) => row.coupon.code },
              { label: 'Trạng thái', render: (row) => label(row.status) },
              {
                label: 'Thời gian',
                render: (row) => dateTime(row.startsAt) + ' – ' + dateTime(row.endsAt),
              },
              {
                label: 'Đã phát / Dùng',
                render: (row) => row.stats.issued + ' / ' + row.stats.used,
              },
              { label: 'Tổng giảm', render: (row) => money(row.stats.totalDiscount) },
            ]}
          />
          <Pager data={resource.data} page={page} onChange={setPage} />
        </>
      )}
    </>
  )
}
const localDate = (value?: string) =>
  value ? new Date(Date.parse(value) + 7 * 3600000).toISOString().slice(0, 16) : ''
export function AdminCampaignForm({
  initial,
  done,
}: {
  initial?: Campaign
  done?: (id: number) => void
}) {
  const [locked, setLocked] = useState<string[]>([])
  const [selectedCategories, setSelectedCategories] = useState<number[]>(
    initial?.coupon.categoryIds ?? [],
  )
  const navigate = useNavigate()
  const categories = useApiResource<Category[]>('/admin/categories', true)
  const alreadyUsed = !!initial && (initial.stats.issued > 0 || initial.stats.usageCount > 0)
  const disabled = (name: string) =>
    locked.includes(name) ||
    locked.includes('coupon.' + name) ||
    (alreadyUsed &&
      [
        'code',
        'discountType',
        'discountValue',
        'maxDiscountAmount',
        'minimumOrderAmount',
        'appliesTo',
        'categoryIds',
        'perUserLimit',
        'validDaysAfterIssue',
        'startsAt',
        'triggerMinSpent',
      ].includes(name))
  const fields: Field[] = [
    { name: 'name', label: 'Tên voucher', required: true, max: 150 },
    { name: 'description', label: 'Mô tả', type: 'textarea', max: 1000 },
    ...(!initial
      ? [
          { name: 'distribution', label: 'Phân phối', options: options(['public_code', 'issued']) },
          {
            name: 'trigger',
            label: 'Cách phát voucher',
            options: options(['none', 'signup', 'spend', 'manual']),
          },
        ]
      : []),
    {
      name: 'triggerMinSpent',
      required: true,
      label: 'Chi tiêu tối thiểu để được phát (khi đủ chi tiêu)',
      type: 'number',
      min: 1,
    },
    { name: 'startsAt', label: 'Bắt đầu (giờ Việt Nam)', type: 'datetime-local', required: true },
    { name: 'endsAt', label: 'Kết thúc (giờ Việt Nam)', type: 'datetime-local', required: true },
    { name: 'code', label: 'Mã khuyến mãi', required: true, max: 30 },
    {
      name: 'discountType',
      label: 'Kiểu giảm',
      options: options(['percent', 'fixed', 'free_shipping']),
    },
    { name: 'discountValue', label: 'Mức giảm', type: 'number', min: 0 },
    {
      name: 'maxDiscountAmount',
      label: 'Giảm tối đa (để trống nếu không giới hạn)',
      type: 'number',
      min: 0,
    },
    { name: 'minimumOrderAmount', label: 'Giá trị đơn tối thiểu', type: 'number', min: 0 },
    {
      name: 'appliesTo',
      label: 'Phạm vi',
      options: [
        { value: 'all', label: 'Tất cả' },
        { value: 'categories', label: 'Danh mục' },
      ],
    },

    {
      name: 'usageLimit',
      label: 'Tổng lượt dùng (để trống nếu không giới hạn)',
      type: 'number',
      min: 0,
    },
    { name: 'perUserLimit', label: 'Lượt dùng mỗi khách', type: 'number', required: true, min: 1 },
    {
      name: 'validDaysAfterIssue',
      label: 'Ngày hiệu lực sau phát',
      type: 'number',
      min: 1,
      max: 365,
      helper: 'Để trống để dùng mặc định 30 ngày.',
    },
    ...(!initial
      ? [
          {
            name: 'draft',
            label: 'Lưu bản nháp',
            options: [
              { value: 'true', label: 'Có' },
              { value: 'false', label: 'Không, kích hoạt theo lịch' },
            ],
          },
        ]
      : []),
  ]
  const coupon = initial?.coupon
  if (!categories.data)
    return (
      <ResourceState
        error={categories.error}
        loading={!categories.error}
        reload={categories.reload}
      />
    )
  return (
    <>
      <h1>{initial ? 'Sửa voucher' : 'Tạo voucher'}</h1>

      {alreadyUsed && (
        <Notice text="Quy tắc giảm giá đã khóa sau khi phát hoặc sử dụng. Có thể nhân bản để tạo quy tắc mới." />
      )}
      <AdminForm
        fields={(values) =>
          fields
            .filter((field) => {
              const distribution = initial?.distribution ?? values.distribution
              const trigger = initial?.trigger ?? values.trigger
              if (field.name === 'trigger') return distribution === 'issued'
              if (field.name === 'triggerMinSpent')
                return distribution === 'issued' && trigger === 'spend'
              if (field.name === 'validDaysAfterIssue') return distribution === 'issued'
              if (field.name === 'discountValue') return values.discountType !== 'free_shipping'
              if (field.name === 'maxDiscountAmount') return values.discountType === 'percent'
              return true
            })
            .map((field) => ({
              ...field,
              label:
                field.name === 'discountValue'
                  ? values.discountType === 'percent'
                    ? 'Mức giảm (%)'
                    : 'Mức giảm (VND)'
                  : field.label,
              max:
                field.name === 'discountValue' && values.discountType === 'percent'
                  ? 100
                  : field.max,
              options:
                field.name === 'trigger' ? options(['signup', 'spend', 'manual']) : field.options,
              disabled:
                disabled(field.name) ||
                (field.name === 'perUserLimit' &&
                  (initial?.distribution ?? values.distribution) === 'issued'),
              helper:
                field.name === 'perUserLimit' &&
                (initial?.distribution ?? values.distribution) === 'issued'
                  ? 'Voucher phát vào ví dùng tối đa một lần mỗi khách.'
                  : field.helper,
            }))
        }
        initial={{
          name: initial?.name ?? '',
          description: initial?.description ?? '',
          distribution: 'public_code',
          trigger: initial?.trigger ?? 'manual',
          triggerMinSpent: String(initial?.triggerMinSpent ?? ''),
          startsAt: localDate(initial?.startsAt),
          endsAt: localDate(initial?.endsAt),
          code: coupon?.code ?? '',
          discountType: coupon?.discountType ?? 'percent',
          discountValue: String(coupon?.discountValue ?? 10),
          maxDiscountAmount: String(coupon?.maxDiscountAmount ?? ''),
          minimumOrderAmount: String(coupon?.minimumOrderAmount ?? 0),
          appliesTo: coupon?.appliesTo ?? 'all',
          usageLimit: String(coupon?.usageLimit ?? ''),
          perUserLimit: String(coupon?.perUserLimit ?? 1),
          validDaysAfterIssue: String(coupon?.validDaysAfterIssue ?? ''),
          draft: 'true',
        }}
        onSave={async (values) => {
          const rule: Record<string, unknown> = {
            code: values.code.toUpperCase(),
            discountType: values.discountType,
            discountValue: Number(values.discountValue),
            maxDiscountAmount: values.maxDiscountAmount ? Number(values.maxDiscountAmount) : null,
            minimumOrderAmount: Number(values.minimumOrderAmount),
            appliesTo: values.appliesTo,
            categoryIds: values.appliesTo === 'categories' ? selectedCategories : [],
            usageLimit: values.usageLimit ? Number(values.usageLimit) : null,
            perUserLimit:
              (initial?.distribution ?? values.distribution) === 'issued'
                ? 1
                : Number(values.perUserLimit),
            validDaysAfterIssue: values.validDaysAfterIssue
              ? Number(values.validDaysAfterIssue)
              : null,
          }
          if (initial)
            Object.keys(rule)
              .filter(disabled)
              .forEach((key) => delete rule[key])
          if (
            !values.startsAt ||
            !values.endsAt ||
            !Number.isFinite(Date.parse(values.startsAt)) ||
            !Number.isFinite(Date.parse(values.endsAt))
          )
            throw Error('Chọn thời gian bắt đầu và kết thúc hợp lệ.')
          if (values.startsAt >= values.endsAt)
            throw Error('Thời gian kết thúc phải sau thời gian bắt đầu.')
          if (values.appliesTo === 'categories' && !selectedCategories.length)
            throw Error('Chọn ít nhất một danh mục áp dụng.')
          const payload = {
            name: values.name,
            description: values.description,
            startsAt:
              initial && disabled('startsAt')
                ? undefined
                : initial && values.startsAt === localDate(initial.startsAt)
                  ? initial.startsAt
                  : new Date(values.startsAt + ':00+07:00').toISOString(),
            endsAt:
              initial && values.endsAt === localDate(initial.endsAt)
                ? initial.endsAt
                : new Date(values.endsAt + ':00+07:00').toISOString(),
            triggerMinSpent: disabled('triggerMinSpent')
              ? undefined
              : values.triggerMinSpent
                ? Number(values.triggerMinSpent)
                : undefined,
            coupon: Object.keys(rule).length ? rule : undefined,
            ...(!initial
              ? {
                  distribution: values.distribution,
                  trigger: values.distribution === 'public_code' ? 'none' : values.trigger,
                  draft: values.draft === 'true',
                }
              : {}),
          }
          try {
            const result = await adminSend<Campaign>(
              initial ? 'PATCH' : 'POST',
              '/campaigns' + (initial ? '/' + initial.campaignId : ''),
              payload,
            )
            if (done) done(result.campaignId)
            else navigate('/admin/campaigns/' + result.campaignId)
          } catch (e) {
            if (e instanceof ApiError && e.details.lockedFields) setLocked(e.details.lockedFields)
            throw e
          }
        }}
      >
        {(values) =>
          values.appliesTo === 'categories' && (
            <fieldset disabled={disabled('categoryIds')} className="panel">
              <legend>Danh mục áp dụng khi chọn phạm vi danh mục</legend>
              <label className="inline-check">
                <input
                  type="checkbox"
                  checked={
                    !!categories.data?.length &&
                    categories.data.every((category) =>
                      selectedCategories.includes(category.categoryId),
                    )
                  }
                  ref={(element) => {
                    if (element)
                      element.indeterminate =
                        !!categories.data?.some((category) =>
                          selectedCategories.includes(category.categoryId),
                        ) &&
                        !categories.data.every((category) =>
                          selectedCategories.includes(category.categoryId),
                        )
                  }}
                  onChange={(event) =>
                    setSelectedCategories(
                      event.target.checked
                        ? (categories.data ?? []).map((category) => category.categoryId)
                        : [],
                    )
                  }
                />
                Chọn tất cả
              </label>
              <div className="campaign-category-options">
                {categories.data?.map((category) => (
                  <label className="inline-check" key={category.categoryId}>
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(category.categoryId)}
                      onChange={(event) =>
                        setSelectedCategories(
                          event.target.checked
                            ? [...selectedCategories, category.categoryId]
                            : selectedCategories.filter((id) => id !== category.categoryId),
                        )
                      }
                    />
                    {category.name}
                  </label>
                ))}
              </div>
            </fieldset>
          )
        }
      </AdminForm>
    </>
  )
}
export function AdminCampaignDetail() {
  const { id = '' } = useParams()
  const resource = useApiResource<Campaign>('/admin/campaigns/' + encodeURIComponent(id), true)
  const [action, setAction] = useState<string>()
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const campaign = resource.data
  return (
    <>
      <Link to="/admin/campaigns">Về voucher</Link>
      <ResourceState
        error={resource.error}
        loading={!campaign && !resource.error}
        reload={resource.reload}
      />
      <Notice text={error} />
      {campaign && (
        <>
          <h1>{campaign.name}</h1>
          <section className="panel">
            <h2>
              {campaign.coupon.code} · {label(campaign.status)}
            </h2>
            <p>{campaign.description}</p>
            <p>
              {dateTime(campaign.startsAt)} – {dateTime(campaign.endsAt)}
            </p>
            <p>
              {label(campaign.distribution)} · {label(campaign.trigger)}
            </p>
            <div className="button-row">
              <button className="button outline" onClick={() => setAction('edit')}>
                Sửa
              </button>
              {campaign.status !== 'ended' && (
                <>
                  <button
                    className="button outline"
                    onClick={() => setAction(campaign.status === 'active' ? 'pause' : 'resume')}
                  >
                    {campaign.status === 'active' ? 'Tạm dừng' : 'Chạy lại / kích hoạt'}
                  </button>
                  <button className="button outline" onClick={() => setAction('end')}>
                    Kết thúc
                  </button>
                </>
              )}
              <button className="button outline" onClick={() => setAction('duplicate')}>
                Nhân bản
              </button>
              {campaign.distribution === 'issued' &&
                ['manual', 'spend'].includes(campaign.trigger) &&
                campaign.status === 'active' && (
                  <button className="button primary" onClick={() => setAction('issue')}>
                    Phát mã
                  </button>
                )}
            </div>
          </section>
          <CampaignActivity key={JSON.stringify(campaign)} id={id} />
        </>
      )}
      {action && campaign && (
        <Modal
          title={
            action === 'issue'
              ? 'Phát mã'
              : action === 'duplicate'
                ? 'Nhân bản'
                : 'Cập nhật voucher'
          }
          onDismiss={() => setAction(undefined)}
        >
          {action === 'edit' ? (
            <AdminCampaignForm
              initial={campaign}
              done={() => {
                setAction(undefined)
                resource.reload()
              }}
            />
          ) : (
            <>
              <p>
                {action === 'end'
                  ? 'Kết thúc voucher sẽ ngừng phát và sử dụng mã theo quy tắc của hệ thống. Kiểm tra voucher trước khi xác nhận.'
                  : action === 'issue'
                    ? 'Mã sẽ được phát vào ví của nhóm khách được chọn. Kiểm tra đối tượng trước khi xác nhận.'
                    : 'Xác nhận thao tác cho voucher “' + campaign.name + '”.'}
              </p>
              <AdminForm
                fields={
                  action === 'issue'
                    ? [
                        {
                          name: 'segment',
                          label: 'Đối tượng',
                          options: [
                            { value: 'all_customers', label: 'Tất cả khách' },
                            { value: 'min_spent', label: 'Khách đạt mức chi tiêu' },
                          ],
                        },
                        {
                          name: 'minSpent',
                          label: 'Mức chi tiêu tối thiểu (chỉ dùng cho nhóm chi tiêu)',
                          type: 'number',
                          min: 1,
                        },
                      ]
                    : action === 'duplicate'
                      ? [
                          { name: 'code', label: 'Mã mới', required: true },
                          { name: 'name', label: 'Tên mới' },
                          {
                            name: 'startsAt',
                            label: 'Bắt đầu',
                            type: 'datetime-local',
                            required: true,
                          },
                          {
                            name: 'endsAt',
                            label: 'Kết thúc',
                            type: 'datetime-local',
                            required: true,
                          },
                        ]
                      : []
                }
                initial={{
                  segment: 'all_customers',
                  startsAt: localDate(campaign.startsAt),
                  endsAt: localDate(campaign.endsAt),
                }}
                submit={
                  action === 'end'
                    ? 'Xác nhận kết thúc voucher'
                    : action === 'issue'
                      ? 'Xác nhận phát mã'
                      : 'Xác nhận'
                }
                onSave={async (values) => {
                  try {
                    if (action === 'duplicate' && values.startsAt >= values.endsAt)
                      throw Error('Thời gian kết thúc phải sau thời gian bắt đầu.')
                    const body =
                      action === 'issue'
                        ? {
                            segment: values.segment,
                            minSpent:
                              values.segment === 'min_spent' ? Number(values.minSpent) : undefined,
                          }
                        : action === 'duplicate'
                          ? {
                              ...values,
                              startsAt: new Date(values.startsAt + ':00+07:00').toISOString(),
                              endsAt: new Date(values.endsAt + ':00+07:00').toISOString(),
                            }
                          : undefined
                    if (action === 'issue') {
                      const result = await adminSend<{
                        matched: number
                        issued: number
                        skipped: number
                      }>('POST', '/campaigns/' + id + '/issue', body)
                      setError(
                        'Đã phát ' +
                          result.issued +
                          ' / ' +
                          result.matched +
                          ' khách, bỏ qua ' +
                          result.skipped +
                          '.',
                      )
                    } else if (action === 'duplicate') {
                      const result = await adminSend<Campaign>(
                        'POST',
                        '/campaigns/' + id + '/duplicate',
                        body,
                      )
                      navigate('/admin/campaigns/' + result.campaignId)
                    } else await adminSend('POST', '/campaigns/' + id + '/' + action)
                    setAction(undefined)
                    resource.reload()
                  } catch (e) {
                    setError(errorText(e))
                    throw e
                  }
                }}
              />
            </>
          )}
        </Modal>
      )}
    </>
  )
}
function CampaignActivity({ id }: { id: string }) {
  const stats = useApiResource<CampaignStats>('/admin/campaigns/' + id + '/stats', true)
  const [tab, setTab] = useState('recipients'),
    [page, setPage] = useState(1)
  return (
    <>
      <section className="panel">
        <h2>Thống kê</h2>
        <ResourceState
          error={stats.error}
          loading={!stats.data && !stats.error}
          reload={stats.reload}
        />
        {stats.data && (
          <div className="admin-kpis">
            {[
              ['Đã phát', stats.data.issued],
              ['Còn dùng', stats.data.available],
              ['Đã dùng', stats.data.used],
              ['Lượt sử dụng', stats.data.usageCount],
              ['Hết hạn', stats.data.expired],
              ['Tổng giảm', money(stats.data.totalDiscount)],
            ].map(([title, value]) => (
              <div key={title}>
                <span>{title}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
      <div className="button-row">
        {[
          ['recipients', 'Người nhận'],
          ['usages', 'Lịch sử sử dụng'],
        ].map(([value, title]) => (
          <button
            key={value}
            className="button outline"
            aria-pressed={tab === value}
            onClick={() => {
              setTab(value)
              setPage(1)
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <CampaignHistory key={id + tab} id={id} tab={tab} page={page} setPage={setPage} />
    </>
  )
}
function CampaignHistory({
  id,
  tab,
  page,
  setPage,
}: {
  id: string
  tab: string
  page: number
  setPage: (page: number) => void
}) {
  const resource = useApiResource<ApiPage<CampaignRecipient & CampaignUsage>>(
    '/admin/campaigns/' + id + '/' + tab + '?page=' + page,
    true,
  )
  return (
    <section className="panel">
      <ResourceState
        error={resource.error}
        loading={!resource.data && !resource.error}
        reload={resource.reload}
      />
      {resource.data && (
        <>
          <DataTable
            rows={resource.data.items}
            rowKey={(row) => (tab === 'recipients' ? row.userCouponId : row.couponUsageId)}
            columns={[
              { label: 'Khách', render: (row) => row.fullName },
              { label: 'Trạng thái', render: (row) => label(row.status) },
              {
                label: 'Thời điểm',
                render: (row) => dateTime(tab === 'recipients' ? row.issuedAt : (row.usedAt ?? '')),
              },
              {
                label: tab === 'recipients' ? 'Hết hạn' : 'Giảm giá',
                render: (row) =>
                  tab === 'recipients' ? dateTime(row.expiresAt) : money(row.discountAmount),
              },
            ]}
          />
          <Pager data={resource.data} page={page} onChange={setPage} />
        </>
      )}
    </section>
  )
}
