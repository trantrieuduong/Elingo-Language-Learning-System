import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as stomp from '@/services/stompClient'
import { BattleSocketProvider } from '@/modules/battle/context/BattleSocketContext'
import BattleLobbyPage from '@/modules/battle/pages/BattleLobbyPage'
import BattlePlayPage from '@/modules/battle/pages/BattlePlayPage'
import { loginAs, renderPage } from '../../utils/integrationUtils'
import { tr, trRx } from '../../utils/i18n'

vi.mock('@/services/stompClient', () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  subscribeTopic: vi.fn(() => vi.fn()),
  sendMessage: vi.fn(),
  onSocketStatus: vi.fn((cb) => {
    cb('connected')
    return vi.fn()
  }),
  getSocketStatus: vi.fn(() => 'connected'),
}))

const emitBattleEvent = (envelope) => {
  const call = stomp.subscribeTopic.mock.calls.find(([dest]) => dest === '/user/queue/battle')
  if (!call) throw new Error('Battle STOMP subscription not registered')
  act(() => {
    call[1](envelope)
  })
}

describe('BattleLobby & BattlePlay realtime (integration)', () => {
  beforeEach(() => {
    loginAs({ id: 1, fullName: 'Test User' })
  })

  it('joins queue, receives match:found, and navigates to /battle/play/:matchId', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()

    renderPage(
      <BattleSocketProvider>
        <BattleLobbyPage onNavigate={onNavigate} />
      </BattleSocketProvider>,
    )

    await user.click(screen.getByRole('radio', { name: trRx('battle:mode.typing') }))
    await user.click(screen.getByRole('button', { name: trRx('battle:findMatch') }))

    expect(stomp.sendMessage).toHaveBeenCalledWith('/app/battle/queue/join', { mode: 'TYPING' })

    emitBattleEvent({ event: 'queue:joined', data: {} })
    expect(await screen.findByText(tr('battle:searching'))).toBeInTheDocument()

    emitBattleEvent({
      event: 'match:found',
      data: {
        matchId: 501,
        mode: 'TYPING',
        totalRounds: 1,
        countdownMs: 0,
        players: [
          { userId: 1, displayName: 'Test User' },
          { userId: 2, displayName: 'Rival' },
        ],
      },
    })

    expect(onNavigate).toHaveBeenCalledWith('/battle/play/501')
  })

  it('validates 6-char room code client-side and creates/joins private room via STOMP', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()

    renderPage(
      <BattleSocketProvider>
        <BattleLobbyPage onNavigate={onNavigate} />
      </BattleSocketProvider>,
    )

    await user.type(screen.getByPlaceholderText(tr('battle:room.codePlaceholder')), 'AB')
    await user.click(screen.getByRole('button', { name: trRx('battle:room.join') }))
    expect(screen.getByText(tr('battle:room.codeInvalid'))).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: trRx('battle:room.create') }))
    expect(stomp.sendMessage).toHaveBeenCalledWith('/app/battle/room/create', { mode: 'MULTIPLE_CHOICE' })

    emitBattleEvent({
      event: 'room:created',
      data: { roomCode: 'XYZ789', mode: 'MULTIPLE_CHOICE' },
    })

    expect(await screen.findByText('XYZ789')).toBeInTheDocument()
  })

  it('plays a round, submits an answer, and renders match:finished result', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()

    renderPage(
      <BattleSocketProvider>
        <BattlePlayPage matchId={501} onNavigate={onNavigate} />
      </BattleSocketProvider>,
    )

    // Chuyển trạng thái qua match:found để BattlePlayPage nhận match hợp lệ
    emitBattleEvent({
      event: 'match:found',
      data: {
        matchId: 501,
        mode: 'MULTIPLE_CHOICE',
        totalRounds: 1,
        countdownMs: 0,
        players: [
          { userId: 1, displayName: 'Test User' },
          { userId: 2, displayName: 'Rival' },
        ],
      },
    })

    emitBattleEvent({
      event: 'match:question',
      data: {
        matchId: 501,
        questionId: 777,
        roundNo: 1,
        totalRounds: 1,
        term: 'ubiquitous',
        timeLimitMs: 15000,
        serverNow: Date.now(),
        deadlineAt: Date.now() + 15000,
        options: [
          { id: 10, text: 'có mặt khắp nơi' },
          { id: 11, text: 'hiếm có' },
        ],
      },
    })

    expect(await screen.findByText('ubiquitous')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /có mặt khắp nơi/i }))
    expect(stomp.sendMessage).toHaveBeenCalledWith(
      '/app/battle/answer',
      expect.objectContaining({
        matchId: 501,
        questionId: 777,
        selectedOptionId: 10,
      }),
    )

    emitBattleEvent({
      event: 'match:finished',
      data: {
        matchId: 501,
        winnerId: 1,
        totalRounds: 1,
        forfeit: false,
        results: [
          { userId: 1, score: 120, correctCount: 1 },
          { userId: 2, score: 40, correctCount: 0 },
        ],
      },
    })

    expect((await screen.findAllByText(tr('battle:result.win'))).length).toBeGreaterThan(0)
  })
})
