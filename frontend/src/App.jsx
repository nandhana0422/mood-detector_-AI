import { useEffect, useRef, useState } from 'react'
import { ArrowUp, BarChart3, Heart, History, MessageCircle, Sparkles, Trash2 } from 'lucide-react'
import './App.css'

const suggestions = [
  'I had a really lovely day',
  'Things have felt a bit hard lately',
  'Just taking it one day at a time',
]

const moodDetails = {
  positive: { emoji: '😊', label: 'Positive', color: '#5d8a65' },
  negative: { emoji: '🌧️', label: 'Negative', color: '#bb6558' },
  neutral: { emoji: '😌', label: 'Neutral', color: '#66818a' },
}

function App() {
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState('chat')
  const [history, setHistory] = useState([])
  const [stats, setStats] = useState({ positive: 0, negative: 0, neutral: 0 })
  const [pageError, setPageError] = useState('')
  const endOfMessages = useRef(null)

  useEffect(() => {
    endOfMessages.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  async function loadHistory() {
    const response = await fetch('/api/history/')
    if (!response.ok) throw new Error('History could not be loaded.')
    const data = await response.json()
    setHistory(data.messages)
    setMessages([...data.messages].reverse().flatMap((item) => [
      { id: `user-${item.id}`, role: 'user', text: item.message },
      { id: `bot-${item.id}`, role: 'assistant', text: item.reply, mood: item.mood, score: item.score },
    ]))
  }

  async function loadStats() {
    const response = await fetch('/api/stats/')
    if (!response.ok) throw new Error('Mood stats could not be loaded.')
    setStats(await response.json())
  }

  useEffect(() => {
    loadHistory().catch(() => setPageError('Could not connect to Django. Start the backend, then refresh this page.'))
  }, [])

  useEffect(() => {
    setPageError('')
    if (page === 'history') {
      loadHistory().catch(() => setPageError('History could not be loaded. Check that the backend is running.'))
    }
    if (page === 'dashboard') {
      loadStats().catch(() => setPageError('Mood stats could not be loaded. Check that the backend is running.'))
    }
  }, [page])

  async function sendMessage(message = draft) {
    const text = message.trim()
    if (!text || sending) return

    const localId = crypto.randomUUID()
    setMessages((current) => [...current, { id: localId, role: 'user', text }])
    setDraft('')
    setError('')
    setSending(true)

    try {
      const response = await fetch('/api/chat/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'The message could not be analyzed.')

      setMessages((current) => [
        ...current,
        { id: `bot-${data.id}`, role: 'assistant', text: data.reply, mood: data.mood, score: data.score },
      ])
      setHistory((current) => [{ ...data, message: text }, ...current])
      setStats((current) => ({ ...current, [data.mood]: current[data.mood] + 1 }))
    } catch {
      setError("I can't reach the mood detector right now. Check that the Django server is running, then send your message again.")
    } finally {
      setSending(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    sendMessage()
  }

  async function clearHistory() {
    if (!window.confirm('Clear all saved mood check-ins? This cannot be undone.')) return
    setPageError('')
    try {
      const response = await fetch('/api/history/', { method: 'DELETE' })
      if (!response.ok) throw new Error('History could not be cleared.')
      setHistory([])
      setMessages([])
      setStats({ positive: 0, negative: 0, neutral: 0 })
    } catch {
      setPageError('History could not be cleared. Check that the backend is running.')
    }
  }

  const pageTitles = { chat: 'Your check-in', history: 'Past check-ins', dashboard: 'Mood overview' }
  const total = stats.positive + stats.negative + stats.neutral

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="wordmark" type="button" onClick={() => setPage('chat')} aria-label="Kindred home">
          <span className="brand-mark"><Heart size={17} strokeWidth={2.2} /></span>
          <span>kindred</span>
        </button>
        <div className="privacy-note"><span className="status-dot" /> A quiet place to check in</div>
      </header>

      <nav className="main-nav" aria-label="Main navigation">
        {[
          { id: 'chat', label: 'Chat', Icon: MessageCircle },
          { id: 'history', label: 'History', Icon: History },
          { id: 'dashboard', label: 'Dashboard', Icon: BarChart3 },
        ].map(({ id, label, Icon }) => (
          <button key={id} type="button" className={`nav-link ${page === id ? 'active' : ''}`} onClick={() => setPage(id)} aria-current={page === id ? 'page' : undefined}>
            <Icon size={17} /> {label}
          </button>
        ))}
      </nav>

      <main className={`page-content page-${page}`}>
        <div className="page-heading">
          <p className="eyebrow">KINDRED / {page.toUpperCase()}</p>
          <h1>{pageTitles[page]}</h1>
        </div>
        {pageError && <p className="connection-error page-alert" role="alert">{pageError}</p>}

        {page === 'chat' && (
          <>
            <section className="conversation chat-conversation" aria-label="Mood chat">
              {messages.length === 0 ? (
                <div className="welcome">
                  <span className="welcome-icon"><Sparkles size={20} /></span>
                  <h2>How are you,<br />really?</h2>
                  <p className="welcome-copy">Put a few words to how today feels. No need to get it just right.</p>
                  <div className="suggestions" aria-label="Try a message">
                    {suggestions.map((suggestion) => (
                      <button key={suggestion} type="button" onClick={() => sendMessage(suggestion)} disabled={sending}>{suggestion}</button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="message-list" aria-live="polite">
                  {messages.map((message) => (
                    <article className={`message-row ${message.role}`} key={message.id}>
                      {message.role === 'assistant' && <span className="assistant-mark"><Heart size={14} /></span>}
                      <div className="message-content">
                        {message.role === 'assistant' && message.mood && (
                          <span className={`mood-label ${message.mood}`}>
                            {moodDetails[message.mood].emoji} {message.mood} mood <span>score {message.score >= 0 ? '+' : ''}{message.score?.toFixed(2)}</span>
                          </span>
                        )}
                        <p className="message-bubble">{message.text}</p>
                      </div>
                    </article>
                  ))}
                  {sending && <div className="message-row assistant" role="status" aria-label="Thinking"><span className="assistant-mark"><Heart size={14} /></span><div className="typing-indicator"><i /><i /><i /></div></div>}
                  <div ref={endOfMessages} />
                </div>
              )}
            </section>
            <div className="composer-area">
              {error && <p className="connection-error" role="alert">{error}</p>}
              <form className="composer" onSubmit={handleSubmit}>
                <label className="sr-only" htmlFor="message-input">Your message</label>
                <textarea id="message-input" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); handleSubmit(event) }
                }} placeholder="Write what’s on your mind..." rows="1" disabled={sending} />
                <button className="send-button" type="submit" disabled={!draft.trim() || sending} aria-label="Send message" title="Send message"><ArrowUp size={19} strokeWidth={2.4} /></button>
              </form>
              <p className="composer-note">A small check-in, just for you.</p>
            </div>
          </>
        )}

        {page === 'history' && (
          <section className="history-panel" aria-label="Saved mood check-ins">
            <div className="section-toolbar">
              <p>{history.length} {history.length === 1 ? 'check-in' : 'check-ins'}</p>
              <button type="button" className="clear-button" onClick={clearHistory} disabled={!history.length}><Trash2 size={15} /> Clear history</button>
            </div>
            {history.length ? (
              <div className="history-list">
                {history.map((item) => (
                  <article className="history-item" key={item.id}>
                    <span className={`history-emoji ${item.mood}`}>{moodDetails[item.mood].emoji}</span>
                    <div className="history-copy">
                      <div className="history-meta"><span className={`history-mood ${item.mood}`}>{moodDetails[item.mood].label}</span><time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time></div>
                      <p className="history-message">{item.message}</p>
                      <p className="history-reply">{item.reply}</p>
                    </div>
                    <span className="history-score">{item.score >= 0 ? '+' : ''}{item.score.toFixed(2)}</span>
                  </article>
                ))}
              </div>
            ) : <div className="empty-state"><History size={22} /><p>Your saved check-ins will appear here.</p><button type="button" onClick={() => setPage('chat')}>Start a check-in</button></div>}
          </section>
        )}

        {page === 'dashboard' && (
          <section className="dashboard-panel" aria-label="Mood statistics">
            <div className="dashboard-total"><span className="total-icon"><BarChart3 size={19} /></span><div><strong>{total}</strong><span>total check-ins</span></div></div>
            <div className="chart-section">
              <div className="chart-heading"><div><h2>Mood distribution</h2><p>Your saved check-ins, all time</p></div><span className="chart-total">{total} total</span></div>
              {total ? (
                <div className="mood-chart" role="img" aria-label={`Mood distribution: ${stats.positive} positive, ${stats.negative} negative, ${stats.neutral} neutral`}>
                  {Object.entries(moodDetails).map(([mood, detail]) => (
                    <div className="chart-row" key={mood}>
                      <div className="chart-label"><span>{detail.emoji}</span><span>{detail.label}</span></div>
                      <div className="chart-track"><span style={{ width: `${Math.max((stats[mood] / total) * 100, stats[mood] ? 3 : 0)}%`, backgroundColor: detail.color }} /></div>
                      <strong>{stats[mood]}</strong>
                    </div>
                  ))}
                </div>
              ) : <div className="chart-empty"><BarChart3 size={22} /><p>Your mood chart will take shape after your first check-in.</p><button type="button" onClick={() => setPage('chat')}>Start a check-in</button></div>}
              {total > 0 && <div className="distribution-strip" aria-hidden="true">{Object.entries(moodDetails).map(([mood, detail]) => <span key={mood} style={{ width: `${(stats[mood] / total) * 100}%`, backgroundColor: detail.color }} />)}</div>}
            </div>
            <p className="dashboard-note">Every check-in is a snapshot, not a diagnosis.</p>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
