import React, { useState, useEffect, useCallback } from 'react'

const API_BASE = '/api'

function App() {
  const [url, setUrl] = useState('')
  const [shortResult, setShortResult] = useState(null)
  const [links, setLinks] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedStats, setSelectedStats] = useState(null)
  const [customCode, setCustomCode] = useState('')

  const loadLinks = useCallback(async () => {
    try {
      const stored = localStorage.getItem('short_links')
      if (stored) setLinks(JSON.parse(stored))
    } catch {}
  }, [])

  useEffect(() => { loadLinks() }, [loadLinks])

  const handleShorten = async (e) => {
    e.preventDefault()
    if (!url.trim()) return

    setLoading(true)
    setError('')
    setShortResult(null)

    try {
      const body = { url: url.trim() }
      if (customCode.trim()) body.custom_code = customCode.trim()

      const res = await fetch(`${API_BASE}/shorten`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || 'Failed to shorten URL')
      }

      const data = await res.json()
      setShortResult(data)
      const updated = [data, ...links].slice(0, 20)
      setLinks(updated)
      localStorage.setItem('short_links', JSON.stringify(updated))
      setUrl('')
      setCustomCode('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      alert('已复制到剪贴板！')
    })
  }

  const handleShowStats = async (code) => {
    try {
      const res = await fetch(`${API_BASE}/stats/${code}`)
      if (!res.ok) throw new Error('Failed to fetch stats')
      const data = await res.json()
      setSelectedStats(data)
    } catch (err) {
      alert(err.message)
    }
  }

  const handleQRCode = (code) => {
    window.open(`${API_BASE}/qrcode/${code}`, '_blank')
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>短链接服务</h1>
      <p style={styles.subtitle}>输入长链接，一键生成短链接</p>

      <form onSubmit={handleShorten} style={styles.form}>
        <div style={styles.inputGroup}>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="输入长链接，例如 https://example.com/very/long/url"
            style={styles.urlInput}
          />
          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {loading ? '生成中...' : '生成'}
          </button>
        </div>
        <input
          type="text"
          value={customCode}
          onChange={(e) => setCustomCode(e.target.value)}
          placeholder="自定义后缀（可选，留空自动生成）"
          style={styles.customInput}
        />
      </form>

      {error && <div style={styles.error}>{error}</div>}

      {shortResult && (
        <div style={styles.resultCard}>
          <div style={styles.resultHeader}>生成成功！</div>
          <div style={styles.resultRow}>
            <span style={styles.resultLabel}>短链接：</span>
            <a href={shortResult.short_url} target="_blank" rel="noopener noreferrer" style={styles.shortUrl}>
              {shortResult.short_url}
            </a>
            <button onClick={() => handleCopy(shortResult.short_url)} style={styles.copyBtn}>复制</button>
          </div>
          <div style={styles.resultRow}>
            <span style={styles.resultLabel}>原始链接：</span>
            <span style={styles.originalUrl}>{shortResult.original_url}</span>
          </div>
          <div style={styles.resultActions}>
            <button onClick={() => handleShowStats(shortResult.short_code)} style={styles.actionBtn}>查看统计</button>
            <button onClick={() => handleQRCode(shortResult.short_code)} style={styles.actionBtn}>生成二维码</button>
          </div>
        </div>
      )}

      {selectedStats && (
        <div style={styles.statsCard}>
          <div style={styles.statsHeader}>
            统计数据
            <button onClick={() => setSelectedStats(null)} style={styles.closeBtn}>关闭</button>
          </div>
          <p>总点击次数：<strong>{selectedStats.total_clicks}</strong></p>
          <p>原始链接：{selectedStats.original_url}</p>
          <p>创建时间：{new Date(selectedStats.created_at).toLocaleString()}</p>
          {selectedStats.daily_clicks.length > 0 && (
            <div>
              <p style={styles.sectionTitle}>近7天每日点击：</p>
              <table style={styles.statsTable}>
                <thead>
                  <tr><th>日期</th><th>点击次数</th></tr>
                </thead>
                <tbody>
                  {selectedStats.daily_clicks.map((d, i) => (
                    <tr key={i}><td>{d.date}</td><td>{d.count}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {links.length > 0 && (
        <div style={styles.historySection}>
          <h2 style={styles.sectionTitle}>最近生成的链接</h2>
          {links.map((link, i) => (
            <div key={i} style={styles.historyItem}>
              <div style={styles.historyCode}>{link.short_code}</div>
              <div style={styles.historyInfo}>
                <a href={link.short_url} target="_blank" rel="noopener noreferrer" style={styles.historyUrl}>
                  {link.short_url}
                </a>
                <div style={styles.historyOriginal}>{link.original_url}</div>
              </div>
              <button onClick={() => handleCopy(link.short_url)} style={styles.miniBtn}>复制</button>
              <button onClick={() => handleShowStats(link.short_code)} style={styles.miniBtn}>统计</button>
              <button onClick={() => handleQRCode(link.short_code)} style={styles.miniBtn}>二维码</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const styles = {
  container: {
    maxWidth: '700px',
    margin: '0 auto',
    padding: '40px 20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  title: {
    textAlign: 'center',
    color: '#1a1a2e',
    fontSize: '32px',
    marginBottom: '8px',
  },
  subtitle: {
    textAlign: 'center',
    color: '#666',
    marginBottom: '30px',
  },
  form: {
    marginBottom: '20px',
  },
  inputGroup: {
    display: 'flex',
    gap: '10px',
    marginBottom: '10px',
  },
  urlInput: {
    flex: '1',
    padding: '12px 16px',
    fontSize: '16px',
    border: '2px solid #e0e0e0',
    borderRadius: '8px',
    outline: 'none',
  },
  customInput: {
    width: '100%',
    padding: '10px 16px',
    fontSize: '14px',
    border: '2px solid #e0e0e0',
    borderRadius: '8px',
    outline: 'none',
    boxSizing: 'border-box',
  },
  submitBtn: {
    padding: '12px 28px',
    fontSize: '16px',
    backgroundColor: '#1a1a2e',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
  },
  error: {
    padding: '12px',
    backgroundColor: '#ffe0e0',
    color: '#d32f2f',
    borderRadius: '8px',
    marginBottom: '20px',
  },
  resultCard: {
    padding: '20px',
    backgroundColor: '#e8f5e9',
    borderRadius: '8px',
    marginBottom: '20px',
  },
  resultHeader: {
    fontWeight: '700',
    fontSize: '18px',
    marginBottom: '12px',
    color: '#2e7d32',
  },
  resultRow: {
    marginBottom: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  resultLabel: {
    fontWeight: '600',
    color: '#555',
  },
  shortUrl: {
    color: '#1976d2',
    textDecoration: 'none',
    fontWeight: '600',
    wordBreak: 'break-all',
  },
  originalUrl: {
    color: '#666',
    fontSize: '13px',
    wordBreak: 'break-all',
  },
  copyBtn: {
    padding: '6px 16px',
    backgroundColor: '#1976d2',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px',
  },
  resultActions: {
    display: 'flex',
    gap: '10px',
    marginTop: '12px',
  },
  actionBtn: {
    padding: '8px 20px',
    backgroundColor: '#fff',
    color: '#1a1a2e',
    border: '1px solid #1a1a2e',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  statsCard: {
    padding: '20px',
    backgroundColor: '#fff3e0',
    borderRadius: '8px',
    marginBottom: '20px',
  },
  statsHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontWeight: '700',
    fontSize: '18px',
    marginBottom: '12px',
  },
  closeBtn: {
    padding: '4px 12px',
    backgroundColor: '#d32f2f',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  sectionTitle: {
    fontWeight: '600',
    margin: '12px 0 8px 0',
  },
  statsTable: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  historySection: {
    marginTop: '20px',
  },
  historyItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px',
    borderBottom: '1px solid #eee',
  },
  historyCode: {
    fontFamily: 'monospace',
    fontWeight: '700',
    color: '#1a1a2e',
    minWidth: '80px',
  },
  historyInfo: {
    flex: '1',
  },
  historyUrl: {
    color: '#1976d2',
    textDecoration: 'none',
    fontSize: '14px',
  },
  historyOriginal: {
    color: '#999',
    fontSize: '12px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    maxWidth: '300px',
  },
  miniBtn: {
    padding: '4px 10px',
    backgroundColor: '#f5f5f5',
    color: '#333',
    border: '1px solid #ddd',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
    whiteSpace: 'nowrap',
  },
}

export default App
