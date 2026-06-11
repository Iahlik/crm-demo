import { useState, useEffect } from 'react'
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd'
import type { DropResult } from '@hello-pangea/dnd'

const EMBUDOS = {
  sal: {
    nombre: 'Estado de Leads',
    columnas: ['Lead', 'MQL', 'SQL', 'SAL', 'Evaluación de Opciones', 'Resolución de Dudas', 'Comité de Compras', 'Adjudicación']
  },
  pipeline: {
    nombre: 'Estado de la Cuenta',
    columnas: ['SAL', 'Reconocimiento de Necesidades', 'Evaluación de Opciones', 'Resolución de Dudas', 'Comité de Compras', 'Negociación', 'Forecast']
  }
}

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

const ORDENAR_POR = ['Fecha de creación', 'Monto (mayor a menor)', 'Monto (menor a mayor)', 'Empresa (A-Z)']

const coloresColumna: Record<string, string> = {
  'Lead': '#0d6efd', 'MQL': '#6f42c1', 'SQL': '#0dcaf0', 'SAL': '#198754',
  'Evaluación de Opciones': '#ffc107', 'Resolución de Dudas': '#fd7e14',
  'Comité de Compras': '#dc3545', 'Adjudicación': '#198754',
  'Reconocimiento de Necesidades': '#0dcaf0', 'Negociación': '#fd7e14', 'Forecast': '#198754',
}

interface Lead {
  id: string
  empresa: string
  contacto: string
  cargo?: string
  email?: string
  celular?: string
  canal?: string
  pais?: string
  producto?: string
  responsable?: string
  estado: string
  fecha?: string
  proximoPaso?: string
  comentarios?: string
  monto?: number
  montoSetup?: number
  montoMensual?: number
  entidadId: string
  embudo?: string
  etiquetas?: string[]
}

interface Props {
  color: string
  entidadId: string
  usuario: { email: string; role: string; name: string }
}

const API = import.meta.env.VITE_API_URL
const fmtMonto = (n: number) => '$' + Math.round(n).toLocaleString('es-CL')

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth })
  useEffect(() => {
    const handler = () => setSize({ width: window.innerWidth })
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  return size
}

export default function Kanban({ color, entidadId, usuario }: Props) {
  const { width } = useWindowSize()
  const isMobile = width < 768
  const isTablet = width < 1024

  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [embudo, setEmbudo] = useState<'sal' | 'pipeline'>('sal')
  const [ordenarPor, setOrdenarPor] = useState('Fecha de creación')
  const [detalle, setDetalle] = useState<Lead | null>(null)
  const [editandoDetalle, setEditandoDetalle] = useState(false)
  const [guardandoDetalle, setGuardandoDetalle] = useState(false)
  const [exitoDetalle, setExitoDetalle] = useState('')
  const [mostrarNuevoTrato, setMostrarNuevoTrato] = useState(false)
  const [formLeadId, setFormLeadId] = useState('')
  const [formEstado, setFormEstado] = useState(EMBUDOS.pipeline.columnas[0])
  const [guardando, setGuardando] = useState(false)
  const [columnaActivaMobile, setColumnaActivaMobile] = useState(0)

  useEffect(() => { fetchLeads() }, [entidadId])

  const fetchLeads = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/leads?entidadId=${entidadId}`)
      const data = await res.json()
      setLeads(data)
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  // Leads disponibles para asociar a trato (todos los de embudo sal)
  const leadsDisponibles = leads.filter(l => (l.embudo || 'sal') === 'sal')

  const abrirNuevoTrato = () => {
    setFormLeadId(leadsDisponibles.length > 0 ? leadsDisponibles[0].id : '')
    setFormEstado(EMBUDOS.pipeline.columnas[0])
    setMostrarNuevoTrato(true)
  }

  const crearTrato = async () => {
    if (!formLeadId) return
    setGuardando(true)
    try {
      await fetch(`${API}/api/leads/${formLeadId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          embudo: 'pipeline',
          estado: formEstado,
        })
      })
      setMostrarNuevoTrato(false)
      setFormLeadId('')
      fetchLeads()
    } catch (e) { console.error(e) }
    setGuardando(false)
  }

  const guardarDetalle = async () => {
    if (!detalle) return
    setGuardandoDetalle(true)
    try {
      const res = await fetch(`${API}/api/leads/${detalle.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(detalle)
      })
      const updated = await res.json()
      setLeads(prev => prev.map(l => l.id === updated.id ? updated : l))
      setDetalle(updated)
      setEditandoDetalle(false)
      setExitoDetalle('Cambios guardados')
      setTimeout(() => setExitoDetalle(''), 3000)
      await fetch(`${API}/api/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: usuario.email, accion: 'EDITAR_LEAD', detalle: `Editó lead: ${detalle.empresa}`, entidadId })
      })
    } catch (e) { console.error(e) }
    setGuardandoDetalle(false)
  }

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return
    const { draggableId, destination } = result
    setLeads(prev => prev.map(l => l.id === draggableId ? { ...l, estado: destination.droppableId } : l))
    try {
      await fetch(`${API}/api/leads/${draggableId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: destination.droppableId })
      })
    } catch (e) { console.error(e) }
  }

  const columnas = EMBUDOS[embudo].columnas
  const leadsEmbudo = leads.filter(l => (l.embudo || 'sal') === embudo)
  const leadsOrdenados = [...leadsEmbudo].sort((a, b) => {
    const montoA = (a.montoSetup || 0) + (a.montoMensual || 0) || (a.monto || 0)
    const montoB = (b.montoSetup || 0) + (b.montoMensual || 0) || (b.monto || 0)
    if (ordenarPor === 'Monto (mayor a menor)') return montoB - montoA
    if (ordenarPor === 'Monto (menor a mayor)') return montoA - montoB
    if (ordenarPor === 'Empresa (A-Z)') return a.empresa.localeCompare(b.empresa)
    return 0
  })

  // Lead seleccionado en el formulario
  const leadSeleccionado = leads.find(l => l.id === formLeadId)

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#aaa' }}>Cargando pipeline...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Fila superior */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <button onClick={abrirNuevoTrato}
          style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '9px 20px', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          + Nuevo trato
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, color: '#888' }}>{leadsEmbudo.length} tratos</span>
          <select value={embudo} onChange={e => setEmbudo(e.target.value as 'sal' | 'pipeline')}
            style={{ border: `1px solid ${color}`, borderRadius: 8, padding: '7px 14px', fontSize: 13, outline: 'none', background: '#fff', cursor: 'pointer', fontWeight: 500, color }}>
            {Object.entries(EMBUDOS).map(([k, v]) => <option key={k} value={k}>{isMobile ? (k === 'sal' ? 'Leads' : 'Cuenta') : v.nombre}</option>)}
          </select>
          {!isMobile && (
            <select value={ordenarPor} onChange={e => setOrdenarPor(e.target.value)}
              style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '7px 10px', fontSize: 12, outline: 'none', background: '#fff', cursor: 'pointer', color: '#555' }}>
              {ORDENAR_POR.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          )}
        </div>
      </div>

      {/* Selector de columna en móvil */}
      {isMobile && (
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
          {columnas.map((col, i) => {
            const count = leadsOrdenados.filter(l => l.estado === col).length
            const colColor = coloresColumna[col] || color
            return (
              <button key={col} onClick={() => setColumnaActivaMobile(i)}
                style={{ flexShrink: 0, border: `1px solid ${columnaActivaMobile === i ? colColor : '#e8e8e8'}`, borderRadius: 20, padding: '4px 12px', fontSize: 11, cursor: 'pointer', background: columnaActivaMobile === i ? colColor : '#fff', color: columnaActivaMobile === i ? '#fff' : '#555', fontWeight: columnaActivaMobile === i ? 600 : 400 }}>
                {col.split(' ')[0]} {count > 0 && `(${count})`}
              </button>
            )
          })}
        </div>
      )}

      {/* Kanban */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div style={{ display: 'flex', gap: 12, overflowX: isMobile ? 'hidden' : 'auto', paddingBottom: 8 }}>
          {columnas
            .filter((_, i) => isMobile ? i === columnaActivaMobile : true)
            .map(col => {
              const colLeads = leadsOrdenados.filter(l => l.estado === col)
              const colColor = coloresColumna[col] || color
              const totalMonto = colLeads.reduce((s, l) => {
                const m = (l.montoSetup || 0) + (l.montoMensual || 0) || (l.monto || 0)
                return s + m
              }, 0)
              return (
                <div key={col} style={{ minWidth: isMobile ? '100%' : isTablet ? 200 : 220, flex: isMobile ? '1' : '0 0 220px' }}>
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: colColor }}>{col}</span>
                      <span style={{ fontSize: 11, background: colColor + '22', color: colColor, borderRadius: 10, padding: '1px 8px' }}>{colLeads.length}</span>
                    </div>
                    {totalMonto > 0 && <div style={{ fontSize: 10, color: '#aaa' }}>${Math.round(totalMonto / 1000000 * 10) / 10}M</div>}
                  </div>
                  <Droppable droppableId={col}>
                    {(provided, snapshot) => (
                      <div ref={provided.innerRef} {...provided.droppableProps}
                        style={{ minHeight: isMobile ? 300 : 200, background: snapshot.isDraggingOver ? colColor + '11' : '#f8f9fa', borderRadius: 10, padding: 8, border: `1px solid ${snapshot.isDraggingOver ? colColor : '#e8e8e8'}`, transition: 'all 0.15s' }}>
                        {colLeads.length === 0 && <div style={{ textAlign: 'center', color: '#ccc', fontSize: 11, padding: '20px 0' }}>Sin tratos</div>}
                        {colLeads.map((lead, index) => {
                          const montoSetup = lead.montoSetup || 0
                          const montoMensual = lead.montoMensual || 0
                          const tieneNuevos = montoSetup > 0 || montoMensual > 0
                          return (
                            <Draggable key={lead.id} draggableId={lead.id} index={index}>
                              {(prov, snap) => (
                                <div ref={prov.innerRef} {...prov.draggableProps} {...prov.dragHandleProps}
                                  onClick={() => { setDetalle(lead); setEditandoDetalle(false) }}
                                  style={{ background: '#fff', borderRadius: 8, marginBottom: 8, boxShadow: snap.isDragging ? '0 4px 16px rgba(0,0,0,0.15)' : '0 1px 4px rgba(0,0,0,0.06)', cursor: 'grab', borderLeft: `3px solid ${colColor}`, overflow: 'hidden', ...prov.draggableProps.style }}>
                                  {lead.etiquetas && lead.etiquetas.length > 0 && (
                                    <div style={{ display: 'flex', height: 5 }}>
                                      {lead.etiquetas.slice(0, 6).map((etq, i) => {
                                        const cfg = ETIQUETAS_OPORTUNIDAD.find(e => e.label === etq)
                                        return <div key={i} style={{ flex: 1, background: cfg?.color || '#ccc' }} title={etq} />
                                      })}
                                    </div>
                                  )}
                                  <div style={{ padding: 10 }}>
                                    <div style={{ fontWeight: 600, fontSize: 12, color: '#1a1a2e', marginBottom: 3 }}>{lead.empresa}</div>
                                    <div style={{ fontSize: 11, color: '#888', marginBottom: 6 }}>{lead.contacto}</div>
                                    {tieneNuevos ? (
                                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {montoSetup > 0 && <span style={{ fontSize: 10, color: '#0d6efd', fontWeight: 600 }}>S: {fmtMonto(montoSetup)}</span>}
                                        {montoMensual > 0 && <span style={{ fontSize: 10, color: '#6f42c1', fontWeight: 600 }}>M: {fmtMonto(montoMensual)}</span>}
                                      </div>
                                    ) : lead.monto && lead.monto > 0 ? (
                                      <div style={{ fontSize: 11, color: '#198754', fontWeight: 600 }}>{fmtMonto(lead.monto)}</div>
                                    ) : null}
                                  </div>
                                </div>
                              )}
                            </Draggable>
                          )
                        })}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              )
            })}
        </div>
      </DragDropContext>

      {/* Modal nuevo trato */}
      {mostrarNuevoTrato && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: isMobile ? 'flex-end' : 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setMostrarNuevoTrato(false)}>
          <div onClick={e => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: isMobile ? '16px 16px 0 0' : 12, padding: isMobile ? '24px 20px' : 28, width: isMobile ? '100%' : 460, boxShadow: '0 8px 32px rgba(0,0,0,0.15)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h4 style={{ margin: 0, fontWeight: 700, color: '#1a1a2e' }}>Nuevo trato</h4>
              <button onClick={() => setMostrarNuevoTrato(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 18, color: '#aaa' }}>✕</button>
            </div>

            {leadsDisponibles.length === 0 ? (
              <div style={{ background: '#fff5f5', borderRadius: 10, padding: 16, borderLeft: '4px solid #dc3545', fontSize: 13, color: '#dc3545' }}>
                No hay leads disponibles en Estado de Leads. Crea un lead primero desde "+ Nuevo lead".
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 13, fontWeight: 500, color: '#444', display: 'block', marginBottom: 6 }}>Seleccionar lead *</label>
                  <select value={formLeadId} onChange={e => setFormLeadId(e.target.value)}
                    style={{ width: '100%', border: `1.5px solid ${color}`, borderRadius: 8, padding: '9px 12px', fontSize: 14, outline: 'none', background: '#fff', boxSizing: 'border-box', cursor: 'pointer' }}>
                    {leadsDisponibles.map(l => (
                      <option key={l.id} value={l.id}>{l.empresa} — {l.contacto}</option>
                    ))}
                  </select>
                </div>

                {/* Preview del lead seleccionado */}
                {leadSeleccionado && (
                  <div style={{ background: '#f8f9fa', borderRadius: 10, padding: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontSize: 11, color: '#888', fontWeight: 600 }}>DATOS DEL LEAD</div>
                    <div style={{ fontSize: 13, color: '#333' }}>
                      <span style={{ color: '#888' }}>Estado actual: </span>
                      <span style={{ fontWeight: 600, color: coloresColumna[leadSeleccionado.estado] || color }}>{leadSeleccionado.estado}</span>
                    </div>
                    {leadSeleccionado.producto && (
                      <div style={{ fontSize: 13, color: '#333' }}>
                        <span style={{ color: '#888' }}>Producto: </span>{leadSeleccionado.producto}
                      </div>
                    )}
                    {(leadSeleccionado.montoSetup || leadSeleccionado.montoMensual) && (
                      <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
                        {leadSeleccionado.montoSetup && <span style={{ fontSize: 12, color: '#0d6efd', fontWeight: 600 }}>Setup: {fmtMonto(leadSeleccionado.montoSetup)}</span>}
                        {leadSeleccionado.montoMensual && <span style={{ fontSize: 12, color: '#6f42c1', fontWeight: 600 }}>Mensual: {fmtMonto(leadSeleccionado.montoMensual)}</span>}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label style={{ fontSize: 13, fontWeight: 500, color: '#444', display: 'block', marginBottom: 6 }}>Etapa inicial en Estado de la Cuenta</label>
                  <select value={formEstado} onChange={e => setFormEstado(e.target.value)}
                    style={{ width: '100%', border: '1px solid #e8e8e8', borderRadius: 8, padding: '9px 12px', fontSize: 14, outline: 'none', background: '#fff', boxSizing: 'border-box' }}>
                    {EMBUDOS.pipeline.columnas.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div style={{ background: '#f0f9ff', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#0d6efd', borderLeft: '3px solid #0d6efd' }}>
                  El lead seguirá visible en Estado de Leads. Este trato lo asocia también a Estado de la Cuenta.
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
              <button onClick={() => setMostrarNuevoTrato(false)}
                style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '8px 20px', cursor: 'pointer', background: '#fff', fontSize: 13, color: '#555' }}>
                Cancelar
              </button>
              {leadsDisponibles.length > 0 && (
                <button onClick={crearTrato} disabled={guardando || !formLeadId}
                  style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '8px 20px', cursor: 'pointer', fontSize: 13, fontWeight: 600, opacity: !formLeadId ? 0.6 : 1 }}>
                  {guardando ? 'Creando...' : 'Crear trato'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal detalle */}
      {detalle && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: isMobile ? 'flex-end' : 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => { setDetalle(null); setEditandoDetalle(false) }}>
          <div onClick={e => e.stopPropagation()}
            style={{ background: '#fff', borderRadius: isMobile ? '16px 16px 0 0' : 12, padding: isMobile ? '20px 16px' : 28, width: isMobile ? '100%' : 560, maxHeight: isMobile ? '92vh' : '88vh', overflowY: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.15)' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h4 style={{ margin: 0, fontWeight: 700, color: '#1a1a2e', fontSize: isMobile ? 16 : 18, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{detalle.empresa}</h4>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, color: coloresColumna[detalle.estado] || color, background: (coloresColumna[detalle.estado] || color) + '22', borderRadius: 20, padding: '2px 10px' }}>{detalle.estado}</span>
                  {detalle.canal && <span style={{ fontSize: 12, color: '#888', background: '#f0f0f0', borderRadius: 20, padding: '2px 10px' }}>{detalle.canal}</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0, marginLeft: 8 }}>
                {exitoDetalle && !isMobile && <span style={{ fontSize: 11, color: '#065f46', background: '#d1fae5', borderRadius: 6, padding: '3px 10px' }}>{exitoDetalle}</span>}
                <button onClick={() => setEditandoDetalle(!editandoDetalle)}
                  style={{ background: editandoDetalle ? '#f0f0f0' : color, color: editandoDetalle ? '#555' : '#fff', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>
                  {editandoDetalle ? 'Cancelar' : '✏️'}
                </button>
                <button onClick={() => { setDetalle(null); setEditandoDetalle(false) }} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 20, color: '#aaa' }}>✕</button>
              </div>
            </div>

            {exitoDetalle && isMobile && (
              <div style={{ background: '#d1fae5', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#065f46', marginBottom: 12 }}>{exitoDetalle}</div>
            )}

            {/* Montos */}
            {((detalle.montoSetup || detalle.montoMensual || detalle.monto) || editandoDetalle) && (
              <div style={{ background: '#f8f9fa', borderRadius: 10, padding: '14px 16px', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 11, color: '#888', fontWeight: 600 }}>MONTOS</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div style={{ background: '#fff', borderRadius: 8, padding: '10px 12px', borderLeft: '3px solid #0d6efd' }}>
                    <div style={{ fontSize: 11, color: '#0d6efd', marginBottom: 4 }}>Setup</div>
                    {editandoDetalle ? (
                      <input type="number" value={detalle.montoSetup || ''}
                        onChange={e => setDetalle({ ...detalle, montoSetup: parseFloat(e.target.value) || 0 })}
                        style={{ border: '1px solid #0d6efd', borderRadius: 6, padding: '4px 8px', fontSize: 13, outline: 'none', width: '100%', boxSizing: 'border-box' }} />
                    ) : (
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#0d6efd' }}>
                        {detalle.montoSetup ? fmtMonto(detalle.montoSetup) : '—'}
                      </div>
                    )}
                  </div>
                  <div style={{ background: '#fff', borderRadius: 8, padding: '10px 12px', borderLeft: '3px solid #6f42c1' }}>
                    <div style={{ fontSize: 11, color: '#6f42c1', marginBottom: 4 }}>Mensual</div>
                    {editandoDetalle ? (
                      <input type="number" value={detalle.montoMensual || ''}
                        onChange={e => setDetalle({ ...detalle, montoMensual: parseFloat(e.target.value) || 0 })}
                        style={{ border: '1px solid #6f42c1', borderRadius: 6, padding: '4px 8px', fontSize: 13, outline: 'none', width: '100%', boxSizing: 'border-box' }} />
                    ) : (
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#6f42c1' }}>
                        {detalle.montoMensual ? fmtMonto(detalle.montoMensual) : '—'}
                      </div>
                    )}
                  </div>
                </div>
                {(detalle.montoSetup || detalle.montoMensual) && (
                  <div style={{ fontSize: 12, color: '#555', textAlign: 'right' }}>
                    Total mes 1: <strong style={{ color: '#198754' }}>{fmtMonto((detalle.montoSetup || 0) + (detalle.montoMensual || 0))}</strong>
                  </div>
                )}
              </div>
            )}

            {/* Campos */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {([
                ['Empresa', 'empresa', 'text'],
                ['Contacto', 'contacto', 'text'],
                ['Cargo', 'cargo', 'text'],
                ['Email', 'email', 'text'],
                ['Celular', 'celular', 'text'],
                ['País', 'pais', 'text'],
                ['Responsable', 'responsable', 'text'],
                ['Fecha compromiso', 'fecha', 'date'],
              ] as [string, keyof Lead, string][]).map(([label, field, tipo]) => (
                <div key={field} style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', padding: '10px 0', borderBottom: '1px solid #f5f5f5', fontSize: 13, gap: isMobile ? 4 : 0 }}>
                  <span style={{ width: isMobile ? 'auto' : 150, color: '#888', flexShrink: 0, fontSize: isMobile ? 11 : 13 }}>{label}</span>
                  {editandoDetalle ? (
                    <input type={tipo} value={String(detalle[field] || '')}
                      onChange={e => setDetalle({ ...detalle, [field]: e.target.value })}
                      style={{ flex: 1, border: `1px solid ${color}`, borderRadius: 6, padding: '5px 10px', fontSize: 13, outline: 'none' }} />
                  ) : (
                    <span style={{ color: detalle[field] ? '#333' : '#ccc', fontWeight: detalle[field] ? 500 : 400 }}>
                      {String(detalle[field] || 'Sin definir')}
                    </span>
                  )}
                </div>
              ))}

              {/* Estado */}
              <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', padding: '10px 0', borderBottom: '1px solid #f5f5f5', fontSize: 13, gap: isMobile ? 4 : 0, alignItems: isMobile ? 'stretch' : 'center' }}>
                <span style={{ width: isMobile ? 'auto' : 150, color: '#888', flexShrink: 0, fontSize: isMobile ? 11 : 13 }}>Estado</span>
                {editandoDetalle ? (
                  <select value={detalle.estado} onChange={e => setDetalle({ ...detalle, estado: e.target.value })}
                    style={{ flex: 1, border: `1px solid ${color}`, borderRadius: 6, padding: '5px 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
                    {EMBUDOS[embudo].columnas.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                ) : (
                  <span style={{ color: coloresColumna[detalle.estado] || color, fontWeight: 500 }}>{detalle.estado}</span>
                )}
              </div>

              {/* Canal */}
              <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', padding: '10px 0', borderBottom: '1px solid #f5f5f5', fontSize: 13, gap: isMobile ? 4 : 0, alignItems: isMobile ? 'stretch' : 'center' }}>
                <span style={{ width: isMobile ? 'auto' : 150, color: '#888', flexShrink: 0, fontSize: isMobile ? 11 : 13 }}>Canal</span>
                {editandoDetalle ? (
                  <select value={detalle.canal || ''} onChange={e => setDetalle({ ...detalle, canal: e.target.value })}
                    style={{ flex: 1, border: `1px solid ${color}`, borderRadius: 6, padding: '5px 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
                    <option value="">— Sin definir —</option>
                    {['Llamada', 'WhatsApp', 'Email', 'Presencial', 'LinkedIn'].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                ) : (
                  <span style={{ color: detalle.canal ? '#333' : '#ccc', fontWeight: detalle.canal ? 500 : 400 }}>{detalle.canal || 'Sin definir'}</span>
                )}
              </div>
            </div>

            {/* Próxima acción */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 11, color: '#888', fontWeight: 600, marginBottom: 8 }}>PRÓXIMA ACCIÓN</div>
              {editandoDetalle ? (
                <textarea value={detalle.proximoPaso || ''}
                  onChange={e => setDetalle({ ...detalle, proximoPaso: e.target.value })}
                  rows={2} placeholder="Describe la próxima acción..."
                  style={{ width: '100%', border: `1px solid ${color}`, borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
              ) : detalle.proximoPaso ? (
                <div style={{ background: '#f0f9ff', borderRadius: 10, padding: 14, borderLeft: `4px solid ${color}` }}>
                  <div style={{ fontSize: 13, color: '#333', fontWeight: 500 }}>{detalle.proximoPaso}</div>
                  {detalle.fecha && <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>Fecha: {detalle.fecha}</div>}
                </div>
              ) : (
                <div style={{ color: '#ccc', fontSize: 13 }}>Sin próxima acción definida</div>
              )}
            </div>

            {/* Comentarios */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 11, color: '#888', fontWeight: 600, marginBottom: 8 }}>COMENTARIOS</div>
              {editandoDetalle ? (
                <textarea value={detalle.comentarios || ''}
                  onChange={e => setDetalle({ ...detalle, comentarios: e.target.value })}
                  rows={3} placeholder="Agrega comentarios..."
                  style={{ width: '100%', border: `1px solid ${color}`, borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
              ) : detalle.comentarios ? (
                <div style={{ background: '#f8f9fa', borderRadius: 8, padding: 12, fontSize: 13, color: '#444', lineHeight: 1.6 }}>{detalle.comentarios}</div>
              ) : (
                <div style={{ color: '#ccc', fontSize: 13 }}>Sin comentarios</div>
              )}
            </div>

            {/* Etiquetas */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 11, color: '#888', fontWeight: 600, marginBottom: 8 }}>ESTADOS DE OPORTUNIDAD</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {ETIQUETAS_OPORTUNIDAD.map((etq, i) => {
                  const activa = detalle.etiquetas?.includes(etq.label)
                  return editandoDetalle ? (
                    <button key={i} onClick={() => {
                      const actuales = detalle.etiquetas || []
                      const nuevas = activa ? actuales.filter(e => e !== etq.label) : [...actuales, etq.label]
                      setDetalle({ ...detalle, etiquetas: nuevas })
                    }}
                      style={{ border: `1px solid ${etq.color}`, borderRadius: 20, padding: '4px 10px', fontSize: 11, cursor: 'pointer', background: activa ? etq.color : '#fff', color: activa ? '#fff' : etq.color, fontWeight: activa ? 600 : 400 }}>
                      {activa ? '✓ ' : ''}{etq.label}
                    </button>
                  ) : activa ? (
                    <span key={i} style={{ fontSize: 11, background: etq.color + '22', color: etq.color, borderRadius: 20, padding: '3px 10px', fontWeight: 500 }}>{etq.label}</span>
                  ) : null
                })}
                {!editandoDetalle && (!detalle.etiquetas || detalle.etiquetas.length === 0) && (
                  <span style={{ fontSize: 12, color: '#ccc' }}>Sin etiquetas asignadas</span>
                )}
              </div>
            </div>

            {/* Footer */}
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#aaa' }}>
                {embudo === 'sal' ? 'Estado de Leads' : 'Estado de la Cuenta'}
              </span>
              {editandoDetalle ? (
                <button onClick={guardarDetalle} disabled={guardandoDetalle}
                  style={{ background: '#198754', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 20px', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                  {guardandoDetalle ? 'Guardando...' : 'Guardar cambios'}
                </button>
              ) : (
                <button onClick={() => { setDetalle(null); setEditandoDetalle(false) }}
                  style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '7px 16px', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>
                  Cerrar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}