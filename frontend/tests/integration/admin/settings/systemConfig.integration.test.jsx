import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SystemConfigPage from '@/modules/admin/pages/SystemConfigPage/SystemConfigPage'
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

const CONFIG_INT = {
  configKey: 'max_daily_reviews',
  configValue: '50',
  valueType: 'INT',
  module: 'GAMIFICATION',
  isSecret: false,
  description: 'Daily review limit',
}

const CONFIG_SECRET = {
  configKey: 'vnpay_secret_key',
  configValue: 'super-secret',
  valueType: 'STRING',
  module: 'PREMIUM',
  isSecret: true,
  description: 'VNPay signing secret',
}

function mockConfigApis({ listResponse, onListRequest, modules = ['GAMIFICATION', 'PREMIUM'] } = {}) {
  server.use(
    http.get(apiUrl('/admin/system-configs/config-module'), () => ok(modules)),
    http.get(apiUrl('/admin/system-configs'), ({ request }) => {
      const mod = new URL(request.url).searchParams.get('module')
      onListRequest?.(mod)
      if (typeof listResponse === 'function') return listResponse(mod)
      return ok(listResponse ?? [CONFIG_INT, CONFIG_SECRET])
    }),
  )
}

function renderConfigPage(url = '/admin/settings/configs') {
  window.history.replaceState({}, '', url)
  return renderPage(<SystemConfigPage onNavigate={vi.fn()} />)
}

describe('SystemConfigPage (integration)', () => {
  beforeEach(() => {
    loginAsAdmin()
  })

  it('loads configs, masks secret values and filters by module via API', async () => {
    const user = userEvent.setup()
    const calls = []
    mockConfigApis({
      onListRequest: (mod) => calls.push(mod),
      listResponse: (mod) => (mod === 'GAMIFICATION' ? ok([CONFIG_INT]) : ok([CONFIG_INT, CONFIG_SECRET])),
    })

    renderConfigPage()

    expect(await screen.findByText('max_daily_reviews')).toBeInTheDocument()
    expect(screen.getByText('********')).toBeInTheDocument()
    expect(screen.queryByText('super-secret')).not.toBeInTheDocument()

    await waitFor(() =>
      expect(screen.getByRole('option', { name: 'GAMIFICATION' })).toBeInTheDocument(),
    )
    await user.selectOptions(screen.getByLabelText(tr('admin:systemConfig.module')), 'GAMIFICATION')

    await waitFor(() => expect(calls.at(-1)).toBe('GAMIFICATION'))
    expect(window.location.search).toContain('module=GAMIFICATION')
  })

  it('updates config value and description via PUT and updates table row', async () => {
    const user = userEvent.setup()
    let capturedBody
    mockConfigApis({ listResponse: [CONFIG_INT] })
    server.use(
      http.put(apiUrl(`/admin/system-configs/${encodeURIComponent(CONFIG_INT.configKey)}`), async ({ request }) => {
        capturedBody = await request.json()
        return ok({ ...CONFIG_INT, configValue: capturedBody.value, description: capturedBody.description })
      }),
    )

    renderConfigPage()
    await screen.findByText('max_daily_reviews')

    await user.click(screen.getByRole('button', { name: tr('admin:systemConfig.editModalTitle') }))
    const valueInput = screen.getByLabelText(trRx('admin:systemConfig.valueLabel'))
    await user.clear(valueInput)
    await user.type(valueInput, '100')
    await user.click(screen.getByRole('button', { name: tr('admin:common.save') }))

    expect(await screen.findByText('100')).toBeInTheDocument()
    expect(capturedBody).toEqual({ value: '100', description: 'Daily review limit' })
  })

  it('shows translated AppError when backend rejects config value', async () => {
    const user = userEvent.setup()
    mockConfigApis({ listResponse: [CONFIG_INT] })
    server.use(
      http.put(apiUrl(`/admin/system-configs/${encodeURIComponent(CONFIG_INT.configKey)}`), () =>
        fail(400, 'SYSTEM_CONFIG_VALUE_INVALID'),
      ),
    )

    renderConfigPage()
    await screen.findByText('max_daily_reviews')

    await user.click(screen.getByRole('button', { name: tr('admin:systemConfig.editModalTitle') }))
    await user.click(screen.getByRole('button', { name: tr('admin:common.save') }))

    expect(await screen.findByText(tr('api:error.SYSTEM_CONFIG_VALUE_INVALID'))).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
