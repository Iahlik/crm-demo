import { useState, useEffect, useCallback } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'

interface Props {
  color: string
  entidadId: string
  usuario: { email: string; role: string; name: string }
}

interface ForecastData {
  id: string
  email: string
  entidadId: string
  mes: number
  anio: number
  montoForecast: number
  montoSetup: number
  montoMensual: number
  montoReal: number
  leadsForecast: number
  leadsReal: number
  leadId: string | null
}

interface Lead {
  id: string
  empresa: string
  contacto: string
  estado: string
}

type Moneda = 'CLP' | 'USD' | 'UF'

const MESES = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
const MESES_FULL = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const API = import.meta.env.VITE_API_URL
const fmt = (n: number) => '$' + Math.round(n).toLocaleString('es-CL')

function useWindowSize() {
  const [width, setWidth] = useState(window.innerWidth)
  useEffect(() => {
    const h = () => setWidth(window.innerWidth)
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])
  return { isMobile: width < 768, isTablet: width < 1024 }
}

// Hook compartido de indicadores
function useIndicadores() {
  const [uf, setUf] = useState(0)
  const [usd, setUsd] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch(`${API}/api/indicadores`)
      .then(r => r.json())
      .then(d => { setUf(d.uf); setUsd(d.usd) })
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [])

  const fmtMoneda = (clp: number, moneda: Moneda): string => {
    if (moneda === 'USD') return usd > 0 ? 'USD ' + Math.round(clp / usd).toLocaleString('es-CL') : 'USD —'
    if (moneda === 'UF')  return uf  > 0 ? 'UF '  + (clp / uf).toFixed(1) : 'UF —'
    return fmt(clp)
  }

  const fmtSecundario = (clp: number, moneda: Moneda): string | null => {
    if (!uf || !usd || clp === 0) return null
    if (moneda === 'CLP') return `USD ${Math.round(clp / usd).toLocaleString('es-CL')} · UF ${(clp / uf).toFixed(1)}`
    if (moneda === 'USD') return `${fmt(clp)} · UF ${(clp / uf).toFixed(1)}`
    return `${fmt(clp)} · USD ${Math.round(clp / usd).toLocaleString('es-CL')}`
  }

  return { uf, usd, loading, error, fmtMoneda, fmtSecundario }
}

// Toggle reutilizable
function MonedaToggle({ moneda, setMoneda, color, disabled }: {
  moneda: Moneda; setMoneda: (m: Moneda) => void; color: string; disabled?: boolean
}) {
  return (
    <div style={{ display: 'flex', gap: 4, background: '#f5f5f5', borderRadius: 8, padding: 3 }}>
      {(['CLP', 'USD', 'UF'] as Moneda[]).map(m => (
        <button key={m} onClick={() => setMoneda(m)}
          disabled={disabled || (m !== 'CLP' && disabled)}
          style={{
            border: 'none', borderRadius: 6, padding: '5px 12px', fontSize: 11,
            cursor: disabled ? 'not-allowed' : 'pointer',
            background: moneda === m ? color : 'transparent',
            color: moneda === m ? '#fff' : '#666',
            fontWeight: moneda === m ? 700 : 400,
            opacity: disabled && m !== 'CLP' ? 0.4 : 1,
            transition: 'all 0.15s',
          }}>
          {m}
        </button>
      ))}
    </div>
  )
}

// ── Tab Por Lead ─────────────────────────────────────────────────────────────
function TabPorLead({ color, entidadId, usuario, isMobile }: {
  color: string; entidadId: string
  usuario: { email: string; role: string; name: string }
  isMobile: boolean
}) {
  const [leads, setLeads] = useState<Lead[]>([])
  const [leadSel, setLeadSel] = useState<Lead | null>(null)
  const [forecasts, setForecasts] = useState<ForecastData[]>([])
  const [loading, setLoading] = useState(false)
  const [moneda, setMoneda] = useState<Moneda>('CLP')
  const { uf, usd, loading: loadingInd, error: errorInd, fmtMoneda, fmtSecundario } = useIndicadores()

  const anio = new Date().getFullYear()
  const mesActual = new Date().getMonth() + 1

  useEffect(() => {
    fetch(`${API}/api/leads?entidadId=${entidadId}`)
      .then(r => r.json())
      .then(data => {
        const lista = Array.isArray(data) ? data : []
        setLeads(lista)
        if (lista.length > 0) setLeadSel(lista[0])
      })
      .catch(() => {})
  }, [entidadId])

  const cargar = useCallback(async (lead: Lead) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ entidadId, email: usuario.email, leadId: lead.id })
      const res = await fetch(`${API}/api/forecast?${params}`)
      const data = await res.json()
      setForecasts(Array.isArray(data) ? data : [])
    } catch { setForecasts([]) }
    setLoading(false)
  }, [entidadId, usuario.email])

  useEffect(() => { if (leadSel) cargar(leadSel) }, [leadSel, cargar])

  const filas = Array.from({ length: 12 }, (_, i) => {
    const mesIdx = (mesActual - 1 + i) % 12
    const a = anio + Math.floor((mesActual - 1 + i) / 12)
    const m = mesIdx + 1
    const f = forecasts.find(x => x.mes === m && x.anio === a)
    return {
      mes: MESES[mesIdx], mesNum: m, anio: a,
      setup:    f?.montoSetup    ?? 0,
      mensual:  f?.montoMensual  ?? 0,
      forecast: f?.montoForecast ?? 0,
      real:     f?.montoReal     ?? 0,
      dif:      (f?.montoReal ?? 0) - (f?.montoForecast ?? 0),
    }
  })

  const dataBar = filas.map(f => ({ mes: f.mes, Proyectado: f.forecast, Real: f.real }))
  const totalForecast = filas.reduce((s, f) => s + f.forecast, 0)
  const totalReal     = filas.reduce((s, f) => s + f.real, 0)
  const cumplimiento  = totalForecast > 0 ? Math.round(totalReal / totalForecast * 100) : 0

  const f = (n: number) => fmtMoneda(n, moneda)
  const fs = (n: number) => fmtSecundario(n, moneda)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Selector + toggle */}
      <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 14 : 18, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
        <div style={{ fontSize: 11, color: '#888', fontWeight: 600, marginBottom: 8 }}>SELECCIONAR LEAD</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={leadSel?.id ?? ''}
            onChange={e => {
              const l = leads.find(x => x.id === e.target.value)
              if (l) setLeadSel(l)
            }}
            style={{ flex: 1, minWidth: 200, border: `1.5px solid ${color}`, borderRadius: 8, padding: '8px 12px', fontSize: 13, outline: 'none', background: '#fff', cursor: 'pointer' }}
          >
            {leads.map(l => <option key={l.id} value={l.id}>{l.empresa} — {l.contacto}</option>)}
          </select>
          {leadSel && (
            <span style={{ fontSize: 11, background: color + '22', color, borderRadius: 20, padding: '4px 12px', fontWeight: 600 }}>
              {leadSel.estado}
            </span>
          )}
          {/* Indicadores + toggle */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginLeft: 'auto', flexWrap: 'wrap' }}>
            {!loadingInd && !errorInd && uf > 0 && usd > 0 && (
              <div style={{ display: 'flex', gap: 6 }}>
                <div style={{ background: '#f0f9ff', borderRadius: 8, padding: '4px 10px', fontSize: 11 }}>
                  <span style={{ color: '#888' }}>USD </span>
                  <span style={{ fontWeight: 600, color: '#0d6efd' }}>${Math.round(usd).toLocaleString('es-CL')}</span>
                </div>
                <div style={{ background: '#f0fdf4', borderRadius: 8, padding: '4px 10px', fontSize: 11 }}>
                  <span style={{ color: '#888' }}>UF </span>
                  <span style={{ fontWeight: 600, color: '#198754' }}>${Math.round(uf).toLocaleString('es-CL')}</span>
                </div>
              </div>
            )}
            {!loadingInd && errorInd && (
              <div style={{ fontSize: 11, color: '#dc3545', background: '#fff5f5', borderRadius: 8, padding: '4px 10px' }}>⚠ Sin indicadores</div>
            )}
            <MonedaToggle moneda={moneda} setMoneda={setMoneda} color={color} disabled={errorInd} />
          </div>
        </div>
      </div>

      {/* KPIs del lead */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: isMobile ? 10 : 12 }}>
        {[
          { label: 'Proyectado 12M', valor: f(totalForecast), sec: fs(totalForecast), c: color },
          { label: 'Real acumulado', valor: f(totalReal),     sec: fs(totalReal),     c: '#198754' },
          { label: 'Diferencia',     valor: (totalReal - totalForecast >= 0 ? '+' : '') + f(Math.abs(totalReal - totalForecast)), sec: null, c: totalReal >= totalForecast ? '#198754' : '#dc3545' },
          { label: 'Cumplimiento',   valor: totalForecast > 0 ? `${cumplimiento}%` : '—', sec: null, c: cumplimiento >= 100 ? '#198754' : cumplimiento >= 70 ? color : '#fd7e14' },
        ].map((k, i) => (
          <div key={i} style={{ background: '#fff', borderRadius: 10, padding: isMobile ? '12px 14px' : '16px 20px', boxShadow: '0 1px 8px rgba(0,0,0,0.06)', borderTop: `3px solid ${k.c}` }}>
            <div style={{ fontSize: isMobile ? 14 : 18, fontWeight: 700, color: k.c, fontVariantNumeric: 'tabular-nums' }}>{k.valor}</div>
            {!isMobile && k.sec && <div style={{ fontSize: 10, color: '#aaa', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{k.sec}</div>}
            <div style={{ fontSize: 11, color: '#888', marginTop: 4 }}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Gráfica */}
      {leadSel && (
        <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 14 : 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontWeight: 600, fontSize: 13, color: '#333', marginBottom: 14 }}>
            Proyectado vs Real — {leadSel.empresa}
          </div>
          {loading ? (
            <div style={{ textAlign: 'center', color: '#aaa', padding: 30, fontSize: 13 }}>Cargando...</div>
          ) : (
            <ResponsiveContainer width="100%" height={isMobile ? 160 : 220}>
              <BarChart data={dataBar}>
                <XAxis dataKey="mes" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => '$' + (Number(v) / 1000000).toFixed(1) + 'M'} />
                <Tooltip formatter={(v) => fmt(Number(v))} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Proyectado" fill={color} opacity={0.7} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Real" fill="#198754" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {/* Tabla detalle */}
      {leadSel && (
        <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0', fontWeight: 600, fontSize: 13, color: '#333', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span>Detalle mensual — {leadSel.empresa}</span>
            {!isMobile && <MonedaToggle moneda={moneda} setMoneda={setMoneda} color={color} disabled={errorInd} />}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#fafafa' }}>
                  {['Mes', ...(isMobile ? [] : ['Setup', 'Mensual']), 'Proyectado', 'Real', 'Diferencia'].map(h => (
                    <th key={h} style={{ padding: isMobile ? '8px 10px' : '9px 14px', textAlign: 'left', color: '#888', fontWeight: 500, fontSize: 11, whiteSpace: 'nowrap', borderBottom: '1px solid #f0f0f0' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filas.map((fila, i) => {
                  const esActual = fila.mesNum === mesActual && fila.anio === anio
                  return (
                    <tr key={i} style={{ borderTop: '1px solid #f5f5f5', background: esActual ? color + '06' : 'transparent' }}>
                      <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', fontWeight: esActual ? 700 : 400, color: esActual ? color : '#444', whiteSpace: 'nowrap' }}>
                        {fila.mes}{fila.anio !== anio ? ` ${fila.anio}` : ''}
                        {esActual && <span style={{ marginLeft: 5, fontSize: 9, background: color + '20', color, borderRadius: 20, padding: '1px 5px' }}>hoy</span>}
                      </td>
                      {!isMobile && (
                        <td style={{ padding: '10px 14px', color: '#0d6efd', fontVariantNumeric: 'tabular-nums' }}>
                          <div>{fila.setup > 0 ? f(fila.setup) : '—'}</div>
                          {fila.setup > 0 && fs(fila.setup) && <div style={{ fontSize: 10, color: '#bbb' }}>{fs(fila.setup)}</div>}
                        </td>
                      )}
                      {!isMobile && (
                        <td style={{ padding: '10px 14px', color: '#6f42c1', fontVariantNumeric: 'tabular-nums' }}>
                          <div>{fila.mensual > 0 ? f(fila.mensual) : '—'}</div>
                          {fila.mensual > 0 && fs(fila.mensual) && <div style={{ fontSize: 10, color: '#bbb' }}>{fs(fila.mensual)}</div>}
                        </td>
                      )}
                      <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', color, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                        <div>{fila.forecast > 0 ? f(fila.forecast) : '—'}</div>
                        {!isMobile && fila.forecast > 0 && fs(fila.forecast) && <div style={{ fontSize: 10, color: '#bbb' }}>{fs(fila.forecast)}</div>}
                      </td>
                      <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', color: '#198754', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                        <div>{fila.real > 0 ? f(fila.real) : '—'}</div>
                        {!isMobile && fila.real > 0 && fs(fila.real) && <div style={{ fontSize: 10, color: '#bbb' }}>{fs(fila.real)}</div>}
                      </td>
                      <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', fontVariantNumeric: 'tabular-nums' }}>
                        {fila.forecast > 0 || fila.real > 0 ? (
                          <span style={{ color: fila.dif >= 0 ? '#198754' : '#dc3545', fontWeight: 600, fontSize: 12 }}>
                            {fila.dif >= 0 ? '+' : ''}{f(fila.dif)}
                          </span>
                        ) : <span style={{ color: '#ddd' }}>—</span>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid #e8e8e8', background: '#fafafa' }}>
                  <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', fontWeight: 700, color: '#1a1a2e' }}>TOTAL</td>
                  {!isMobile && <td />}
                  {!isMobile && <td />}
                  <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', fontWeight: 700, color, fontVariantNumeric: 'tabular-nums' }}>
                    <div>{f(totalForecast)}</div>
                    {!isMobile && fs(totalForecast) && <div style={{ fontSize: 10, color: '#bbb', fontWeight: 400 }}>{fs(totalForecast)}</div>}
                  </td>
                  <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', fontWeight: 700, color: '#198754', fontVariantNumeric: 'tabular-nums' }}>
                    <div>{f(totalReal)}</div>
                    {!isMobile && fs(totalReal) && <div style={{ fontSize: 10, color: '#bbb', fontWeight: 400 }}>{fs(totalReal)}</div>}
                  </td>
                  <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', fontWeight: 700, color: totalReal >= totalForecast ? '#198754' : '#dc3545', fontVariantNumeric: 'tabular-nums' }}>
                    {totalForecast > 0 || totalReal > 0 ? (totalReal - totalForecast >= 0 ? '+' : '') + f(totalReal - totalForecast) : '—'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Tab Consolidado ──────────────────────────────────────────────────────────
function TabConsolidado({ color, entidadId, usuario, isMobile, isTablet }: {
  color: string; entidadId: string
  usuario: { email: string; role: string; name: string }
  isMobile: boolean; isTablet: boolean
}) {
  const [forecasts, setForecasts] = useState<ForecastData[]>([])
  const [loading, setLoading] = useState(true)
  const [mesSeleccionado, setMesSeleccionado] = useState(new Date().getMonth() + 1)
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([])
  const [inputIA, setInputIA] = useState('')
  const [loadingIA, setLoadingIA] = useState(false)
  const [mostrarIA, setMostrarIA] = useState(false)
  const [moneda, setMoneda] = useState<Moneda>('CLP')
  const { uf, usd, loading: loadingInd, error: errorInd, fmtMoneda, fmtSecundario } = useIndicadores()

  const anio = new Date().getFullYear()
  const diaActual = new Date().getDate()
  const diasEnMes = new Date(anio, mesSeleccionado, 0).getDate()
  const porcentajeMes = Math.round(diaActual / diasEnMes * 100)
  const esMesActual = mesSeleccionado === new Date().getMonth() + 1
  const esCeo = usuario.role === 'superadmin'

  const cargar = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ entidadId, anio: String(anio) })
      if (!esCeo) params.set('email', usuario.email)
      const res = await fetch(`${API}/api/forecast?${params}`)
      const data = await res.json()
      setForecasts(Array.isArray(data) ? data : [])
    } catch { setForecasts([]) }
    setLoading(false)
  }, [entidadId, usuario.email, esCeo, anio])

  useEffect(() => { cargar() }, [cargar])

  const porMes = MESES.map((m, i) => {
    const mes = i + 1
    const del_mes = forecasts.filter(f => f.mes === mes && f.anio === anio)
    return {
      mes: m,
      forecast: del_mes.reduce((s, f) => s + f.montoForecast, 0),
      real:     del_mes.reduce((s, f) => s + f.montoReal,     0),
      setup:    del_mes.reduce((s, f) => s + f.montoSetup,    0),
      mensual:  del_mes.reduce((s, f) => s + f.montoMensual,  0),
    }
  })

  const delMes = forecasts.filter(f => f.mes === mesSeleccionado && f.anio === anio)
  const totalForecast    = delMes.reduce((s, f) => s + f.montoForecast, 0)
  const totalReal        = delMes.reduce((s, f) => s + f.montoReal,     0)
  const totalSetup       = delMes.reduce((s, f) => s + f.montoSetup,    0)
  const totalMensual     = delMes.reduce((s, f) => s + f.montoMensual,  0)
  const ritmoEsperado    = esMesActual ? Math.round(totalForecast * porcentajeMes / 100) : totalForecast
  const cumplimiento     = totalForecast > 0 ? Math.round(totalReal / totalForecast * 100) : 0
  const cumplimientoRitmo = ritmoEsperado > 0 ? Math.round(totalReal / ritmoEsperado * 100) : 100
  const enRiesgo         = esMesActual && totalForecast > 0 && cumplimientoRitmo < 70

  const f  = (n: number) => fmtMoneda(n, moneda)
  const fs = (n: number) => fmtSecundario(n, moneda)

  const sendMessage = async (msg?: string) => {
    const texto = msg || inputIA.trim()
    if (!texto) return
    setInputIA('')
    setMessages(prev => [...prev, { role: 'user', text: texto }])
    setLoadingIA(true)
    const contexto = `
Forecast consolidado ${entidadId} — ${MESES_FULL[mesSeleccionado - 1]} ${anio}
Día ${diaActual}/${diasEnMes} (${porcentajeMes}% del mes)
Forecast: ${fmt(totalForecast)} | Real: ${fmt(totalReal)} | Cumplimiento: ${cumplimiento}%
Setup: ${fmt(totalSetup)} | Mensual: ${fmt(totalMensual)}
Ritmo esperado: ${fmt(ritmoEsperado)} | Ritmo cumplido: ${cumplimientoRitmo}%
    `.trim()
    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: texto, entidad: entidadId, tipo: 'proyeccion', contexto })
      })
      const data = await res.json()
      setMessages(prev => [...prev, { role: 'ai', text: data.response }])
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: 'Error al conectar con la IA.' }])
    }
    setLoadingIA(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Selector mes + toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ fontSize: 13, color: '#888' }}>
          Datos de todos los leads · {MESES_FULL[mesSeleccionado - 1]} {anio}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Indicadores */}
          {!loadingInd && !errorInd && uf > 0 && usd > 0 && (
            <div style={{ display: 'flex', gap: 6 }}>
              <div style={{ background: '#f0f9ff', borderRadius: 8, padding: '4px 10px', fontSize: 11 }}>
                <span style={{ color: '#888' }}>USD </span>
                <span style={{ fontWeight: 600, color: '#0d6efd' }}>${Math.round(usd).toLocaleString('es-CL')}</span>
              </div>
              <div style={{ background: '#f0fdf4', borderRadius: 8, padding: '4px 10px', fontSize: 11 }}>
                <span style={{ color: '#888' }}>UF </span>
                <span style={{ fontWeight: 600, color: '#198754' }}>${Math.round(uf).toLocaleString('es-CL')}</span>
              </div>
            </div>
          )}
          {!loadingInd && errorInd && (
            <div style={{ fontSize: 11, color: '#dc3545', background: '#fff5f5', borderRadius: 8, padding: '4px 10px' }}>⚠ Sin indicadores</div>
          )}
          <MonedaToggle moneda={moneda} setMoneda={setMoneda} color={color} disabled={errorInd} />
          <button onClick={() => setMostrarIA(!mostrarIA)}
            style={{ background: mostrarIA ? color : 'transparent', color: mostrarIA ? '#fff' : color, border: `1px solid ${color}`, borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>
            ✦ {isMobile ? 'IA' : 'Asistente IA'}
          </button>
          <select value={mesSeleccionado} onChange={e => setMesSeleccionado(parseInt(e.target.value))}
            style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '6px 10px', fontSize: 12, outline: 'none', background: '#fff' }}>
            {MESES_FULL.map((m, i) => <option key={i} value={i + 1}>{isMobile ? m.slice(0, 3) : m} {anio}</option>)}
          </select>
        </div>
      </div>

      {/* Alertas */}
      {esMesActual && enRiesgo && (
        <div style={{ background: '#fff5f5', borderRadius: 10, padding: 14, borderLeft: '4px solid #dc3545', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#dc3545', marginBottom: 4 }}>⚠️ Ritmo por debajo del objetivo</div>
            <div style={{ fontSize: 12, color: '#791f1f' }}>Día {diaActual}/{diasEnMes} ({porcentajeMes}% del mes). Ritmo: {cumplimientoRitmo}%.</div>
          </div>
          <button onClick={() => sendMessage('¿Qué acciones recomiendas para recuperar el ritmo?')}
            style={{ background: '#dc3545', color: '#fff', border: 'none', borderRadius: 8, padding: '7px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>
            Pedir consejo IA
          </button>
        </div>
      )}
      {esMesActual && !enRiesgo && totalForecast > 0 && (
        <div style={{ background: '#f0fdf4', borderRadius: 10, padding: 14, borderLeft: '4px solid #198754' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#198754', marginBottom: 2 }}>✓ Buen ritmo de ventas</div>
          <div style={{ fontSize: 12, color: '#166534' }}>Día {diaActual}/{diasEnMes} ({porcentajeMes}%). Ritmo: {cumplimientoRitmo}%.</div>
        </div>
      )}

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : isTablet ? 'repeat(3, 1fr)' : 'repeat(5, 1fr)', gap: isMobile ? 8 : 12 }}>
        {[
          { label: 'Forecast mes',   valor: f(totalForecast),   sec: fs(totalForecast),   c: color,      sub: MESES_FULL[mesSeleccionado - 1] },
          { label: 'Real acumulado', valor: f(totalReal),       sec: fs(totalReal),       c: '#198754',  sub: 'Ventas cerradas' },
          { label: 'Ritmo esperado', valor: esMesActual ? f(ritmoEsperado) : '—', sec: esMesActual ? fs(ritmoEsperado) : null, c: '#6f42c1', sub: esMesActual ? `Al día ${diaActual}` : 'Solo mes actual' },
          { label: 'Diferencia',     valor: (totalReal - totalForecast >= 0 ? '+' : '') + f(Math.abs(totalReal - totalForecast)), sec: null, c: totalReal >= totalForecast ? '#198754' : '#dc3545', sub: totalReal >= totalForecast ? 'Por encima' : 'Por debajo' },
          { label: 'Cumplimiento',   valor: totalForecast > 0 ? `${cumplimiento}%` : '—', sec: null, c: cumplimiento >= 100 ? '#198754' : '#fd7e14', sub: 'Del forecast' },
        ].map((k, i) => (
          <div key={i} style={{ background: '#fff', borderRadius: 10, padding: isMobile ? '12px 14px' : '18px 20px', boxShadow: '0 1px 8px rgba(0,0,0,0.06)', borderTop: `3px solid ${k.c}` }}>
            <div style={{ fontSize: isMobile ? 14 : 18, fontWeight: 700, color: k.c, fontVariantNumeric: 'tabular-nums' }}>{k.valor}</div>
            {!isMobile && k.sec && <div style={{ fontSize: 10, color: '#aaa', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>{k.sec}</div>}
            <div style={{ fontSize: isMobile ? 10 : 12, color: '#888', marginTop: 4 }}>{k.label}</div>
            <div style={{ fontSize: 10, color: '#aaa', marginTop: 2 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Gráficas anuales */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 14 }}>
        <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 14 : 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontWeight: 600, fontSize: 13, color: '#333', marginBottom: 14 }}>Monto anual — Forecast vs Real</div>
          {loading ? <div style={{ textAlign: 'center', color: '#aaa', padding: 30 }}>Cargando...</div> : (
            <ResponsiveContainer width="100%" height={isMobile ? 160 : 200}>
              <BarChart data={porMes}>
                <XAxis dataKey="mes" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => '$' + (Number(v) / 1000000).toFixed(1) + 'M'} />
                <Tooltip formatter={(v) => fmt(Number(v))} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="forecast" name="Forecast" fill={color} radius={[4, 4, 0, 0]} opacity={0.7} />
                <Bar dataKey="real" name="Real" fill="#198754" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 14 : 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontWeight: 600, fontSize: 13, color: '#333', marginBottom: 14 }}>Setup vs Mensual — {anio}</div>
          {loading ? <div style={{ textAlign: 'center', color: '#aaa', padding: 30 }}>Cargando...</div> : (
            <ResponsiveContainer width="100%" height={isMobile ? 160 : 200}>
              <BarChart data={porMes}>
                <XAxis dataKey="mes" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => '$' + (Number(v) / 1000000).toFixed(1) + 'M'} />
                <Tooltip formatter={(v) => fmt(Number(v))} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="setup"   name="Setup"   fill="#0d6efd" radius={[4, 4, 0, 0]} opacity={0.8} />
                <Bar dataKey="mensual" name="Mensual" fill="#6f42c1" radius={[4, 4, 0, 0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Tabla anual consolidada */}
      <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #f0f0f0', fontWeight: 600, fontSize: 13, color: '#333', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span>Detalle anual consolidado</span>
          {!isMobile && <MonedaToggle moneda={moneda} setMoneda={setMoneda} color={color} disabled={errorInd} />}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#fafafa' }}>
                {['Mes', ...(isMobile ? [] : ['Setup', 'Mensual']), 'Forecast', 'Real', 'Cumpl.'].map(h => (
                  <th key={h} style={{ padding: isMobile ? '8px 10px' : '9px 14px', textAlign: 'left', color: '#888', fontWeight: 500, fontSize: 11, whiteSpace: 'nowrap', borderBottom: '1px solid #f0f0f0' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {porMes.map((m, i) => {
                const esActual = i + 1 === new Date().getMonth() + 1
                const cumpl = m.forecast > 0 ? Math.round(m.real / m.forecast * 100) : 0
                return (
                  <tr key={i} style={{ borderTop: '1px solid #f5f5f5', background: esActual ? color + '06' : 'transparent' }}>
                    <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', fontWeight: esActual ? 700 : 400, color: esActual ? color : '#444', whiteSpace: 'nowrap' }}>
                      {m.mes}
                      {esActual && <span style={{ marginLeft: 5, fontSize: 9, background: color + '20', color, borderRadius: 20, padding: '1px 5px' }}>hoy</span>}
                    </td>
                    {!isMobile && (
                      <td style={{ padding: '10px 14px', color: '#0d6efd', fontVariantNumeric: 'tabular-nums' }}>
                        <div>{m.setup > 0 ? f(m.setup) : '—'}</div>
                        {m.setup > 0 && fs(m.setup) && <div style={{ fontSize: 10, color: '#bbb' }}>{fs(m.setup)}</div>}
                      </td>
                    )}
                    {!isMobile && (
                      <td style={{ padding: '10px 14px', color: '#6f42c1', fontVariantNumeric: 'tabular-nums' }}>
                        <div>{m.mensual > 0 ? f(m.mensual) : '—'}</div>
                        {m.mensual > 0 && fs(m.mensual) && <div style={{ fontSize: 10, color: '#bbb' }}>{fs(m.mensual)}</div>}
                      </td>
                    )}
                    <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', color, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      <div>{m.forecast > 0 ? f(m.forecast) : '—'}</div>
                      {!isMobile && m.forecast > 0 && fs(m.forecast) && <div style={{ fontSize: 10, color: '#bbb' }}>{fs(m.forecast)}</div>}
                    </td>
                    <td style={{ padding: isMobile ? '9px 10px' : '10px 14px', color: '#198754', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      <div>{m.real > 0 ? f(m.real) : '—'}</div>
                      {!isMobile && m.real > 0 && fs(m.real) && <div style={{ fontSize: 10, color: '#bbb' }}>{fs(m.real)}</div>}
                    </td>
                    <td style={{ padding: isMobile ? '9px 10px' : '10px 14px' }}>
                      {m.forecast > 0 ? (
                        <span style={{ fontSize: 11, fontWeight: 600, color: cumpl >= 100 ? '#198754' : cumpl >= 70 ? color : '#fd7e14' }}>{cumpl}%</span>
                      ) : <span style={{ color: '#ddd' }}>—</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Asistente IA */}
      {mostrarIA && (
        <div style={{ background: '#1a1a2e', borderRadius: 12, padding: isMobile ? 16 : 24 }}>
          <div style={{ color: '#fff', fontWeight: 600, fontSize: isMobile ? 14 : 15, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <span style={{ color, fontSize: 16 }}>✦</span> Asistente IA — Forecast consolidado
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
            {['¿Voy a cumplir el forecast?', '¿Cuánto recurrente tengo?', '¿Cómo recuperar el ritmo?'].map(q => (
              <button key={q} onClick={() => sendMessage(q)}
                style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.8)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 20, padding: '5px 12px', fontSize: 11, cursor: 'pointer' }}>
                {q}
              </button>
            ))}
          </div>
          {messages.length > 0 && (
            <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: 14, marginBottom: 12, maxHeight: 250, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {messages.map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                  <div style={{ background: m.role === 'user' ? color : 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: m.role === 'user' ? '12px 12px 2px 12px' : '12px 12px 12px 2px', padding: '8px 12px', fontSize: 13, maxWidth: '85%', lineHeight: 1.6 }}>
                    {m.text}
                  </div>
                </div>
              ))}
              {loadingIA && (
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <div style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)', borderRadius: '12px 12px 12px 2px', padding: '8px 12px', fontSize: 13 }}>Analizando...</div>
                </div>
              )}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={inputIA} onChange={e => setInputIA(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Pregunta sobre el forecast..."
              style={{ flex: 1, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, padding: '10px 12px', fontSize: 13, color: '#fff', outline: 'none' }} />
            <button onClick={() => sendMessage()} disabled={loadingIA || !inputIA.trim()}
              style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '10px 14px', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>→</button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Componente principal ─────────────────────────────────────────────────────
export default function Forecast({ color, entidadId, usuario }: Props) {
  const { isMobile, isTablet } = useWindowSize()
  const [tab, setTab] = useState<'lead' | 'consolidado'>('consolidado')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', flexDirection: isMobile ? 'column' : 'row', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontWeight: 700, color: '#1a1a2e', fontSize: isMobile ? 16 : 18 }}>Forecast de ventas</h3>
          <p style={{ margin: '4px 0 0', color: '#888', fontSize: 12 }}>Datos sincronizados desde Tabla de proyecciones</p>
        </div>
      </div>

      <div style={{ display: 'flex', background: '#fff', borderRadius: 10, padding: 4, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', gap: 4 }}>
        {[
          { key: 'consolidado', label: isMobile ? 'Consolidado' : '📊 Consolidado — todos los leads' },
          { key: 'lead',        label: isMobile ? 'Por lead'    : '🔍 Por lead' },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key as 'lead' | 'consolidado')}
            style={{ flex: 1, padding: isMobile ? '9px 0' : '10px 0', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: isMobile ? 12 : 13, fontWeight: tab === t.key ? 700 : 400, background: tab === t.key ? color : 'transparent', color: tab === t.key ? '#fff' : '#888', transition: 'all 0.15s' }}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'consolidado' && <TabConsolidado color={color} entidadId={entidadId} usuario={usuario} isMobile={isMobile} isTablet={isTablet} />}
      {tab === 'lead'        && <TabPorLead     color={color} entidadId={entidadId} usuario={usuario} isMobile={isMobile} />}
    </div>
  )
}