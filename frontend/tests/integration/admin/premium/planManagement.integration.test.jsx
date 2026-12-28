import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PlanManagementPage from '@/modules/admin/pages/PlanManagementPage/PlanManagementPage'
import { server } from '../../../mocks/server'
import { apiUrl, ok, fail, loginAsAdmin, renderPage } from '../../../utils/integrationUtils'
import { tr, trRx } from '../../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => () => {}),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn(() => () => {}),
  getSocketStatus: vi.fn(() => 'disconnected'),
}))

const ACTIVE_PLAN = {
  id: 1,
  name: 'Pro Monthly',
  price: 99000,
  currency: 'VND',
  durationDays: 30,
  isActive: true,
  updatedAt: '2026-01-10T08:00:00',
}

const INACTIVE_PLAN = {
  id: 2,
  name: 'Starter Annual',
  price: 499000,
  currency: 'VND',
  durationDays: 365,
  isActive: false,
  updatedAt: '2026-01-11T08:00:00',
}

function mockPlansApi(response = [ACTIVE_PLAN, INACTIVE_PLAN]) {
  server.use(
    http.get(apiUrl('/admin/premium/plans'), () =>
      typeof response === 'function' ? response() : ok(response),
    ),
  )
}

function renderPlansPage(url = '/admin/plans') {
  window.history.replaceState({}, '', url)
  return renderPage(<PlanManagementPage onNavigate={vi.fn()} />)
}

describe('PlanManagementPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  describe('list, filter & URL sync', () => {
    it('loads plans and filters client-side by keyword and status with URL sync', async () => {
      const user = userEvent.setup()
      mockPlansApi()
      renderPlansPage()

      expect(await screen.findByText('Pro Monthly')).toBeInTheDocument()
      expect(screen.getByText('Starter Annual')).toBeInTheDocument()

      await user.selectOptions(screen.getByLabelText(tr('admin:premiumPlans.columns.status')), 'ACTIVE')
      expect(screen.queryByText('Starter Annual')).not.toBeInTheDocument()
      expect(screen.getByText('Pro Monthly')).toBeInTheDocument()
      expect(window.location.search).toContain('status=ACTIVE')

      await user.type(screen.getByPlaceholderText(tr('admin:premiumPlans.searchPlaceholder')), 'pro')
      await waitFor(() => expect(window.location.search).toContain('q=pro'), { timeout: 1500 })
    })

    it('shows error state and retries when loading plans fails', async () => {
      const user = userEvent.setup()
      let attempt = 0
      mockPlansApi(() => {
        attempt += 1
        return attempt === 1 ? fail(500, 'INTERNAL_SERVER_ERROR') : ok([ACTIVE_PLAN])
      })

      renderPlansPage()

      expect(await screen.findByText(tr('api:error.INTERNAL_SERVER_ERROR'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: trRx('admin:feedback.retry') }))
      expect(await screen.findByText('Pro Monthly')).toBeInTheDocument()
    })
  })

  describe('create & update plan', () => {
    it('blocks invalid client submission without calling API', async () => {
      const user = userEvent.setup()
      const postSpy = vi.fn()
      mockPlansApi()
      server.use(
        http.post(apiUrl('/admin/premium/plans'), () => {
          postSpy()
          return ok(ACTIVE_PLAN, { status: 201 })
        }),
      )

      renderPlansPage()
      await screen.findByText('Pro Monthly')

      await user.click(screen.getByRole('button', { name: trRx('admin:premiumPlans.createBtn') }))
      await user.click(screen.getByRole('button', { name: tr('admin:premiumPlans.formModal.saveCreate') }))

      expect(await screen.findByText(tr('admin:premiumPlans.formModal.validation.nameRequired'))).toBeInTheDocument()
      expect(postSpy).not.toHaveBeenCalled()
    })

    it('creates a new plan with uppercase currency and numeric fields', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockPlansApi()
      server.use(
        http.post(apiUrl('/admin/premium/plans'), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ ...capturedBody, id: 3, isActive: false, updatedAt: '2026-01-12T00:00:00' }, { status: 201 })
        }),
      )

      renderPlansPage()
      await screen.findByText('Pro Monthly')

      await user.click(screen.getByRole('button', { name: trRx('admin:premiumPlans.createBtn') }))
      await user.type(screen.getByLabelText(trRx('admin:premiumPlans.formModal.nameLabel')), '  VIP Quarterly  ')
      await user.type(screen.getByLabelText(trRx('admin:premiumPlans.formModal.priceLabel')), '250000')
      const currencyInput = screen.getByLabelText(trRx('admin:premiumPlans.formModal.currencyLabel'))
      await user.clear(currencyInput)
      await user.type(currencyInput, 'vnd')
      const durationInput = screen.getByLabelText(trRx('admin:premiumPlans.formModal.durationLabel'))
      await user.clear(durationInput)
      await user.type(durationInput, '90')
      await user.click(screen.getByRole('button', { name: tr('admin:premiumPlans.formModal.saveCreate') }))

      expect(await screen.findByText(tr('admin:premiumPlans.formModal.createSuccess'))).toBeInTheDocument()
      expect(screen.getByText('VIP Quarterly')).toBeInTheDocument()
      expect(capturedBody).toEqual({
        name: 'VIP Quarterly',
        price: 250000,
        currency: 'VND',
        durationDays: 90,
      })
    })

    it('updates plan name and price with currency/duration disabled', async () => {
      const user = userEvent.setup()
      let capturedBody
      mockPlansApi([ACTIVE_PLAN])
      server.use(
        http.put(apiUrl(`/admin/premium/plans/${ACTIVE_PLAN.id}`), async ({ request }) => {
          capturedBody = await request.json()
          return ok({ ...ACTIVE_PLAN, ...capturedBody })
        }),
      )

      renderPlansPage()
      await screen.findByText('Pro Monthly')

      await user.click(screen.getByRole('button', { name: trRx('admin:premiumPlans.actions.edit') }))
      expect(screen.getByLabelText(trRx('admin:premiumPlans.formModal.currencyLabel'))).toBeDisabled()
      expect(screen.getByLabelText(trRx('admin:premiumPlans.formModal.durationLabel'))).toBeDisabled()

      const nameInput = screen.getByLabelText(trRx('admin:premiumPlans.formModal.nameLabel'))
      await user.clear(nameInput)
      await user.type(nameInput, 'Pro Monthly Plus')
      const priceInput = screen.getByLabelText(trRx('admin:premiumPlans.formModal.priceLabel'))
      await user.clear(priceInput)
      await user.type(priceInput, '129000')
      await user.click(screen.getByRole('button', { name: tr('admin:premiumPlans.formModal.saveEdit') }))

      expect(await screen.findByText(tr('admin:premiumPlans.formModal.editSuccess'))).toBeInTheDocument()
      expect(capturedBody).toEqual({ name: 'Pro Monthly Plus', price: 129000 })
    })
  })

  describe('enable & disable plan', () => {
    it('disables an active plan and shows toast', async () => {
      const user = userEvent.setup()
      mockPlansApi([ACTIVE_PLAN])
      server.use(
        http.put(apiUrl(`/admin/premium/plans/${ACTIVE_PLAN.id}/disable`), () =>
          ok({ ...ACTIVE_PLAN, isActive: false }),
        ),
      )

      renderPlansPage()
      await screen.findByText('Pro Monthly')

      await user.click(screen.getByRole('button', { name: trRx('admin:premiumPlans.actions.disable') }))
      await user.click(screen.getByRole('button', { name: tr('admin:premiumPlans.statusModal.disableBtn') }))

      expect(await screen.findByText(tr('admin:premiumPlans.statusModal.disableSuccess'))).toBeInTheDocument()
    })

    it('shows translated AppError when enabling an already active plan', async () => {
      const user = userEvent.setup()
      mockPlansApi([INACTIVE_PLAN])
      server.use(
        http.put(apiUrl(`/admin/premium/plans/${INACTIVE_PLAN.id}/enable`), () =>
          fail(409, 'PREMIUM_PLAN_ALREADY_ACTIVE'),
        ),
      )

      renderPlansPage()
      await screen.findByText('Starter Annual')

      await user.click(screen.getByRole('button', { name: trRx('admin:premiumPlans.actions.enable') }))
      await user.click(screen.getByRole('button', { name: tr('admin:premiumPlans.statusModal.enableBtn') }))

      expect(await screen.findByText(tr('api:error.PREMIUM_PLAN_ALREADY_ACTIVE'))).toBeInTheDocument()
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
  })
})
