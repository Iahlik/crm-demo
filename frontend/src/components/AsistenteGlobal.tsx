import { useState, useEffect, useRef } from 'react'

interface Props {
  color: string
  entidadId: string
  userEmail: string
  isMobile: boolean
}

const API = import.meta.env.VITE_API_URL

export default function AsistenteGlobal({ color, entidadId, userEmail, isMobile }: Props) {
  const [abierto, setAbierto] = useState(false)
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [cargandoHistorial, setCargandoHistorial] = useState(false)
  const mensajesRef = useRef<HTMLDivElement>(null)

  // Cargar historial al abrir
  useEffect(() => {
    if (abierto && messages.length === 0) {
      cargarHistorial()
    }
  }, [abierto])

  // Auto-scroll al último mensaje
  useEffect(() => {
    if (mensajesRef.current) {
      mensajesRef.current.scrollTop = mensajesRef.current.scrollHeight
    }
  }, [messages, loading])

  const cargarHistorial = async () => {
    setCargandoHistorial(true)
    try {
      const res = await fetch(`${API}/api/chat/historial?email=${userEmail}&entidadId=${entidadId}`)
      const data = await res.json()
      if (Array.isArray(data) && data.length > 0) {
        setMessages(data.map((m: any) => ({ role: m.role, text: m.texto })))
      } else {
        setMessages([{ role: 'ai', text: '¡Hola! Soy tu asistente. Tengo acceso a tus leads, forecasts y compromisos. ¿En qué te ayudo?' }])
      }
    } catch {
      setMessages([{ role: 'ai', text: '¡Hola! Soy tu asistente. ¿En qué te ayudo?' }])
    }
    setCargandoHistorial(false)
  }

  const guardarMensaje = async (role: string, texto: string) => {
    try {
      await fetch(`${API}/api/chat/mensaje`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, entidadId, role, texto })
      })
    } catch {
      console.error('Error guardando mensaje en historial')
    }
  }

  const enviar = async (msg?: string) => {
    const texto = msg || input.trim()
    if (!texto) return
    setInput('')

    const nuevoMensajeUser = { role: 'user', text: texto }
    setMessages(prev => [...prev, nuevoMensajeUser])
    guardarMensaje('user', texto)

    setLoading(true)
    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: texto,
          entidad: entidadId,
          tipo: 'global',
          userEmail,
        })
      })
      const data = await res.json()
      const respuestaIA = data.response
      setMessages(prev => [...prev, { role: 'ai', text: respuestaIA }])
      guardarMensaje('ai', respuestaIA)
    } catch {
      const errorMsg = 'Error al conectar con el asistente.'
      setMessages(prev => [...prev, { role: 'ai', text: errorMsg }])
      guardarMensaje('ai', errorMsg)
    }
    setLoading(false)
  }

  return (
    <>
      {/* Botón flotante */}
      {!abierto && (
        <button
          onClick={() => setAbierto(true)}
          style={{
            position: 'fixed',
            bottom: isMobile ? 72 : 28,
            right: 20,
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: color,
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            fontSize: 22,
            boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          ✦
        </button>
      )}

      {/* Panel chat */}
      {abierto && (
        <div style={{
          position: 'fixed',
          bottom: isMobile ? 70 : 24,
          right: isMobile ? 0 : 20,
          width: isMobile ? '100%' : 360,
          height: isMobile ? '70vh' : 500,
          background: '#fff',
          borderRadius: isMobile ? '16px 16px 0 0' : 16,
          boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 100,
          overflow: 'hidden',
        }}>

          {/* Header */}
          <div style={{
            background: '#1a1a2e',
            padding: '14px 18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color, fontSize: 16 }}>✦</span>
              <span style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>Asistente IA</span>
              <span style={{ fontSize: 10, background: color + '33', color, borderRadius: 20, padding: '2px 8px' }}>
                {entidadId}
              </span>
            </div>
            <button onClick={() => setAbierto(false)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)', fontSize: 18 }}>
              ✕
            </button>
          </div>

          {/* Mensajes */}
          <div
            ref={mensajesRef}
            style={{
              flex: 1,
              padding: 14,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}>
            {cargandoHistorial ? (
              <div style={{ textAlign: 'center', color: '#aaa', fontSize: 12, padding: 20 }}>
                Cargando historial...
              </div>
            ) : (
              messages.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{
                    background: m.role === 'user' ? color : '#f0f2f5',
                    color: m.role === 'user' ? '#fff' : '#333',
                    borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                    padding: '8px 12px',
                    fontSize: 13,
                    maxWidth: '85%',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                  }}>
                    {m.text}
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div style={{ background: '#f0f2f5', borderRadius: '12px 12px 12px 2px', padding: '8px 12px', fontSize: 13, color: '#888' }}>
                  Analizando...
                </div>
              </div>
            )}
          </div>

          {/* Sugerencias */}
          <div style={{ padding: '6px 12px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['¿Cuántos leads tengo?', '¿Cómo va el forecast?', '¿Qué compromisos tengo hoy?'].map(q => (
              <button key={q} onClick={() => enviar(q)}
                style={{ background: '#f0f2f5', border: 'none', borderRadius: 20, padding: '4px 10px', fontSize: 11, cursor: 'pointer', color: '#555' }}>
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <div style={{ padding: '10px 12px', borderTop: '1px solid #f0f0f0', display: 'flex', gap: 8 }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && enviar()}
              placeholder="Pregunta sobre tus leads, forecast..."
              style={{ flex: 1, border: '1px solid #e8e8e8', borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none' }}
            />
            <button onClick={() => enviar()} disabled={loading || !input.trim()}
              style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontSize: 13 }}>
              →
            </button>
          </div>
        </div>
      )}
    </>
  )
}