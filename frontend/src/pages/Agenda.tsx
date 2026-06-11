import { useState, useEffect } from 'react'

interface Compromiso {
  id: string
  empresa: string
  entidad: string
  contacto: string
  accion: string
  fecha: string
  fechaObj: Date
  horaRecordatorio: string
  estado: 'pendiente' | 'hoy' | 'vencido' | 'completado' | 'sin-fecha'
  color: string
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const HORAS_TABLERO = Array.from({ length: 17 }, (_, i) => i + 6)

const estadoConfig = {
  hoy: { label: 'Hoy', bg: '#fff3cd', color: '#856404', border: '#ffc107' },
  pendiente: { label: 'Pendiente', bg: '#e8f4fd', color: '#0c447c', border: '#0d6efd' },
  vencido: { label: 'Vencido', bg: '#fff5f5', color: '#791f1f', border: '#dc3545' },
  completado: { label: 'Completado', bg: '#d1fae5', color: '#065f46', border: '#10b981' },
  'sin-fecha': { label: 'Sin fecha', bg: '#f0f0f0', color: '#555', border: '#aaa' },
}

const colorPorEntidad: Record<string, string> = {
  empresa1: '#0d6efd',
  empresa2: '#6f42c1',
  empresa3: '#198754',
  empresa4: '#fd7e14',
  empresa5: '#dc3545',
  empresa6: '#20c997',
}

interface Props {
  onEntrar: () => void
  entidadesFiltro: string[]
}

const API = import.meta.env.VITE_API_URL

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth })
  useEffect(() => {
    const handler = () => setSize({ width: window.innerWidth })
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  return size
}

export default function Agenda({ onEntrar, entidadesFiltro }: Props) {
  const { width } = useWindowSize()
  const isMobile = width < 768
  const isTablet = width < 1024

  const [compromisos, setCompromisos] = useState<Compromiso[]>([])
  const [vista, setVista] = useState<'lista' | 'calendario' | 'tablero'>('lista')
  const [filtroEntidad, setFiltroEntidad] = useState<string>('todas')
  const [mes, setMes] = useState(new Date().getMonth())
  const [anio] = useState(new Date().getFullYear())
  const [diaTablero, setDiaTablero] = useState(() => {
    const hoy = new Date()
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
  })
  const [detalleId, setDetalleId] = useState<string | null>(null)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [nuevaFecha, setNuevaFecha] = useState('')
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([
    { role: 'ai', text: '¡Hola! Soy tu asistente. Puedes preguntarme: ¿qué compromisos tengo hoy?, ¿cuál es el más urgente?, o lo que necesites.' }
  ])
  const [input, setInput] = useState('')
  const [loadingAI, setLoadingAI] = useState(false)
  const [mostrarIA, setMostrarIA] = useState(false)
  const [mostrarFormRecordatorio, setMostrarFormRecordatorio] = useState(false)
  const [recordatorioId, setRecordatorioId] = useState<string | null>(null)
  const [formAccion, setFormAccion] = useState('')
  const [formFecha, setFormFecha] = useState('')
  const [guardandoRecordatorio, setGuardandoRecordatorio] = useState(false)

  useEffect(() => { fetchCompromisosReales() }, [])

const fetchCompromisosReales = async () => {
  try {
    const urls = entidadesFiltro.length > 0
      ? entidadesFiltro.map(e => `${API}/api/leads?entidadId=${e}`)
      : [`${API}/api/leads`]

    const responses = await Promise.all(urls.map(url => fetch(url)))
    const results = await Promise.all(responses.map(r => r.json()))
    const leads = results.flat()

    const hoy = new Date()
    hoy.setHours(0, 0, 0, 0)
    const nuevos: Compromiso[] = leads
      .filter((l: any) => l.proximoPaso || l.fecha)
      .map((l: any) => {
        let fechaObj: Date = new Date()
        let estado: 'pendiente' | 'hoy' | 'vencido' | 'sin-fecha' = 'sin-fecha'
        if (l.fecha) {
          if (l.fecha.includes('/')) {
            const [d, m, y] = l.fecha.split('/').map(Number)
            fechaObj = new Date(y, m - 1, d)
          } else if (l.fecha.includes('-')) {
            const [y, m, d] = l.fecha.split('-').map(Number)
            fechaObj = new Date(y, m - 1, d)
          } else {
            fechaObj = new Date(l.fecha)
          }
          const diff = fechaObj.getTime() - hoy.getTime()
          if (diff < 0) estado = 'vencido'
          else if (diff < 86400000) estado = 'hoy'
          else estado = 'pendiente'
        }
        return {
          id: l.id, empresa: l.empresa, entidad: l.entidadId, contacto: l.contacto,
          accion: l.proximoPaso || 'Sin acción definida',
          fecha: l.fecha || 'Sin fecha', fechaObj,
          horaRecordatorio: l.horaRecordatorio || '09:00',
          estado, color: colorPorEntidad[l.entidadId] || '#888',
        }
      })
    setCompromisos(nuevos)
  } catch (e) { console.error('Error cargando compromisos:', e) }
}

  const guardarRecordatorio = async () => {
    if (!recordatorioId) return
    setGuardandoRecordatorio(true)
    try {
      await fetch(`${API}/api/leads/${recordatorioId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proximoPaso: formAccion, fecha: formFecha })
      })
      setMostrarFormRecordatorio(false)
      setFormAccion(''); setFormFecha(''); setRecordatorioId(null)
      fetchCompromisosReales()
    } catch (e) { console.error(e) }
    setGuardandoRecordatorio(false)
  }

  const entidades = ['todas', ...Array.from(new Set(compromisos.map(c => c.entidad)))]

  const compromisosFiltrados = compromisos.filter(c =>
    (filtroEntidad === 'todas' || c.entidad === filtroEntidad) &&
    (entidadesFiltro.length === 0 || entidadesFiltro.includes(c.entidad)) &&
    c.estado !== 'completado'
  ).sort((a, b) => {
    if (a.estado === 'sin-fecha') return 1
    if (b.estado === 'sin-fecha') return -1
    return a.fechaObj.getTime() - b.fechaObj.getTime()
  })

  const completados = compromisos.filter(c => c.estado === 'completado')

  const marcarCompletado = (id: string) => {
    setCompromisos(prev => prev.map(c => c.id === id ? { ...c, estado: 'completado' } : c))
    setDetalleId(null)
  }

  const cambiarFecha = async (id: string) => {
    if (!nuevaFecha) return
    const [anioN, mesN, diaN] = nuevaFecha.split('-').map(Number)
    const fechaFormateada = `${anioN}-${String(mesN).padStart(2, '0')}-${String(diaN).padStart(2, '0')}`
    try {
      await fetch(`${API}/api/leads/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fecha: fechaFormateada })
      })
      setCompromisos(prev => prev.map(c => c.id === id ? { ...c, fecha: fechaFormateada, fechaObj: new Date(anioN, mesN - 1, diaN) } : c))
    } catch (e) { console.error(e) }
    setEditandoId(null)
    setNuevaFecha('')
    fetchCompromisosReales()
  }

  const sendMessage = async () => {
    if (!input.trim()) return
    const userMsg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: userMsg }])
    setLoadingAI(true)
    const resumen = compromisos.filter(c => c.estado !== 'completado')
      .map(c => `- ${c.empresa} (${c.entidad}): ${c.accion} — ${c.fecha} ${c.horaRecordatorio} [${c.estado}]`)
      .join('\n')
    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, entidad: 'Agenda global', tipo: 'agenda', contexto: `Compromisos actuales:\n${resumen}` })
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'ai', text: data.response }])
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: 'Error al conectar con el asistente.' }])
    }
    setLoadingAI(false)
  }

  const [anioT, mesT, diaT] = diaTablero.split('-').map(Number)
  const compromisosTablero = compromisosFiltrados.filter(c => {
    if (c.estado === 'sin-fecha') return false
    return c.fechaObj.getFullYear() === anioT && c.fechaObj.getMonth() === mesT - 1 && c.fechaObj.getDate() === diaT
  })

  const getCompromisosHora = (hora: number) =>
    compromisosTablero.filter(c => {
      const [h] = c.horaRecordatorio.split(':').map(Number)
      return h === hora
    })

  const primerDia = new Date(anio, mes, 1).getDay()
  const diasEnMes = new Date(anio, mes + 1, 0).getDate()
  const celdas = Array.from({ length: primerDia + diasEnMes }, (_, i) => i < primerDia ? null : i - primerDia + 1)
  const compromisosDelDia = (dia: number) =>
    compromisosFiltrados.filter(c => c.fechaObj.getDate() === dia && c.fechaObj.getMonth() === mes)

  const detalle = compromisos.find(c => c.id === detalleId)

  const navegarDiaTablero = (delta: number) => {
    const d = new Date(anioT, mesT - 1, diaT + delta)
    setDiaTablero(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
  }

  const nombreDiaTablero = () => {
    const d = new Date(anioT, mesT - 1, diaT)
    const hoy = new Date()
    const esHoy = d.toDateString() === hoy.toDateString()
    return `${esHoy ? 'Hoy — ' : ''}${DIAS_SEMANA[d.getDay()]} ${diaT} de ${MESES[mesT - 1]}`
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f0f2f5', fontFamily: 'sans-serif' }}>

      {/* Header */}
      <div style={{ background: '#1a1a2e', padding: isMobile ? '12px 16px' : '14px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: '#fff', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#1a1a2e', fontSize: 14, flexShrink: 0 }}>C</div>
          <div>
            <div style={{ color: '#fff', fontWeight: 700, fontSize: isMobile ? 14 : 16 }}>Agenda global</div>
            {!isMobile && <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>Todos los compromisos</div>}
          </div>
        </div>

        {/* Desktop nav */}
        {!isMobile && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <select value={filtroEntidad} onChange={e => setFiltroEntidad(e.target.value)}
              style={{ border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '6px 10px', fontSize: 12, background: 'rgba(255,255,255,0.1)', color: '#fff', outline: 'none', cursor: 'pointer' }}>
              {entidades.map(e => <option key={e} value={e} style={{ color: '#333', background: '#fff' }}>{e === 'todas' ? 'Todas las empresas' : e}</option>)}
            </select>
            <button onClick={() => setMostrarIA(!mostrarIA)}
              style={{ background: mostrarIA ? '#fff' : 'rgba(255,255,255,0.15)', color: mostrarIA ? '#1a1a2e' : '#fff', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>
              ✦ {isTablet ? 'IA' : 'Asistente IA'}
            </button>
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.1)', borderRadius: 8, overflow: 'hidden' }}>
              {(['lista', 'calendario', 'tablero'] as const).map(v => (
                <button key={v} onClick={() => setVista(v)}
                  style={{ padding: '6px 12px', border: 'none', cursor: 'pointer', fontSize: 12, background: vista === v ? '#fff' : 'transparent', color: vista === v ? '#1a1a2e' : '#fff', fontWeight: vista === v ? 600 : 400 }}>
                  {v === 'lista' ? 'Lista' : v === 'calendario' ? 'Cal.' : 'Tablero'}
                </button>
              ))}
            </div>
            <button onClick={onEntrar}
              style={{ background: '#fff', color: '#1a1a2e', border: 'none', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
              Ir al CRM →
            </button>
          </div>
        )}

        {/* Mobile: botones compactos */}
        {isMobile && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.1)', borderRadius: 8, overflow: 'hidden' }}>
              {(['lista', 'calendario', 'tablero'] as const).map(v => (
                <button key={v} onClick={() => setVista(v)}
                  style={{ padding: '6px 10px', border: 'none', cursor: 'pointer', fontSize: 11, background: vista === v ? '#fff' : 'transparent', color: vista === v ? '#1a1a2e' : '#fff', fontWeight: vista === v ? 600 : 400 }}>
                  {v === 'lista' ? '≡' : v === 'calendario' ? '📅' : '⏱'}
                </button>
              ))}
            </div>
            <button onClick={onEntrar}
              style={{ background: '#fff', color: '#1a1a2e', border: 'none', borderRadius: 8, padding: '6px 10px', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
              CRM →
            </button>
          </div>
        )}
      </div>

      {/* Filtros móvil */}
      {isMobile && (
        <div style={{ background: '#1a1a2e', padding: '0 16px 12px', display: 'flex', gap: 8, overflowX: 'auto' }}>
          <select value={filtroEntidad} onChange={e => setFiltroEntidad(e.target.value)}
            style={{ border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8, padding: '5px 10px', fontSize: 12, background: 'rgba(255,255,255,0.1)', color: '#fff', outline: 'none', flexShrink: 0 }}>
            {entidades.map(e => <option key={e} value={e} style={{ color: '#333', background: '#fff' }}>{e === 'todas' ? 'Todas' : e}</option>)}
          </select>
          <button onClick={() => setMostrarIA(!mostrarIA)}
            style={{ background: mostrarIA ? '#fff' : 'rgba(255,255,255,0.15)', color: mostrarIA ? '#1a1a2e' : '#fff', border: 'none', borderRadius: 8, padding: '5px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 500, flexShrink: 0 }}>
            ✦ IA
          </button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 0 }}>
        <div style={{ flex: 1, padding: isMobile ? '12px' : 24, display: 'flex', flexDirection: 'column', gap: isMobile ? 12 : 20 }}>

          {/* Estadísticas */}
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(3, 1fr)' : isTablet ? 'repeat(3, 1fr)' : 'repeat(5, 1fr)', gap: isMobile ? 8 : 12 }}>
            {[
              { label: 'Hoy', valor: compromisos.filter(c => c.estado === 'hoy').length, color: '#856404', bg: '#fff3cd' },
              { label: 'Pendientes', valor: compromisos.filter(c => c.estado === 'pendiente').length, color: '#0c447c', bg: '#e8f4fd' },
              { label: 'Vencidos', valor: compromisos.filter(c => c.estado === 'vencido').length, color: '#791f1f', bg: '#fff5f5' },
              { label: 'Sin fecha', valor: compromisos.filter(c => c.estado === 'sin-fecha').length, color: '#555', bg: '#f0f0f0' },
              { label: 'Completados', valor: completados.length, color: '#065f46', bg: '#d1fae5' },
            ].map((k, i) => (
              <div key={i} style={{ background: k.bg, borderRadius: 10, padding: isMobile ? '10px 12px' : '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: isMobile ? 10 : 12, color: k.color, fontWeight: 500 }}>{k.label}</div>
                <div style={{ fontSize: isMobile ? 20 : 26, fontWeight: 700, color: k.color }}>{k.valor}</div>
              </div>
            ))}
          </div>

          {/* VISTA LISTA */}
          {vista === 'lista' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {compromisosFiltrados.length === 0 && (
                <div style={{ background: '#fff', borderRadius: 10, padding: 40, textAlign: 'center', color: '#aaa', fontSize: 13 }}>
                  No hay compromisos pendientes
                </div>
              )}
              {compromisosFiltrados.map(c => (
                <div key={c.id}
                  style={{ background: '#fff', borderRadius: 10, padding: isMobile ? '12px' : '14px 20px', boxShadow: '0 1px 6px rgba(0,0,0,0.06)', display: 'flex', alignItems: isMobile ? 'flex-start' : 'center', gap: 12, borderLeft: `4px solid ${c.color}`, flexDirection: isMobile ? 'column' : 'row' }}>

                  {/* Fecha + contenido */}
                  <div style={{ display: 'flex', gap: 12, flex: 1, minWidth: 0, cursor: 'pointer', width: '100%' }} onClick={() => setDetalleId(c.id)}>
                    <div style={{ width: 44, height: 44, background: c.color + '15', borderRadius: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {c.estado === 'sin-fecha' ? (
                        <div style={{ fontSize: 18, color: '#aaa' }}>📅</div>
                      ) : (
                        <>
                          <div style={{ fontSize: 16, fontWeight: 700, color: c.color, lineHeight: 1 }}>{c.fechaObj.getDate()}</div>
                          <div style={{ fontSize: 9, color: c.color }}>{MESES[c.fechaObj.getMonth()].slice(0, 3)}</div>
                        </>
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: isMobile ? 13 : 14, color: '#1a1a2e' }}>{c.empresa}</div>
                      <div style={{ fontSize: 11, color: '#888', marginTop: 1 }}>{c.contacto} · <span style={{ color: c.color }}>{c.entidad}</span></div>
                      <div style={{ fontSize: 12, color: '#444', marginTop: 3 }}>{c.accion}</div>
                      {c.fecha !== 'Sin fecha' && <div style={{ fontSize: 10, color: '#aaa', marginTop: 2 }}>🕐 {c.horaRecordatorio}</div>}
                    </div>
                  </div>

                  {/* Acciones */}
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', flexShrink: 0, width: isMobile ? '100%' : 'auto', justifyContent: isMobile ? 'flex-end' : 'flex-end' }}>
                    <span style={{ fontSize: 10, background: estadoConfig[c.estado].bg, color: estadoConfig[c.estado].color, borderRadius: 20, padding: '2px 8px', fontWeight: 500 }}>
                      {estadoConfig[c.estado].label}
                    </span>
                    {c.estado === 'sin-fecha' ? (
                      <button onClick={() => { setRecordatorioId(c.id); setFormAccion(c.accion !== 'Sin acción definida' ? c.accion : ''); setMostrarFormRecordatorio(true) }}
                        style={{ background: '#f0f9ff', color: '#0c447c', border: '1px solid #0d6efd', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', fontSize: 11, fontWeight: 500 }}>
                        + Fecha
                      </button>
                    ) : editandoId === c.id ? (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        <input type="date" value={nuevaFecha} onChange={e => setNuevaFecha(e.target.value)}
                          style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '4px 6px', fontSize: 11, outline: 'none' }} />
                        <button onClick={() => cambiarFecha(c.id)}
                          style={{ background: '#198754', color: '#fff', border: 'none', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', fontSize: 11 }}>✓</button>
                        <button onClick={() => setEditandoId(null)}
                          style={{ background: '#f0f0f0', color: '#666', border: 'none', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', fontSize: 11 }}>✕</button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button onClick={() => { setEditandoId(c.id); setNuevaFecha('') }}
                          style={{ background: '#f0f0f0', color: '#555', border: 'none', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', fontSize: 11 }}>
                          {isMobile ? '📅' : 'Cambiar fecha'}
                        </button>
                        <button onClick={() => marcarCompletado(c.id)}
                          style={{ background: '#d1fae5', color: '#065f46', border: 'none', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', fontSize: 11, fontWeight: 500 }}>
                          ✓
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {completados.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 11, color: '#aaa', fontWeight: 600, marginBottom: 8, paddingLeft: 4 }}>COMPLETADOS ({completados.length})</div>
                  {completados.map(c => (
                    <div key={c.id} style={{ background: '#f8f9fa', borderRadius: 10, padding: '10px 14px', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 12, opacity: 0.7, borderLeft: '4px solid #10b981' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500, fontSize: 13, color: '#666', textDecoration: 'line-through' }}>{c.empresa} — {c.accion}</div>
                        <div style={{ fontSize: 11, color: '#aaa' }}>{c.contacto} · {c.fecha}</div>
                      </div>
                      <span style={{ fontSize: 10, background: '#d1fae5', color: '#065f46', borderRadius: 20, padding: '2px 8px' }}>✓</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VISTA CALENDARIO */}
          {vista === 'calendario' && (
            <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 14 : 24, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <button onClick={() => setMes(m => Math.max(0, m - 1))}
                  style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', background: '#fff', fontSize: 16 }}>‹</button>
                <h3 style={{ margin: 0, fontWeight: 600, color: '#1a1a2e', fontSize: isMobile ? 15 : 18 }}>{MESES[mes]} {anio}</h3>
                <button onClick={() => setMes(m => Math.min(11, m + 1))}
                  style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', background: '#fff', fontSize: 16 }}>›</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: isMobile ? 2 : 4, marginBottom: 6 }}>
                {DIAS_SEMANA.map(d => (
                  <div key={d} style={{ textAlign: 'center', fontSize: isMobile ? 10 : 12, fontWeight: 600, color: '#888', padding: '4px 0' }}>{isMobile ? d.slice(0, 1) : d}</div>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: isMobile ? 2 : 4 }}>
                {celdas.map((dia, i) => {
                  if (!dia) return <div key={i} />
                  const events = compromisosDelDia(dia)
                  const hoy = new Date()
                  const esHoy = dia === hoy.getDate() && mes === hoy.getMonth()
                  return (
                    <div key={i}
                      onClick={() => {
                        const d = new Date(anio, mes, dia)
                        const str = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
                        setDiaTablero(str)
                        setVista('tablero')
                      }}
                      style={{ minHeight: isMobile ? 44 : 72, background: esHoy ? '#1a1a2e' : '#fafafa', borderRadius: 6, padding: isMobile ? 4 : 6, border: `1px solid ${esHoy ? '#1a1a2e' : '#f0f0f0'}`, cursor: 'pointer' }}>
                      <div style={{ fontSize: isMobile ? 10 : 12, fontWeight: esHoy ? 700 : 400, color: esHoy ? '#fff' : '#444', marginBottom: 2 }}>{dia}</div>
                      {!isMobile && events.slice(0, 2).map(ev => (
                        <div key={ev.id} onClick={e => { e.stopPropagation(); setDetalleId(ev.id) }}
                          style={{ background: ev.color, color: '#fff', borderRadius: 4, padding: '2px 4px', fontSize: 9, marginBottom: 2, cursor: 'pointer', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ev.horaRecordatorio} {ev.empresa}
                        </div>
                      ))}
                      {isMobile && events.length > 0 && (
                        <div style={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                          {events.slice(0, 3).map(ev => (
                            <div key={ev.id} style={{ width: 6, height: 6, borderRadius: '50%', background: ev.color, flexShrink: 0 }} />
                          ))}
                        </div>
                      )}
                      {!isMobile && events.length > 2 && <div style={{ fontSize: 9, color: '#888' }}>+{events.length - 2}</div>}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* VISTA TABLERO DIARIO */}
          {vista === 'tablero' && (
            <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
              <div style={{ padding: isMobile ? '12px' : '16px 24px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button onClick={() => navegarDiaTablero(-1)}
                    style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '5px 10px', cursor: 'pointer', background: '#fff', fontSize: 14 }}>‹</button>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: isMobile ? 13 : 15, color: '#1a1a2e' }}>{nombreDiaTablero()}</div>
                    <div style={{ fontSize: 11, color: '#888' }}>{compromisosTablero.length} compromiso{compromisosTablero.length !== 1 ? 's' : ''}</div>
                  </div>
                  <button onClick={() => navegarDiaTablero(1)}
                    style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '5px 10px', cursor: 'pointer', background: '#fff', fontSize: 14 }}>›</button>
                </div>
                <input type="date" value={diaTablero} onChange={e => setDiaTablero(e.target.value)}
                  style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '5px 10px', fontSize: 12, outline: 'none', cursor: 'pointer' }} />
              </div>

              <div style={{ overflowY: 'auto', maxHeight: isMobile ? 'calc(100vh - 300px)' : 'calc(100vh - 260px)' }}>
                {HORAS_TABLERO.map(hora => {
                  const items = getCompromisosHora(hora)
                  const horaLabel = hora < 12 ? `${hora} AM` : hora === 12 ? '12 PM' : `${hora - 12} PM`
                  const horaActual = new Date().getHours()
                  const esAhora = hora === horaActual && diaTablero === (() => {
                    const hoy = new Date()
                    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
                  })()

                  return (
                    <div key={hora} style={{ display: 'flex', borderBottom: '1px solid #f5f5f5', minHeight: items.length > 0 ? 'auto' : isMobile ? 40 : 52 }}>
                      <div style={{ width: isMobile ? 52 : 72, padding: isMobile ? '10px 8px' : '14px 12px', flexShrink: 0, borderRight: '1px solid #f0f0f0', display: 'flex', alignItems: 'flex-start' }}>
                        <span style={{ fontSize: isMobile ? 10 : 12, color: esAhora ? '#dc3545' : '#aaa', fontWeight: esAhora ? 700 : 400 }}>{horaLabel}</span>
                      </div>
                      <div style={{ flex: 1, padding: items.length > 0 ? (isMobile ? '6px 10px' : '8px 16px') : '0', display: 'flex', flexDirection: 'column', gap: 6, position: 'relative' }}>
                        {esAhora && <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: '#dc3545', zIndex: 1 }} />}
                        {items.length === 0 ? (
                          <div style={{ height: isMobile ? 40 : 52 }} />
                        ) : (
                          items.map(c => (
                            <div key={c.id} onClick={() => setDetalleId(c.id)}
                              style={{ background: c.color + '12', border: `1px solid ${c.color}40`, borderLeft: `4px solid ${c.color}`, borderRadius: 8, padding: isMobile ? '8px 10px' : '10px 14px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? 8 : 0 }}>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, flexWrap: 'wrap' }}>
                                  <span style={{ fontSize: 11, fontWeight: 700, color: c.color }}>{c.horaRecordatorio}</span>
                                  <span style={{ fontSize: isMobile ? 12 : 13, fontWeight: 600, color: '#1a1a2e' }}>{c.empresa}</span>
                                  <span style={{ fontSize: 10, background: c.color + '20', color: c.color, borderRadius: 10, padding: '1px 6px' }}>{c.entidad}</span>
                                </div>
                                <div style={{ fontSize: 11, color: '#666' }}>{c.contacto}</div>
                                <div style={{ fontSize: isMobile ? 12 : 13, color: '#444', marginTop: 3 }}>{c.accion}</div>
                              </div>
                              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0, marginLeft: isMobile ? 0 : 12 }}>
                                <span style={{ fontSize: 10, background: estadoConfig[c.estado].bg, color: estadoConfig[c.estado].color, borderRadius: 20, padding: '2px 8px', fontWeight: 500, whiteSpace: 'nowrap' }}>
                                  {estadoConfig[c.estado].label}
                                </span>
                                <button onClick={e => { e.stopPropagation(); marcarCompletado(c.id) }}
                                  style={{ background: '#d1fae5', color: '#065f46', border: 'none', borderRadius: 6, padding: '4px 8px', cursor: 'pointer', fontSize: 11, fontWeight: 500 }}>
                                  ✓
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* PIPELINE */}
          {!isMobile && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <h3 style={{ margin: 0, fontWeight: 600, color: '#1a1a2e', fontSize: 15 }}>Pipeline de compromisos</h3>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {entidades.map(e => (
                    <button key={e} onClick={() => setFiltroEntidad(e)}
                      style={{ border: `1px solid ${filtroEntidad === e ? '#1a1a2e' : '#e8e8e8'}`, borderRadius: 20, padding: '3px 12px', fontSize: 11, cursor: 'pointer', background: filtroEntidad === e ? '#1a1a2e' : '#fff', color: filtroEntidad === e ? '#fff' : '#555' }}>
                      {e === 'todas' ? 'Todas' : e}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 8 }}>
                {(['hoy', 'pendiente', 'vencido', 'sin-fecha'] as const).map(estado => {
                  const items = compromisosFiltrados.filter(c => c.estado === estado)
                  const cfg = estadoConfig[estado]
                  return (
                    <div key={estado} style={{ minWidth: isTablet ? 220 : 260, flex: '0 0 auto' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: cfg.color, background: cfg.bg, borderRadius: 20, padding: '3px 10px' }}>{cfg.label}</span>
                        <span style={{ fontSize: 11, color: '#888' }}>{items.length}</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {items.length === 0 && (
                          <div style={{ background: '#f8f9fa', borderRadius: 10, padding: 16, textAlign: 'center', color: '#aaa', fontSize: 12 }}>Sin compromisos</div>
                        )}
                        {items.map(c => (
                          <div key={c.id} onClick={() => setDetalleId(c.id)}
                            style={{ background: '#fff', borderRadius: 10, padding: 12, cursor: 'pointer', borderLeft: `4px solid ${c.color}`, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                              <div style={{ fontWeight: 600, fontSize: 13, color: '#1a1a2e' }}>{c.empresa}</div>
                              <span style={{ fontSize: 10, background: c.color + '20', color: c.color, borderRadius: 10, padding: '1px 6px', flexShrink: 0 }}>{c.entidad}</span>
                            </div>
                            <div style={{ fontSize: 11, color: '#666', marginBottom: 4 }}>{c.contacto}</div>
                            <div style={{ fontSize: 12, color: '#444', marginBottom: 6, lineHeight: 1.4 }}>{c.accion}</div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: 10, color: '#aaa' }}>{c.fecha}{c.fecha !== 'Sin fecha' ? ` · ${c.horaRecordatorio}` : ''}</span>
                              {estado === 'sin-fecha' ? (
                                <button onClick={e => { e.stopPropagation(); setRecordatorioId(c.id); setFormAccion(c.accion !== 'Sin acción definida' ? c.accion : ''); setMostrarFormRecordatorio(true) }}
                                  style={{ background: '#f0f9ff', color: '#0c447c', border: '1px solid #0d6efd', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', fontSize: 10 }}>
                                  + Fecha
                                </button>
                              ) : (
                                <button onClick={e => { e.stopPropagation(); marcarCompletado(c.id) }}
                                  style={{ background: '#d1fae5', color: '#065f46', border: 'none', borderRadius: 6, padding: '3px 8px', cursor: 'pointer', fontSize: 10, fontWeight: 500 }}>
                                  ✓ Completar
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
                <div style={{ minWidth: isTablet ? 220 : 260, flex: '0 0 auto' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#065f46', background: '#d1fae5', borderRadius: 20, padding: '3px 10px' }}>Completados</span>
                    <span style={{ fontSize: 11, color: '#888' }}>{completados.length}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {completados.length === 0 && (
                      <div style={{ background: '#f8f9fa', borderRadius: 10, padding: 16, textAlign: 'center', color: '#aaa', fontSize: 12 }}>Sin completados</div>
                    )}
                    {completados.map(c => (
                      <div key={c.id} style={{ background: '#f8f9fa', borderRadius: 10, padding: 12, borderLeft: '4px solid #10b981', opacity: 0.7 }}>
                        <div style={{ fontWeight: 500, fontSize: 12, color: '#666', textDecoration: 'line-through', marginBottom: 2 }}>{c.empresa}</div>
                        <div style={{ fontSize: 11, color: '#888' }}>{c.accion}</div>
                        <div style={{ fontSize: 10, color: '#aaa', marginTop: 4 }}>{c.fecha} · {c.entidad}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Panel IA */}
        {mostrarIA && (
          <div style={{
            width: isMobile ? '100%' : 300,
            background: '#fff',
            borderLeft: isMobile ? 'none' : '1px solid #e8e8e8',
            display: 'flex',
            flexDirection: 'column',
            ...(isMobile ? {
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              height: '60vh',
              borderTop: '1px solid #e8e8e8',
              zIndex: 40,
              boxShadow: '0 -4px 16px rgba(0,0,0,0.12)',
            } : {
              height: '100vh',
              position: 'sticky',
              top: 0,
            })
          }}>
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: '#6f42c1', fontSize: 16 }}>✦</span>
                <span style={{ fontWeight: 600, fontSize: 13, color: '#1a1a2e' }}>Asistente IA</span>
              </div>
              {isMobile && (
                <button onClick={() => setMostrarIA(false)}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 18, color: '#aaa' }}>✕</button>
              )}
            </div>
            <div style={{ flex: 1, padding: 14, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {messages.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{ background: m.role === 'user' ? '#6f42c1' : '#f0f2f5', color: m.role === 'user' ? '#fff' : '#333', borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px', padding: '8px 12px', fontSize: 13, maxWidth: '88%', lineHeight: 1.5 }}>
                    {m.text}
                  </div>
                </div>
              ))}
              {loadingAI && (
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <div style={{ background: '#f0f2f5', borderRadius: '12px 12px 12px 2px', padding: '8px 12px', fontSize: 13, color: '#888' }}>Analizando...</div>
                </div>
              )}
            </div>
            <div style={{ padding: 12, borderTop: '1px solid #f0f0f0' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
                {['¿Qué tengo hoy?', '¿Cuál es más urgente?', '¿Qué lleva más días?'].map(q => (
                  <button key={q} onClick={() => setInput(q)}
                    style={{ background: '#f0f2f5', border: 'none', borderRadius: 20, padding: '3px 8px', fontSize: 10, cursor: 'pointer', color: '#555' }}>
                    {q}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={input} onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  placeholder="Escribe una consulta..."
                  style={{ flex: 1, border: '1px solid #e8e8e8', borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none' }} />
                <button onClick={sendMessage}
                  style={{ background: '#6f42c1', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>→</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal detalle */}
      {detalle && detalle.estado !== 'completado' && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: isMobile ? 'flex-end' : 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setDetalleId(null)}>
          <div onClick={e => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: isMobile ? '16px 16px 0 0' : 12, padding: isMobile ? '20px 16px' : 28, width: isMobile ? '100%' : 420, boxShadow: '0 8px 32px rgba(0,0,0,0.15)', maxHeight: isMobile ? '85vh' : 'auto', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <h4 style={{ margin: 0, fontWeight: 700, color: '#1a1a2e', fontSize: isMobile ? 15 : 17 }}>{detalle.empresa}</h4>
                <span style={{ fontSize: 11, color: detalle.color, background: detalle.color + '15', borderRadius: 20, padding: '2px 10px' }}>{detalle.entidad}</span>
              </div>
              <button onClick={() => setDetalleId(null)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 18, color: '#aaa' }}>✕</button>
            </div>
            {[
              ['Contacto', detalle.contacto],
              ['Acción', detalle.accion],
              ['Fecha', detalle.fecha],
              ['Hora', detalle.horaRecordatorio],
              ['Estado', estadoConfig[detalle.estado].label],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0', fontSize: 13 }}>
                <span style={{ color: '#888' }}>{k}</span>
                <span style={{ color: '#333', fontWeight: 500, textAlign: 'right', maxWidth: '60%' }}>{v}</span>
              </div>
            ))}
            <div style={{ marginTop: 14, background: '#fff3cd', borderRadius: 8, padding: 12, borderLeft: '3px solid #ffc107', marginBottom: 14 }}>
              <div style={{ fontSize: 10, color: '#856404', fontWeight: 600, marginBottom: 4 }}>RECORDATORIO</div>
              <div style={{ fontSize: 12, color: '#664d03' }}>
                {detalle.fecha !== 'Sin fecha'
                  ? `Seguimiento: ${detalle.fecha} a las ${detalle.horaRecordatorio}`
                  : 'Sin fecha definida'}
              </div>
            </div>
            {detalle.estado === 'sin-fecha' && (
              <button onClick={() => { setDetalleId(null); setRecordatorioId(detalle.id); setFormAccion(detalle.accion !== 'Sin acción definida' ? detalle.accion : ''); setMostrarFormRecordatorio(true) }}
                style={{ width: '100%', background: '#0d6efd', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 0', cursor: 'pointer', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
                + Agregar fecha
              </button>
            )}
            <button onClick={() => marcarCompletado(detalle.id)}
              style={{ width: '100%', background: '#198754', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 0', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
              ✓ Marcar como completado
            </button>
          </div>
        </div>
      )}

      {/* Modal agregar recordatorio */}
      {mostrarFormRecordatorio && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: isMobile ? 'flex-end' : 'center', justifyContent: 'center', zIndex: 1001 }}
          onClick={() => setMostrarFormRecordatorio(false)}>
          <div onClick={e => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: isMobile ? '16px 16px 0 0' : 12, padding: isMobile ? '20px 16px' : 28, width: isMobile ? '100%' : 420, boxShadow: '0 8px 32px rgba(0,0,0,0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h4 style={{ margin: 0, fontWeight: 700, color: '#1a1a2e' }}>Agregar recordatorio</h4>
              <button onClick={() => setMostrarFormRecordatorio(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 18, color: '#aaa' }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: '#444', display: 'block', marginBottom: 5 }}>Próxima acción</label>
                <input value={formAccion} onChange={e => setFormAccion(e.target.value)}
                  placeholder="Ej: Llamar para confirmar reunión"
                  style={{ width: '100%', border: '1px solid #e8e8e8', borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: '#444', display: 'block', marginBottom: 5 }}>Fecha de compromiso</label>
                <input type="date" value={formFecha} onChange={e => setFormFecha(e.target.value)}
                  style={{ width: '100%', border: '1px solid #e8e8e8', borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
              <button onClick={() => setMostrarFormRecordatorio(false)}
                style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '8px 16px', cursor: 'pointer', background: '#fff', fontSize: 13, color: '#555' }}>
                Cancelar
              </button>
              <button onClick={guardarRecordatorio} disabled={guardandoRecordatorio || !formAccion || !formFecha}
                style={{ background: '#198754', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', cursor: 'pointer', fontSize: 13, fontWeight: 600, opacity: (!formAccion || !formFecha) ? 0.6 : 1 }}>
                {guardandoRecordatorio ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}