import { describe, it, expect, vi, beforeEach } from 'vitest'
import { http } from 'msw'
import { screen, waitFor, act, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as stomp from '@/services/stompClient'
import { SpeakingSocketProvider } from '@/modules/speaking/context/SpeakingSocketContext'
import SpeakingLobbyPage from '@/modules/speaking/pages/SpeakingLobbyPage'
import SpeakingHistoryPage from '@/modules/speaking/pages/SpeakingHistoryPage'
import { server } from '../../mocks/server'
import { apiUrl, ok, fail, loginAs, renderPage } from '../../utils/integrationUtils'
import { tr, trRx, LANGS, useLang } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => vi.fn()),
  sendMessage: vi.fn(() => true),
  onSocketStatus: vi.fn((cb) => {
    cb('connected')
    return vi.fn()
  }),
  getSocketStatus: vi.fn(() => 'connected'),
}))

const ROOM_1 = {
  roomCode: 'AB12CD',
  topic: 'Travel Stories',
  maxParticipants: 4,
  status: 'WAITING',
  isPrivate: false,
  participantCount: 1,
  host: { userId: 2, displayName: 'Host Alice', avatarUrl: null },
  startedAt: null,
  createdAt: '2026-12-20T09:00:00',
}

const HISTORY_ITEM = {
  roomCode: 'HIST01',
  topic: 'IELTS Speaking',
  maxParticipants: 4,
  role: 'GUEST',
  visitCount: 2,
  joinedAt: '2026-12-20T08:00:00',
  leftAt: '2026-12-20T08:20:00',
  durationSeconds: 1200,
  roomStatus: 'WAITING',
  canRejoin: true,
}

const makePage = (content, overrides = {}) => ({
  content,
  page: 1,
  size: 10,
  totalElements: content.length,
  totalPages: 1,
  isLast: true,
  ...overrides,
})

const emitSpeakingEvent = (envelope) => {
  const call = stomp.subscribeTopic.mock.calls.find(([dest]) => dest === '/user/queue/speaking')
  if (!call) throw new Error('Speaking STOMP subscription not registered')
  act(() => {
    call[1](envelope)
  })
}

function mockSpeakingApis({ roomsResponse, onRoomsRequest, historyResponse, summary } = {}) {
  server.use(
    http.get(apiUrl('/speaking-rooms'), ({ request }) => {
      const url = new URL(request.url)
      onRoomsRequest?.(url.searchParams)
      if (typeof roomsResponse === 'function') {
        return roomsResponse(url.searchParams)
      }
      return ok(roomsResponse ?? makePage([ROOM_1]))
    }),
    http.get(apiUrl('/speaking-rooms/history/summary'), () =>
      ok(summary ?? { totalSeconds: 1200, roomCount: 1, sessionCount: 2 }),
    ),
    http.get(apiUrl('/speaking-rooms/history'), () =>
      ok(historyResponse ?? makePage([HISTORY_ITEM])),
    ),
  )
}

describe('SpeakingLobby & SpeakingHistory (integration)', () => {
  beforeEach(() => {
    loginAs({ id: 1, fullName: 'Test User' })
  })

  describe('SpeakingLobbyPage', () => {
    it('loads public rooms, filters by capacity & debounced keyword, and syncs URL', async () => {
      const user = userEvent.setup()
      const calls = []
      mockSpeakingApis({ onRoomsRequest: (sp) => calls.push(sp) })

      window.history.replaceState({}, '', '/speaking')
      renderPage(
        <SpeakingSocketProvider>
          <SpeakingLobbyPage onNavigate={vi.fn()} />
        </SpeakingSocketProvider>,
      )

      expect(await screen.findByText('Travel Stories')).toBeInTheDocument()
      expect(calls[0].get('page')).toBe('1')
      expect(calls[0].get('maxParticipants')).toBeNull()

      await user.click(screen.getByRole('button', { name: tr('speaking:lobby.capacityOption', { count: 4 }) }))
      await waitFor(() => expect(calls.some((sp) => sp.get('maxParticipants') === '4')).toBe(true))
      expect(window.location.search).toContain('size=4')

      await user.type(screen.getByPlaceholderText(tr('speaking:lobby.searchPlaceholder')), 'Travel')
      await waitFor(() => expect(calls.some((sp) => sp.get('keyword') === 'Travel')).toBe(true), {
        timeout: 1500,
      })
    })

    it('shows retryable error state on 500 and recovers on retry', async () => {
      const user = userEvent.setup()
      let count = 0
      mockSpeakingApis({
        roomsResponse: () => {
          count += 1
          return count === 1 ? fail(500, 'INTERNAL_ERROR') : ok(makePage([ROOM_1]))
        },
      })

      window.history.replaceState({}, '', '/speaking')
      renderPage(
        <SpeakingSocketProvider>
          <SpeakingLobbyPage onNavigate={vi.fn()} />
        </SpeakingSocketProvider>,
      )

      expect(await screen.findByText(tr('speaking:lobby.loadError'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: tr('speaking:lobby.retry') }))
      expect(await screen.findByText('Travel Stories')).toBeInTheDocument()
    })

    it('validates 6-char room code client-side and creates a room via STOMP', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      mockSpeakingApis()

      window.history.replaceState({}, '', '/speaking')
      renderPage(
        <SpeakingSocketProvider>
          <SpeakingLobbyPage onNavigate={onNavigate} />
        </SpeakingSocketProvider>,
      )

      expect(await screen.findByText('Travel Stories')).toBeInTheDocument()

      await user.type(screen.getByPlaceholderText(tr('speaking:lobby.codePlaceholder')), 'AB')
      await user.click(screen.getByRole('button', { name: tr('speaking:lobby.join') }))
      expect(screen.getByText(tr('speaking:lobby.codeInvalid'))).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: trRx('speaking:lobby.createRoom') }))
      const dialog = screen.getByRole('dialog')
      await user.type(within(dialog).getByLabelText(tr('speaking:create.topic')), 'Daily Coffee')
      await user.click(within(dialog).getByRole('button', { name: trRx('speaking:create.submit') }))

      expect(stomp.sendMessage).toHaveBeenCalledWith(
        '/app/speaking/create',
        expect.objectContaining({
          topic: 'Daily Coffee',
          maxParticipants: 4,
          isPrivate: false,
        }),
      )

      emitSpeakingEvent({ event: 'room:created', data: { roomCode: 'NEW123' } })
      await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('/speaking/room/NEW123'))
    })
  })

  describe('SpeakingHistoryPage', () => {
    it('loads summary and history items and navigates on rejoin', async () => {
      const user = userEvent.setup()
      const onNavigate = vi.fn()
      mockSpeakingApis()

      window.history.replaceState({}, '', '/speaking/history')
      renderPage(
        <SpeakingSocketProvider>
          <SpeakingHistoryPage onNavigate={onNavigate} />
        </SpeakingSocketProvider>,
      )

      expect(await screen.findByText('IELTS Speaking')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: tr('speaking:history.rejoin') }))
      expect(onNavigate).toHaveBeenCalledWith('/speaking/room/HIST01')
    })

    it('shows error state and retries when speaking history fails', async () => {
      const user = userEvent.setup()
      let count = 0
      server.use(
        http.get(apiUrl('/speaking-rooms/history/summary'), () => ok({ totalSeconds: 0, roomCount: 0, sessionCount: 0 })),
        http.get(apiUrl('/speaking-rooms/history'), () => {
          count += 1
          return count === 1 ? fail(500, 'INTERNAL_ERROR') : ok(makePage([HISTORY_ITEM]))
        }),
      )

      window.history.replaceState({}, '', '/speaking/history')
      renderPage(
        <SpeakingSocketProvider>
          <SpeakingHistoryPage onNavigate={vi.fn()} />
        </SpeakingSocketProvider>,
      )

      expect(await screen.findByText(tr('speaking:history.loadError'))).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: tr('speaking:history.retry') }))
      expect(await screen.findByText('IELTS Speaking')).toBeInTheDocument()
    })
  })

  describe.each(LANGS)('i18n [%s]', (lng) => {
    it('renders speaking lobby heading in active language', async () => {
      await useLang(lng)
      mockSpeakingApis({ roomsResponse: makePage([]) })

      window.history.replaceState({}, '', '/speaking')
      renderPage(
        <SpeakingSocketProvider>
          <SpeakingLobbyPage onNavigate={vi.fn()} />
        </SpeakingSocketProvider>,
      )

      expect(await screen.findByRole('heading', { name: tr('speaking:lobby.title') })).toBeInTheDocument()
    })
  })
})
