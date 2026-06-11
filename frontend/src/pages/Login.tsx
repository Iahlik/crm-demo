import { useState } from 'react'
import { DEMO_EMAIL, DEMO_PASSWORD } from '../mock/mockApi'

interface Props {
  onLogin: (user: { name: string; email: string; role: string; entidades: string[] }, token: string) => void
}

export default function Login({ onLogin }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (emailArg?: string, passArg?: string) => {
    const mail = emailArg ?? email
    const pass = passArg ?? password
    if (!mail || !pass) {
      setError('Ingresa tu correo y contraseña')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mail, password: pass })
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Credenciales incorrectas')
      } else {
        onLogin({ ...data.user }, data.token)
      }
    } catch {
      setError('Error al conectar con el servidor')
    }
    setLoading(false)
  }

  const entrarComoDemo = () => {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    handleSubmit(DEMO_EMAIL, DEMO_PASSWORD)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0f2f5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif' }}>
      <div style={{ width: '100%', maxWidth: 420, padding: '0 20px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 52, height: 52, background: '#1a1a2e', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: 22, color: '#fff', fontWeight: 700 }}>C</div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#1a1a2e' }}>Plataforma CRM</h1>
          <p style={{ margin: '8px 0 0', color: '#888', fontSize: 14 }}>Versión de demostración — Portafolio</p>
        </div>

        {/* Aviso modo demo */}
        <div style={{ background: '#f3eefe', border: '1px solid #d9c8f5', borderRadius: 12, padding: '14px 16px', marginBottom: 16, fontSize: 13, color: '#4a3a6b' }}>
          <strong style={{ display: 'block', marginBottom: 4 }}>🎭 Modo demo — sin backend</strong>
          Todos los datos son de ejemplo y viven en memoria. Puedes crear, editar y mover leads libremente; al recargar la página todo se reinicia.
          <div style={{ marginTop: 8, fontFamily: 'monospace', fontSize: 12, background: '#fff', borderRadius: 8, padding: '8px 10px', border: '1px solid #eee' }}>
            {DEMO_EMAIL} / {DEMO_PASSWORD}
          </div>
        </div>

        <div style={{ background: '#fff', borderRadius: 16, padding: 32, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#444', marginBottom: 6 }}>Correo electrónico</label>
            <input type="email" value={email}
              onChange={e => { setEmail(e.target.value); setError('') }}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder={DEMO_EMAIL}
              style={{ width: '100%', border: `1px solid ${error ? '#dc3545' : '#e8e8e8'}`, borderRadius: 8, padding: '10px 14px', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
              onFocus={e => e.target.style.borderColor = '#6f42c1'}
              onBlur={e => e.target.style.borderColor = error ? '#dc3545' : '#e8e8e8'} />
          </div>

          <div style={{ marginBottom: 24, position: 'relative' }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#444', marginBottom: 6 }}>Contraseña</label>
            <input type={showPassword ? 'text' : 'password'} value={password}
              onChange={e => { setPassword(e.target.value); setError('') }}
              onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              placeholder="••••••••"
              style={{ width: '100%', border: `1px solid ${error ? '#dc3545' : '#e8e8e8'}`, borderRadius: 8, padding: '10px 14px', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
              onFocus={e => e.target.style.borderColor = '#6f42c1'}
              onBlur={e => e.target.style.borderColor = error ? '#dc3545' : '#e8e8e8'} />
            <span onClick={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: 12, top: 36, cursor: 'pointer', fontSize: 16, color: '#888', userSelect: 'none' }}>
              {showPassword ? '🙈' : '👁️'}
            </span>
          </div>

          {error && (
            <div style={{ background: '#fff5f5', border: '1px solid #ffcdd2', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#dc3545', marginBottom: 16 }}>
              {error}
            </div>
          )}

          <button onClick={() => handleSubmit()} disabled={loading}
            style={{ width: '100%', background: loading ? '#888' : '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, padding: '12px 0', fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer' }}>
            {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
          </button>

          <button onClick={entrarComoDemo} disabled={loading}
            style={{ width: '100%', background: 'transparent', color: '#6f42c1', border: '1px solid #6f42c1', borderRadius: 8, padding: '11px 0', fontSize: 14, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', marginTop: 10 }}>
            ⚡ Entrar como demo
          </button>
        </div>

        <p style={{ textAlign: 'center', color: '#bbb', fontSize: 12, marginTop: 24 }}>
          CRM Template · Proyecto de Portafolio · 2026
        </p>
      </div>
    </div>
  )
}