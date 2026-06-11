// LeadDetalle.tsx
import { useState, useEffect, useCallback } from 'react'

const ETIQUETAS_OPORTUNIDAD = [
  { label: 'Confirmación de reunión', color: '#888888' },
  { label: 'Prospecto calificado (ICP)', color: '#198754' },
  { label: 'Presentación demostrativa', color: '#ffc107' },
  { label: 'Piloto (PoC)', color: '#6f42c1' },
  { label: 'Validación técnica positiva', color: '#0dcaf0' },
  { label: 'Propuesta enviada', color: '#0d6efd' },
  { label: 'Propuesta con alcance aceptado', color: '#0d6efd' },
  { label: 'Negociación', color: '#888888' },
  { label: 'Decisión tomada - esperando firma', color: '#fd7e14' },
  { label: 'Cerrado Ganado', color: '#198754' },
  { label: 'Cerrado Perdido', color: '#dc3545' },
]

const API = import.meta.env.VITE_API_URL

interface Props {
  color: string
  entidadId: string
  usuario: { email: string; role: string; name: string }
}

const colores: Record<string, string> = {
  'Lead': '#0d6efd', 'MQL': '#6f42c1', 'SQL': '#0dcaf0', 'SAL': '#198754',
  'Evaluación de Opciones': '#ffc107', 'Resolución de Dudas': '#fd7e14',
  'Comité de Compras': '#dc3545', 'Adjudicación': '#198754',
  'Reconocimiento de Necesidades': '#0dcaf0', 'Negociación': '#fd7e14',
  'Forecast': '#198754', 'Llamada inicial': '#0d6efd', 'Volver a llamar': '#fd7e14',
  'Reunión agendada': '#6f42c1', 'Presentación inicial': '#0dcaf0',
  'Propuesta enviada': '#ffc107', 'Cerrado ganado': '#198754', 'Cerrado perdido': '#dc3545',
}

const ESTADOS = ['Lead', 'MQL', 'SQL', 'SAL', 'Evaluación de Opciones', 'Resolución de Dudas', 'Comité de Compras', 'Adjudicación']
const ORIGENES = ['Contratante', 'Referido', 'RRSS', 'Otros']
const PRODUCTOS_POR_ENTIDAD: Record<string, string[]> = {
  empresa1: ['Licencia SaaS Básica', 'Licencia SaaS Pro', 'Módulo Reportes'],
  empresa2: ['Consultoría Estratégica', 'Implementación ERP', 'Soporte Anual'],
  empresa3: ['Plan Mensual', 'Plan Anual', 'Plan Enterprise'],
  empresa4: ['Desarrollo a Medida', 'Mantención de Software'],
  empresa5: ['Auditoría TI', 'Capacitación', 'Outsourcing'],
  empresa6: ['Producto Estándar', 'Producto Premium'],
}

const PAISES = ['Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan', 'Bahamas', 'Bahrain', 'Bangladesh', 'Belarus', 'Belgium', 'Belize', 'Bolivia', 'Bosnia and Herzegovina', 'Brazil', 'Bulgaria', 'Cambodia', 'Cameroon', 'Canada', 'Chad', 'Chile', 'China', 'Colombia', 'Congo', 'Costa Rica', 'Croatia', 'Cuba', 'Cyprus', 'Czech Republic', 'Denmark', 'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Estonia', 'Ethiopia', 'Finland', 'France', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Guatemala', 'Haiti', 'Honduras', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kuwait', 'Latvia', 'Lebanon', 'Libya', 'Lithuania', 'Luxembourg', 'Malaysia', 'Malta', 'Mexico', 'Moldova', 'Morocco', 'Mozambique', 'Myanmar', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua', 'Nigeria', 'Norway', 'Oman', 'Pakistan', 'Panama', 'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia', 'Saudi Arabia', 'Senegal', 'Serbia', 'Singapore', 'Slovakia', 'Slovenia', 'Somalia', 'South Africa', 'South Korea', 'Spain', 'Sri Lanka', 'Sudan', 'Sweden', 'Switzerland', 'Syria', 'Taiwan', 'Tanzania', 'Thailand', 'Tunisia', 'Turkey', 'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan', 'Venezuela', 'Vietnam', 'Yemen', 'Zimbabwe'].sort()

interface Lead {
  id: string
  empresa: string
  rut?: string          // ← RUT
  pais?: string
  producto?: string
  estado: string
  responsable?: string
  contacto: string
  cargo?: string
  email?: string
  celular?: string
  contacto2?: string
  email2?: string
  telefono2?: string
  canal?: string
  origenLead?: string
  comentarios?: string
  proximoPaso?: string
  fecha?: string
  horaRecordatorio?: string
  monto?: number
  montoSetup?: number
  montoMensual?: number
  montoAnual?: number
  entidadId: string
  createdAt: string
  etiquetas?: string[]
}

interface BitacoraEntry {
  id: string
  leadId: string
  tipo: string
  texto: string
  autor: string
  autorNombre: string
  createdAt: string
}

interface HistorialEntry {
  id: string
  leadId: string
  campo: string
  valorAntes: string | null
  valorDespues: string | null
  autor: string | null
  autorNombre: string | null
  createdAt: string
}

const LEADS_POR_PAGINA = 8
const BITACORA_POR_PAGINA = 5

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth })
  useEffect(() => {
    const handler = () => setSize({ width: window.innerWidth })
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  return size
}

// ── Modal confirmación eliminar ──────────────────────────────────────────────
function ModalConfirmarEliminar({ empresa, onConfirm, onCancel, eliminando }: {
  empresa: string
  onConfirm: () => void
  onCancel: () => void
  eliminando: boolean
}) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: '#fff', borderRadius: 12, padding: 28, maxWidth: 400, width: '90%', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize: 20, marginBottom: 12 }}>🗑️</div>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#1a1a2e', marginBottom: 8 }}>¿Eliminar lead?</div>
        <div style={{ fontSize: 13, color: '#666', marginBottom: 6, lineHeight: 1.6 }}>
          Vas a eliminar permanentemente el lead <strong>{empresa}</strong>.
        </div>
        <div style={{ fontSize: 12, color: '#dc3545', background: '#fff5f5', borderRadius: 8, padding: '8px 12px', marginBottom: 24, borderLeft: '3px solid #dc3545' }}>
          Esta acción eliminará también su forecast y bitácora asociados. No se puede deshacer.
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button onClick={onCancel} disabled={eliminando}
            style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '8px 18px', cursor: 'pointer', background: '#fff', fontSize: 13, color: '#555' }}>
            Cancelar
          </button>
          <button onClick={onConfirm} disabled={eliminando}
            style={{ background: '#dc3545', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', cursor: eliminando ? 'not-allowed' : 'pointer', fontSize: 13, fontWeight: 600, opacity: eliminando ? 0.7 : 1 }}>
            {eliminando ? 'Eliminando...' : 'Sí, eliminar'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Bitácora con paginación ──────────────────────────────────────────────────
function Bitacora({
  leadId, tipo, color, usuario, titulo, placeholder
}: {
  leadId: string
  tipo: 'comentario' | 'proximoPaso'
  color: string
  usuario: { email: string; name: string }
  titulo: string
  placeholder: string
}) {
  const [entries, setEntries] = useState<BitacoraEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [texto, setTexto] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pagina, setPagina] = useState(1)

  const totalPaginas = Math.max(1, Math.ceil(entries.length / BITACORA_POR_PAGINA))
  const entriesPagina = entries.slice((pagina - 1) * BITACORA_POR_PAGINA, pagina * BITACORA_POR_PAGINA)

  const cargar = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/leads/${leadId}/bitacora?tipo=${tipo}`)
      const data = await res.json()
      setEntries(Array.isArray(data) ? data : [])
      setPagina(1)
    } catch {
      setError('No se pudo cargar la bitácora')
    }
    setLoading(false)
  }, [leadId, tipo])

  useEffect(() => { cargar() }, [cargar])

  const agregar = async () => {
    if (!texto.trim()) return
    setGuardando(true)
    setError(null)
    try {
      const res = await fetch(`${API}/api/leads/${leadId}/bitacora`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tipo, texto: texto.trim(), autor: usuario.email, autorNombre: usuario.name })
      })
      if (!res.ok) throw new Error()
      setTexto('')
      await cargar()
    } catch {
      setError('Error al guardar')
    }
    setGuardando(false)
  }

  const eliminar = async (id: string) => {
    if (!confirm('¿Eliminar esta entrada?')) return
    try {
      await fetch(`${API}/api/leads/bitacora/${id}`, { method: 'DELETE' })
      setEntries(prev => prev.filter(e => e.id !== id))
    } catch {
      setError('Error al eliminar')
    }
  }

  const formatFecha = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleDateString('es-CL') + ' · ' + d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
  }

  const bgColor = tipo === 'comentario' ? '#f8f9fa' : '#f0f9ff'
  const borderColor = tipo === 'comentario' ? '#e8e8e8' : color

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ background: bgColor, borderRadius: 10, padding: 14, border: `1px solid ${borderColor}` }}>
        <div style={{ fontSize: 11, color: tipo === 'comentario' ? '#888' : color, fontWeight: 600, marginBottom: 8 }}>{titulo}</div>
        <textarea value={texto} onChange={e => setTexto(e.target.value)} placeholder={placeholder} rows={3}
          onKeyDown={e => { if (e.key === 'Enter' && e.metaKey) agregar() }}
          style={{ width: '100%', border: `1px solid ${borderColor}`, borderRadius: 8, padding: '8px 10px', fontSize: 13, outline: 'none', resize: 'vertical', boxSizing: 'border-box', background: '#fff', color: '#333', lineHeight: 1.6 }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
          <span style={{ fontSize: 11, color: '#aaa' }}>⌘+Enter para guardar</span>
          <button onClick={agregar} disabled={guardando || !texto.trim()}
            style={{ background: texto.trim() ? color : '#e0e0e0', color: texto.trim() ? '#fff' : '#aaa', border: 'none', borderRadius: 7, padding: '6px 16px', cursor: texto.trim() ? 'pointer' : 'not-allowed', fontSize: 12, fontWeight: 600 }}>
            {guardando ? 'Guardando...' : '+ Agregar'}
          </button>
        </div>
        {error && <div style={{ fontSize: 12, color: '#dc3545', marginTop: 6 }}>⚠ {error}</div>}
      </div>

      {loading ? (
        <div style={{ padding: 16, textAlign: 'center', color: '#aaa', fontSize: 12 }}>Cargando historial...</div>
      ) : entries.length === 0 ? (
        <div style={{ padding: 16, textAlign: 'center', color: '#ccc', fontSize: 12, background: '#fafafa', borderRadius: 8 }}>Sin entradas aún</div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, borderRadius: 8, overflow: 'hidden', border: '1px solid #f0f0f0' }}>
            {entriesPagina.map((entry, i) => (
              <div key={entry.id} style={{ padding: '12px 14px', background: '#fff', borderLeft: `3px solid ${i === 0 && pagina === 1 ? color : '#e8e8e8'}`, borderBottom: i < entriesPagina.length - 1 ? '1px solid #f5f5f5' : 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: '#333', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{entry.texto}</div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 10, fontWeight: 600, color: '#fff', background: color, borderRadius: 20, padding: '1px 8px' }}>{entry.autorNombre}</span>
                      <span style={{ fontSize: 10, color: '#aaa' }}>{formatFecha(entry.createdAt)}</span>
                    </div>
                  </div>
                  <button onClick={() => eliminar(entry.id)} title="Eliminar entrada"
                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ddd', fontSize: 13, padding: '2px 4px', borderRadius: 4, flexShrink: 0 }}
                    onMouseEnter={e => (e.currentTarget.style.color = '#dc3545')}
                    onMouseLeave={e => (e.currentTarget.style.color = '#ddd')}>
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
          {totalPaginas > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0' }}>
              <button onClick={() => setPagina(p => Math.max(1, p - 1))} disabled={pagina === 1}
                style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '4px 10px', cursor: pagina === 1 ? 'not-allowed' : 'pointer', background: '#fff', fontSize: 11, color: pagina === 1 ? '#ccc' : '#555' }}>← Ant</button>
              <span style={{ fontSize: 11, color: '#888' }}>{pagina} / {totalPaginas} · {entries.length} entradas</span>
              <button onClick={() => setPagina(p => Math.min(totalPaginas, p + 1))} disabled={pagina === totalPaginas}
                style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '4px 10px', cursor: pagina === totalPaginas ? 'not-allowed' : 'pointer', background: '#fff', fontSize: 11, color: pagina === totalPaginas ? '#ccc' : '#555' }}>Sig →</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ── Asistente IA ─────────────────────────────────────────────────────────────
function AsistenteIA({ lead, entidadId, color, isMobile }: { lead: Lead; entidadId: string; color: string; isMobile: boolean }) {
  const [abierto, setAbierto] = useState(false)
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [bitacoraComentarios, setBitacoraComentarios] = useState<BitacoraEntry[]>([])
  const [bitacoraProximos, setBitacoraProximos] = useState<BitacoraEntry[]>([])
  const [cargandoBitacora, setCargandoBitacora] = useState(false)

  const abrir = async () => {
    if (!abierto && bitacoraComentarios.length === 0 && bitacoraProximos.length === 0) {
      setCargandoBitacora(true)
      try {
        const [resC, resP] = await Promise.all([
          fetch(`${API}/api/leads/${lead.id}/bitacora?tipo=comentario`),
          fetch(`${API}/api/leads/${lead.id}/bitacora?tipo=proximoPaso`),
        ])
        const [dataC, dataP] = await Promise.all([resC.json(), resP.json()])
        setBitacoraComentarios(Array.isArray(dataC) ? dataC : [])
        setBitacoraProximos(Array.isArray(dataP) ? dataP : [])
      } catch { }
      setCargandoBitacora(false)
    }
    setAbierto(!abierto)
  }

  const formatFecha = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleDateString('es-CL') + ' ' + d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
  }

  const contexto = `
Lead: ${lead.empresa} | RUT: ${lead.rut || '—'} | Contacto: ${lead.contacto} | Estado: ${lead.estado}
Producto: ${lead.producto || '—'} | Responsable: ${lead.responsable || '—'}
Montos: Setup $${lead.montoSetup?.toLocaleString('es-CL') || 0} · Mensual $${lead.montoMensual?.toLocaleString('es-CL') || 0} · Anual $${lead.montoAnual?.toLocaleString('es-CL') || 0}
Próxima acción vigente: ${lead.proximoPaso || '—'} | Fecha: ${lead.fecha || '—'}
HISTORIAL DE COMENTARIOS:
${bitacoraComentarios.length > 0 ? bitacoraComentarios.map(e => `[${formatFecha(e.createdAt)}] ${e.autorNombre}: ${e.texto}`).join('\n') : 'Sin comentarios registrados'}
HISTORIAL DE PRÓXIMOS PASOS:
${bitacoraProximos.length > 0 ? bitacoraProximos.map(e => `[${formatFecha(e.createdAt)}] ${e.autorNombre}: ${e.texto}`).join('\n') : 'Sin próximos pasos registrados'}
  `.trim()

  const enviar = async (msg?: string) => {
    const texto = msg || input.trim()
    if (!texto) return
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: texto }])
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: texto, entidad: entidadId, tipo: 'lead', contexto })
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'ai', text: data.response }])
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: 'Error al conectar con la IA.' }])
    }
    setLoading(false)
  }

  return (
    <div style={{ background: '#1a1a2e', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
      <button onClick={abrir} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color, fontSize: 16 }}>✦</span>
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>Asistente IA — {lead.empresa}</span>
          {(bitacoraComentarios.length > 0 || bitacoraProximos.length > 0) && (
            <span style={{ fontSize: 10, background: color + '33', color, borderRadius: 20, padding: '1px 7px' }}>
              {bitacoraComentarios.length + bitacoraProximos.length} entradas
            </span>
          )}
        </div>
        <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>
          {cargandoBitacora ? 'Cargando...' : abierto ? '▲ cerrar' : '▼ abrir'}
        </span>
      </button>
      {abierto && (
        <div style={{ padding: '0 18px 18px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {['¿Cuál es el siguiente paso recomendado?', '¿Cómo abordar la negociación?', ...(isMobile ? [] : ['¿Qué objeciones podría tener?', '¿Cómo aumentar el ticket?'])].map(q => (
              <button key={q} onClick={() => enviar(q)}
                style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.75)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 20, padding: '5px 12px', fontSize: 11, cursor: 'pointer' }}>
                {q}
              </button>
            ))}
          </div>
          {messages.length > 0 && (
            <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: 14, marginBottom: 12, maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {messages.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{ background: m.role === 'user' ? color : 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px', padding: '8px 12px', fontSize: 13, maxWidth: '85%', lineHeight: 1.6 }}>
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <div style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)', borderRadius: '12px 12px 12px 2px', padding: '8px 12px', fontSize: 13 }}>Analizando...</div>
                </div>
              )}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && enviar()}
              placeholder="Consulta sobre este lead..."
              style={{ flex: 1, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, padding: '9px 12px', fontSize: 13, color: '#fff', outline: 'none' }} />
            <button onClick={() => enviar()} disabled={loading || !input.trim()}
              style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '9px 14px', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>→</button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── LeadDetalle principal ────────────────────────────────────────────────────
export default function LeadDetalle({ color, entidadId, usuario }: Props) {
  const { width } = useWindowSize()
  const isMobile = width < 768
  const isTablet = width < 1024

  const [leads, setLeads] = useState<Lead[]>([])
  const [usuarios, setUsuarios] = useState<{ email: string; name: string }[]>([])
  const [seleccionado, setSeleccionado] = useState<Lead | null>(null)
  const [tab, setTab] = useState<'info' | 'actividad'>('info')
  const [loading, setLoading] = useState(true)
  const [guardandoEtiqueta, setGuardandoEtiqueta] = useState(false)
  const [editando, setEditando] = useState(false)
  const [formEdit, setFormEdit] = useState<Partial<Lead>>({})
  const [guardando, setGuardando] = useState(false)
  const [exito, setExito] = useState('')
  const [editandoRecordatorio, setEditandoRecordatorio] = useState(false)
  const [formProximoPaso, setFormProximoPaso] = useState('')
  const [formFecha, setFormFecha] = useState('')
  const [formHora, setFormHora] = useState('09:00')
  const [guardandoRecordatorio, setGuardandoRecordatorio] = useState(false)
  const [exitoRecordatorio, setExitoRecordatorio] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const [mostrarDetalle, setMostrarDetalle] = useState(false)
  const [confirmarEliminar, setConfirmarEliminar] = useState(false)
  const [eliminando, setEliminando] = useState(false)
  const [historial, setHistorial] = useState<HistorialEntry[]>([])
  const [loadingHistorial, setLoadingHistorial] = useState(false)

  const leadsFiltrados = leads.filter(l =>
    l.empresa.toLowerCase().includes(busqueda.toLowerCase()) ||
    l.contacto.toLowerCase().includes(busqueda.toLowerCase())
  )
  const totalPaginas = Math.max(1, Math.ceil(leadsFiltrados.length / LEADS_POR_PAGINA))
  const leadsPagina = leadsFiltrados.slice((pagina - 1) * LEADS_POR_PAGINA, pagina * LEADS_POR_PAGINA)

  useEffect(() => { fetchLeads(); fetchUsuarios() }, [entidadId])

  const fetchLeads = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/leads?entidadId=${entidadId}`)
      const data = await res.json()
      setLeads(data)
      if (data.length > 0) {
        setSeleccionado(data[0])
        fetchHistorial(data[0].id)
      }
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  const fetchHistorial = async (leadId: string) => {
    setLoadingHistorial(true)
    try {
      const res = await fetch(`${API}/api/leads/${leadId}/historial`)
      const data = await res.json()
      setHistorial(Array.isArray(data) ? data : [])
    } catch (e) { console.error(e) }
    setLoadingHistorial(false)
  }

  const fetchUsuarios = async () => {
    try {
      const res = await fetch(`${API}/api/auth/users`)
      const data = await res.json()
      setUsuarios(data)
    } catch (e) { console.error(e) }
  }

  const iniciarEdicion = () => {
    if (!seleccionado) return
    setFormEdit({ ...seleccionado })
    setEditando(true)
  }

  const cancelarEdicion = () => { setEditando(false); setFormEdit({}) }

  const guardarEdicion = async () => {
    if (!seleccionado) return
    setGuardando(true)
    try {
      const res = await fetch(`${API}/api/leads/${seleccionado.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formEdit, userEmail: usuario.email })
      })
      const updated = await res.json()
      await fetch(`${API}/api/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: usuario.email, accion: 'EDITAR_LEAD', detalle: `Editó lead: ${seleccionado.empresa}`, entidadId })
      })
      setLeads(prev => prev.map(l => l.id === updated.id ? updated : l))
      setSeleccionado(updated)
      setEditando(false)
      setFormEdit({})
      setExito('Cambios guardados correctamente')
      setTimeout(() => setExito(''), 3000)
      fetchHistorial(updated.id)
    } catch (e) { console.error(e) }
    setGuardando(false)
  }

  const eliminarLead = async () => {
    if (!seleccionado) return
    setEliminando(true)
    try {
      await fetch(`${API}/api/leads/${seleccionado.id}`, { method: 'DELETE' })
      await fetch(`${API}/api/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: usuario.email,
          accion: 'ELIMINAR_LEAD',
          detalle: `Eliminó lead: ${seleccionado.empresa} (${seleccionado.estado})`,
          entidadId
        })
      })
      const nuevosLeads = leads.filter(l => l.id !== seleccionado.id)
      setLeads(nuevosLeads)
      setSeleccionado(nuevosLeads.length > 0 ? nuevosLeads[0] : null)
      if (nuevosLeads.length > 0) fetchHistorial(nuevosLeads[0].id)
      else setHistorial([])
      setConfirmarEliminar(false)
      setMostrarDetalle(false)
    } catch (e) { console.error(e) }
    setEliminando(false)
  }

  const guardarRecordatorio = async () => {
    if (!seleccionado) return
    setGuardandoRecordatorio(true)
    try {
      const res = await fetch(`${API}/api/leads/${seleccionado.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proximoPaso: formProximoPaso, fecha: formFecha, horaRecordatorio: formHora })
      })
      const updated = await res.json()
      await fetch(`${API}/api/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: usuario.email, accion: 'EDITAR_LEAD', detalle: `Agregó recordatorio a: ${seleccionado.empresa}`, entidadId })
      })
      setLeads(prev => prev.map(l => l.id === seleccionado.id ? updated : l))
      setSeleccionado(updated)
      setEditandoRecordatorio(false)
      setExitoRecordatorio('Recordatorio guardado')
      setTimeout(() => setExitoRecordatorio(''), 3000)
      fetchHistorial(updated.id)
    } catch (e) { console.error(e) }
    setGuardandoRecordatorio(false)
  }

  const toggleEtiqueta = async (lead: Lead, etiqueta: string) => {
    setGuardandoEtiqueta(true)
    const etiquetasActuales = lead.etiquetas || []
    const nuevasEtiquetas = etiquetasActuales.includes(etiqueta)
      ? etiquetasActuales.filter(e => e !== etiqueta)
      : [...etiquetasActuales, etiqueta]
    try {
      await fetch(`${API}/api/leads/${lead.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ etiquetas: nuevasEtiquetas })
      })
      setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, etiquetas: nuevasEtiquetas } : l))
      setSeleccionado(prev => prev ? { ...prev, etiquetas: nuevasEtiquetas } : prev)
    } catch (e) { console.error(e) }
    setGuardandoEtiqueta(false)
  }

  const campo = (label: string, field: keyof Lead, tipo: 'text' | 'number' | 'select' | 'date' = 'text', opciones?: string[]) => {
    const valor = seleccionado?.[field]
    const valorEdit = formEdit[field]
    if (editando) {
      if (tipo === 'select' && opciones) {
        return (
          <div key={field} style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', padding: '10px 0', borderBottom: '1px solid #f5f5f5', fontSize: 14, gap: isMobile ? 4 : 0, alignItems: isMobile ? 'stretch' : 'center' }}>
            <span style={{ width: isMobile ? 'auto' : 160, color: '#888', flexShrink: 0, fontSize: isMobile ? 11 : 13 }}>{label}</span>
            <select value={String(valorEdit ?? '')} onChange={e => setFormEdit(prev => ({ ...prev, [field]: e.target.value }))}
              style={{ flex: 1, border: `1px solid ${color}`, borderRadius: 6, padding: '5px 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
              <option value="">— Sin definir —</option>
              {opciones.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
        )
      }
      return (
        <div key={field} style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', padding: '10px 0', borderBottom: '1px solid #f5f5f5', fontSize: 14, gap: isMobile ? 4 : 0, alignItems: isMobile ? 'stretch' : 'center' }}>
          <span style={{ width: isMobile ? 'auto' : 160, color: '#888', flexShrink: 0, fontSize: isMobile ? 11 : 13 }}>{label}</span>
          <input type={tipo}
            value={tipo === 'number' ? (valorEdit as number ?? '') : (valorEdit as string ?? '')}
            onChange={e => setFormEdit(prev => ({ ...prev, [field]: tipo === 'number' ? parseFloat(e.target.value) || 0 : e.target.value }))}
            style={{ flex: 1, border: `1px solid ${color}`, borderRadius: 6, padding: '5px 10px', fontSize: 13, outline: 'none' }} />
        </div>
      )
    }
    return (
      <div key={field} style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', padding: isMobile ? '8px 0' : '12px 0', borderBottom: '1px solid #f5f5f5', fontSize: 14, gap: isMobile ? 2 : 0 }}>
        <span style={{ width: isMobile ? 'auto' : 160, color: '#888', flexShrink: 0, fontSize: isMobile ? 11 : 13 }}>{label}</span>
        <span style={{ color: valor ? '#333' : '#ccc', fontWeight: valor ? 500 : 400, fontSize: isMobile ? 13 : 14 }}>
          {(field === 'monto' || field === 'montoSetup' || field === 'montoMensual' || field === 'montoAnual') && valor
            ? `$${Number(valor).toLocaleString('es-CL')}`
            : String(valor || 'Sin definir')}
        </span>
      </div>
    )
  }

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60, color: '#888' }}>Cargando registros...</div>

  if (leads.length === 0) return (
    <div style={{ background: '#fff', borderRadius: 12, padding: 60, textAlign: 'center', color: '#aaa', boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
      <div style={{ fontSize: 32, marginBottom: 12 }}>📋</div>
      <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 8 }}>Sin leads registrados</div>
      <div style={{ fontSize: 13 }}>Usa el botón "+ Nuevo lead" para agregar el primero</div>
    </div>
  )

  const PanelDetalle = () => seleccionado ? (
    <div style={{ flex: 1, background: '#fff', borderRadius: isMobile ? 0 : 12, boxShadow: isMobile ? 'none' : '0 1px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>

      {confirmarEliminar && (
        <ModalConfirmarEliminar
          empresa={seleccionado.empresa}
          onConfirm={eliminarLead}
          onCancel={() => setConfirmarEliminar(false)}
          eliminando={eliminando}
        />
      )}

      {/* Header */}
      <div style={{ padding: isMobile ? '14px 16px' : '20px 24px', borderBottom: '1px solid #f0f0f0', background: '#fafafa' }}>
        {isMobile && (
          <button onClick={() => setMostrarDetalle(false)}
            style={{ border: 'none', background: 'none', cursor: 'pointer', color: color, fontSize: 13, fontWeight: 600, marginBottom: 8, padding: 0 }}>
            ← Volver a la lista
          </button>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ margin: 0, fontWeight: 700, color: '#1a1a2e', fontSize: isMobile ? 16 : 20, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seleccionado.empresa}</h3>
            {/* RUT bajo el nombre de empresa en el header */}
            {seleccionado.rut && (
              <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>RUT: {seleccionado.rut}</div>
            )}
            <div style={{ display: 'flex', gap: 6, marginTop: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, color: colores[seleccionado.estado] || color, background: (colores[seleccionado.estado] || color) + '22', borderRadius: 20, padding: '2px 10px' }}>{seleccionado.estado}</span>
              {seleccionado.origenLead && <span style={{ fontSize: 11, color: '#888', background: '#f0f0f0', borderRadius: 20, padding: '2px 10px' }}>{seleccionado.origenLead}</span>}
              {!isMobile && seleccionado.producto && <span style={{ fontSize: 11, color: '#888' }}>{seleccionado.producto}</span>}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0, marginLeft: 8 }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button
                onClick={() => setConfirmarEliminar(true)}
                title="Eliminar lead"
                style={{ background: 'transparent', border: '1px solid #f0f0f0', borderRadius: 8, padding: '4px 10px', cursor: 'pointer', fontSize: 12, color: '#ccc', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#dc3545'; e.currentTarget.style.color = '#dc3545'; e.currentTarget.style.background = '#fff5f5' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#f0f0f0'; e.currentTarget.style.color = '#ccc'; e.currentTarget.style.background = 'transparent' }}
              >
                🗑️
              </button>
            </div>
            {seleccionado.montoAnual && <div style={{ fontSize: isMobile ? 11 : 13, color: '#198754', fontWeight: 600 }}>Anual: ${Number(seleccionado.montoAnual).toLocaleString('es-CL')}</div>}
            {seleccionado.montoMensual && !isMobile && <div style={{ fontSize: 12, color: '#6f42c1' }}>Mensual: ${Number(seleccionado.montoMensual).toLocaleString('es-CL')}</div>}
            {seleccionado.responsable && <div style={{ fontSize: 11, color: color, fontWeight: 600 }}>Resp: {seleccionado.responsable}</div>}
            {seleccionado.fecha && <div style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>Próximo: {seleccionado.fecha}{seleccionado.horaRecordatorio ? ` · ${seleccionado.horaRecordatorio}` : ''}</div>}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid #f0f0f0' }}>
        {(['info', 'actividad'] as const).map(t => (
          <button key={t} onClick={() => { setTab(t); setEditando(false) }}
            style={{ flex: 1, padding: '12px 0', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, fontWeight: tab === t ? 600 : 400, color: tab === t ? color : '#888', borderBottom: `2px solid ${tab === t ? color : 'transparent'}` }}>
            {t === 'info' ? 'Información' : 'Próximos pasos'}
          </button>
        ))}
      </div>

      <div style={{ padding: isMobile ? '16px' : 24, overflowY: 'auto', maxHeight: isMobile ? 'calc(100vh - 280px)' : 'none' }}>
        <AsistenteIA lead={seleccionado} entidadId={entidadId} color={color} isMobile={isMobile} />

        {tab === 'info' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 12 }}>
              {exito && <span style={{ fontSize: 11, color: '#065f46', background: '#d1fae5', borderRadius: 6, padding: '4px 10px', alignSelf: 'center' }}>{exito}</span>}
              {editando ? (
                <>
                  <button onClick={cancelarEdicion}
                    style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', background: '#fff', fontSize: 12, color: '#555' }}>
                    Cancelar
                  </button>
                  <button onClick={guardarEdicion} disabled={guardando}
                    style={{ background: '#198754', color: '#fff', border: 'none', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                    {guardando ? 'Guardando...' : 'Guardar'}
                  </button>
                </>
              ) : (
                <button onClick={iniciarEdicion}
                  style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>
                  ✏️ Editar
                </button>
              )}
            </div>

            {/* ── DATOS GENERALES ── */}
            {campo('Empresa', 'empresa')}
            {campo('RUT', 'rut')}     {/* ← RUT */}
            {campo('Producto', 'producto', 'select', [...(PRODUCTOS_POR_ENTIDAD[entidadId] || []), 'Otro'])}
            {campo('País', 'pais', 'select', PAISES)}
            {campo('Origen del lead', 'origenLead', 'select', ORIGENES)}

            {editando ? (
              <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', padding: '10px 0', borderBottom: '1px solid #f5f5f5', fontSize: 14, gap: isMobile ? 4 : 0, alignItems: isMobile ? 'stretch' : 'center' }}>
                <span style={{ width: isMobile ? 'auto' : 160, color: '#888', flexShrink: 0, fontSize: isMobile ? 11 : 13 }}>Responsable</span>
                <select value={String(formEdit.responsable ?? '')} onChange={e => setFormEdit(prev => ({ ...prev, responsable: e.target.value }))}
                  style={{ flex: 1, border: `1px solid ${color}`, borderRadius: 6, padding: '5px 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
                  <option value="">— Sin definir —</option>
                  {usuarios.map(u => <option key={u.email} value={u.name}>{u.name}</option>)}
                </select>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', padding: isMobile ? '8px 0' : '12px 0', borderBottom: '1px solid #f5f5f5', fontSize: 14, gap: isMobile ? 2 : 0 }}>
                <span style={{ width: isMobile ? 'auto' : 160, color: '#888', flexShrink: 0, fontSize: isMobile ? 11 : 13 }}>Responsable</span>
                <span style={{ color: seleccionado.responsable ? '#333' : '#ccc', fontWeight: seleccionado.responsable ? 500 : 400 }}>{seleccionado.responsable || 'Sin definir'}</span>
              </div>
            )}

            {campo('Estado', 'estado', 'select', ESTADOS)}

            {editando ? (
              <div style={{ padding: '10px 0', borderBottom: '1px solid #f5f5f5' }}>
                <div style={{ fontSize: isMobile ? 11 : 13, color: '#888', marginBottom: 8 }}>Montos (CLP)</div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: 8 }}>
                  {([['Monto Setup', 'montoSetup'], ['Monto Mensual', 'montoMensual'], ['Monto Anual', 'montoAnual']] as [string, keyof Lead][]).map(([label, field]) => (
                    <div key={field}>
                      <div style={{ fontSize: 11, color: '#aaa', marginBottom: 4 }}>{label}</div>
                      <input type="number" value={(formEdit as any)[field] ?? ''}
                        onChange={e => setFormEdit(prev => ({ ...prev, [field]: parseFloat(e.target.value) || 0 }))}
                        placeholder="0"
                        style={{ width: '100%', border: `1px solid ${color}`, borderRadius: 6, padding: '5px 10px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ padding: isMobile ? '8px 0' : '12px 0', borderBottom: '1px solid #f5f5f5' }}>
                <div style={{ fontSize: isMobile ? 11 : 13, color: '#888', marginBottom: 6 }}>Montos</div>
                <div style={{ display: 'flex', gap: isMobile ? 12 : 24, flexWrap: 'wrap' }}>
                  {([['Setup', seleccionado.montoSetup], ['Mensual', seleccionado.montoMensual], ['Anual', seleccionado.montoAnual]] as [string, number | undefined][]).map(([label, val]) => (
                    <div key={label}>
                      <div style={{ fontSize: 10, color: '#aaa', marginBottom: 2 }}>{label}</div>
                      <div style={{ fontSize: isMobile ? 12 : 13, color: val ? '#198754' : '#ccc', fontWeight: val ? 600 : 400 }}>
                        {val ? `$${Number(val).toLocaleString('es-CL')}` : '—'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ fontSize: 10, fontWeight: 700, color: '#aaa', letterSpacing: 0.8, paddingTop: 12, paddingBottom: 4, borderBottom: '1px solid #f0f0f0', marginBottom: 4 }}>CONTACTO COMERCIAL</div>
            {campo('Nombre', 'contacto')}
            {campo('Cargo', 'cargo')}
            {campo('Email', 'email')}
            {campo('Teléfono', 'celular')}

            <div style={{ fontSize: 10, fontWeight: 700, color: '#aaa', letterSpacing: 0.8, paddingTop: 12, paddingBottom: 4, borderBottom: '1px solid #f0f0f0', marginBottom: 4 }}>CONTACTO OPERACIONES</div>
            {campo('Nombre', 'contacto2')}
            {campo('Email', 'email2')}
            {campo('Teléfono', 'telefono2')}

            <div style={{ paddingTop: 16 }}>
              <Bitacora leadId={seleccionado.id} tipo="comentario" color={color} usuario={usuario} titulo="BITÁCORA DE COMENTARIOS" placeholder="Ej: Me dijo que iba manejando, llamarlo a las 15:00..." />
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {seleccionado.proximoPaso && (
              <div style={{ background: '#f0f9ff', borderRadius: 10, padding: 14, borderLeft: `4px solid ${color}` }}>
                <div style={{ fontSize: 11, color: color, fontWeight: 600, marginBottom: 6 }}>PRÓXIMA ACCIÓN VIGENTE</div>
                <div style={{ fontSize: isMobile ? 13 : 14, color: '#333', fontWeight: 500 }}>{seleccionado.proximoPaso}</div>
                {seleccionado.fecha && <div style={{ fontSize: 12, color: '#888', marginTop: 6 }}>Fecha: {seleccionado.fecha}{seleccionado.horaRecordatorio ? ` · ${seleccionado.horaRecordatorio}` : ''}</div>}
              </div>
            )}

            <div style={{ background: '#fff3cd', borderRadius: 10, padding: 14, borderLeft: '4px solid #ffc107' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: editandoRecordatorio ? 12 : 6 }}>
                <div style={{ fontSize: 11, color: '#856404', fontWeight: 600 }}>RECORDATORIO</div>
                {!editandoRecordatorio && (
                  <button onClick={() => { setFormProximoPaso(seleccionado.proximoPaso || ''); setFormFecha(seleccionado.fecha || ''); setFormHora(seleccionado.horaRecordatorio || '09:00'); setEditandoRecordatorio(true) }}
                    style={{ background: '#ffc107', color: '#856404', border: 'none', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 11, fontWeight: 600 }}>
                    {seleccionado.fecha ? '✏️ Editar' : '+ Agregar fecha'}
                  </button>
                )}
              </div>
              {exitoRecordatorio && <div style={{ fontSize: 12, color: '#065f46', background: '#d1fae5', borderRadius: 6, padding: '4px 10px', marginBottom: 10 }}>{exitoRecordatorio}</div>}
              {editandoRecordatorio ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 12, color: '#856404', display: 'block', marginBottom: 4 }}>Próxima acción</label>
                    <input value={formProximoPaso} onChange={e => setFormProximoPaso(e.target.value)} placeholder="Ej: Llamar para confirmar reunión"
                      style={{ width: '100%', border: '1px solid #ffc107', borderRadius: 6, padding: '7px 10px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div>
                      <label style={{ fontSize: 12, color: '#856404', display: 'block', marginBottom: 4 }}>Fecha</label>
                      <input type="date" value={formFecha} onChange={e => setFormFecha(e.target.value)}
                        style={{ width: '100%', border: '1px solid #ffc107', borderRadius: 6, padding: '7px 10px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, color: '#856404', display: 'block', marginBottom: 4 }}>Hora</label>
                      <input type="time" value={formHora} onChange={e => setFormHora(e.target.value)}
                        style={{ width: '100%', border: '1px solid #ffc107', borderRadius: 6, padding: '7px 10px', fontSize: 13, outline: 'none', background: '#fffdf0', color: '#856404', boxSizing: 'border-box' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button onClick={() => setEditandoRecordatorio(false)}
                      style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', background: '#fff', fontSize: 12, color: '#555' }}>Cancelar</button>
                    <button onClick={guardarRecordatorio} disabled={guardandoRecordatorio || !formProximoPaso || !formFecha}
                      style={{ background: '#856404', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 600, opacity: (!formProximoPaso || !formFecha) ? 0.6 : 1 }}>
                      {guardandoRecordatorio ? 'Guardando...' : 'Guardar'}
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: 13, color: '#664d03' }}>
                  {seleccionado.fecha ? `Seguimiento: ${seleccionado.fecha} a las ${seleccionado.horaRecordatorio || '09:00'}` : 'Sin fecha — haz clic en "+ Agregar fecha"'}
                </div>
              )}
            </div>

            <Bitacora leadId={seleccionado.id} tipo="proximoPaso" color={color} usuario={usuario} titulo="BITÁCORA DE PRÓXIMOS PASOS" placeholder="Ej: En proceso de negociación, agendar reunión con clientes..." />

            <div style={{ background: '#f8f9fa', borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, color: '#888', fontWeight: 600, marginBottom: 10 }}>
                ESTADOS DE OPORTUNIDAD
                {guardandoEtiqueta && <span style={{ fontWeight: 400, color: '#aaa', marginLeft: 8 }}>guardando...</span>}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {ETIQUETAS_OPORTUNIDAD.map((etq, i) => {
                  const activa = seleccionado?.etiquetas?.includes(etq.label)
                  return (
                    <button key={i} onClick={() => toggleEtiqueta(seleccionado!, etq.label)}
                      style={{ border: `1px solid ${etq.color}`, borderRadius: 20, padding: '4px 10px', fontSize: 11, cursor: 'pointer', background: activa ? etq.color : '#fff', color: activa ? '#fff' : etq.color, fontWeight: activa ? 600 : 400 }}>
                      {activa ? '✓ ' : ''}{etq.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Historial real del sistema */}
            <div style={{ background: '#f8f9fa', borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 11, color: '#888', fontWeight: 600, marginBottom: 10 }}>HISTORIAL DEL SISTEMA</div>
              {loadingHistorial ? (
                <div style={{ fontSize: 12, color: '#aaa', textAlign: 'center', padding: 12 }}>Cargando historial...</div>
              ) : historial.length === 0 ? (
                <div style={{ fontSize: 12, color: '#ccc', textAlign: 'center', padding: 12 }}>Sin cambios registrados aún</div>
              ) : (
                historial.map((h, i) => (
                  <div key={h.id} style={{ display: 'flex', gap: 10, paddingBottom: 10, marginBottom: 10, borderBottom: i < historial.length - 1 ? '1px solid #e8e8e8' : 'none' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, marginTop: 4, flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: '#333', fontWeight: 500 }}>
                        {h.campo}
                        {h.valorAntes && h.valorDespues && (
                          <span style={{ fontWeight: 400, color: '#888' }}>
                            {' '}— {h.valorAntes} → <span style={{ color }}>{h.valorDespues}</span>
                          </span>
                        )}
                        {!h.valorAntes && h.valorDespues && (
                          <span style={{ fontWeight: 400, color: '#888' }}>
                            : <span style={{ color }}>{h.valorDespues}</span>
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>
                        {new Date(h.createdAt).toLocaleDateString('es-CL')} · {new Date(h.createdAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                        {h.autorNombre && ` · ${h.autorNombre}`}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  ) : null

  return (
    <div style={{ display: 'flex', gap: isMobile ? 0 : isTablet ? 16 : 20, position: 'relative' }}>
      {(!isMobile || !mostrarDetalle) && (
        <div style={{ width: isMobile ? '100%' : isTablet ? 240 : 280, display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: '#1a1a2e', marginBottom: 4 }}>Leads activos</div>
          <input value={busqueda} onChange={e => { setBusqueda(e.target.value); setPagina(1) }}
            placeholder="Buscar empresa o contacto..."
            style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none' }} />
          <div style={{ fontSize: 11, color: '#aaa' }}>
            {leadsFiltrados.length} resultado{leadsFiltrados.length !== 1 ? 's' : ''}
            {busqueda && ` para "${busqueda}"`}
          </div>
          {leadsPagina.map(l => (
            <div key={l.id} onClick={() => {
              setSeleccionado(l)
              setTab('info')
              setEditando(false)
              setEditandoRecordatorio(false)
              fetchHistorial(l.id)
              if (isMobile) setMostrarDetalle(true)
            }}
              style={{ background: seleccionado?.id === l.id ? color + '11' : '#fff', borderRadius: 10, padding: isMobile ? 12 : 14, cursor: 'pointer', border: `1px solid ${seleccionado?.id === l.id ? color : '#e8e8e8'}` }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#1a1a2e' }}>{l.empresa}</div>
              <div style={{ fontSize: 11, color: '#888', margin: '2px 0' }}>{l.contacto}</div>
              {l.etiquetas && l.etiquetas.length > 0 && (
                <div style={{ display: 'flex', gap: 2, marginTop: 4 }}>
                  {l.etiquetas.slice(0, 6).map((etq, i) => {
                    const cfg = ETIQUETAS_OPORTUNIDAD.find(e => e.label === etq)
                    return <div key={i} style={{ height: 4, width: 14, background: cfg?.color || '#ccc', borderRadius: 2 }} title={etq} />
                  })}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <span style={{ fontSize: 10, color: colores[l.estado] || color, background: (colores[l.estado] || color) + '22', borderRadius: 20, padding: '1px 8px' }}>{l.estado}</span>
                {l.fecha && <span style={{ fontSize: 10, color: '#aaa' }}>{l.fecha}</span>}
              </div>
              {isMobile && <div style={{ fontSize: 11, color: color, marginTop: 4, textAlign: 'right' }}>Ver detalle →</div>}
            </div>
          ))}
          {totalPaginas > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, paddingTop: 8, borderTop: '1px solid #f0f0f0' }}>
              <button onClick={() => setPagina(p => Math.max(1, p - 1))} disabled={pagina === 1}
                style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '4px 10px', cursor: pagina === 1 ? 'not-allowed' : 'pointer', background: '#fff', fontSize: 12, color: pagina === 1 ? '#ccc' : '#555' }}>← Ant</button>
              <span style={{ fontSize: 12, color: '#888' }}>{pagina} / {totalPaginas}</span>
              <button onClick={() => setPagina(p => Math.min(totalPaginas, p + 1))} disabled={pagina === totalPaginas}
                style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '4px 10px', cursor: pagina === totalPaginas ? 'not-allowed' : 'pointer', background: '#fff', fontSize: 12, color: pagina === totalPaginas ? '#ccc' : '#555' }}>Sig →</button>
            </div>
          )}
        </div>
      )}

      {isMobile ? (
        mostrarDetalle && (
          <div style={{ position: 'fixed', inset: 0, background: '#fff', zIndex: 20, overflowY: 'auto' }}>
            <PanelDetalle />
          </div>
        )
      ) : (
        <PanelDetalle />
      )}
    </div>
  )
}