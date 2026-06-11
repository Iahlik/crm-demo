import { useState, useEffect } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line } from 'recharts'

interface Props { color: string; entidadId: string }

const COLORES = ['#0d6efd', '#6f42c1', '#0dcaf0', '#fd7e14', '#ffc107', '#198754']
const fmt = (n: number) => '$' + Math.round(n / 1000000 * 10) / 10 + 'M'
const fmtFull = (n: number) => '$' + Math.round(n).toLocaleString('es-CL')

type Filtro = 'volumen' | 'conversion' | 'tiempo'
type Moneda = 'CLP' | 'USD' | 'UF'

const API = import.meta.env.VITE_API_URL
const MESES_NOMBRES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth })
  useEffect(() => {
    const handler = () => setSize({ width: window.innerWidth })
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  return size
}

export default function Funnel({ color, entidadId }: Props) {
  const { width } = useWindowSize()
  const isMobile = width < 768
  const isTablet = width < 1024

  const [filtro, setFiltro] = useState<Filtro>('volumen')
  const [moneda, setMoneda] = useState<Moneda>('CLP')
  const [proyeccionIA, setProyeccionIA] = useState('')
  const [loadingIA, setLoadingIA] = useState(false)
  const [preguntaCustom, setPreguntaCustom] = useState('')
  const [leads, setLeads] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [uf, setUf] = useState<number>(0)
  const [usd, setUsd] = useState<number>(0)
  const [loadingIndicadores, setLoadingIndicadores] = useState(true)
  const [errorIndicadores, setErrorIndicadores] = useState(false)

  useEffect(() => { fetchLeads() }, [entidadId])

  useEffect(() => {
    setLoadingIndicadores(true)
    setErrorIndicadores(false)
    fetch(`${API}/api/indicadores`)
      .then(r => r.json())
      .then(d => { setUf(d.uf); setUsd(d.usd) })
      .catch(() => setErrorIndicadores(true))
      .finally(() => setLoadingIndicadores(false))
  }, [])

  const fetchLeads = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API}/api/leads?entidadId=${entidadId}`)
      const data = await res.json()
      setLeads(data)
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  // Formatea un valor CLP en la moneda seleccionada
  const fmtMoneda = (clp: number): string => {
    if (moneda === 'USD') {
      if (!usd || usd === 0) return 'USD —'
      return 'USD ' + Math.round(clp / usd).toLocaleString('es-CL')
    }
    if (moneda === 'UF') {
      if (!uf || uf === 0) return 'UF —'
      return 'UF ' + (clp / uf).toFixed(1)
    }
    return fmtFull(clp)
  }

  // Línea secundaria con las otras dos monedas (solo en CLP y cuando hay datos)
  const fmtSecundario = (clp: number): string | null => {
    if (!uf || !usd || clp === 0) return null
    if (moneda === 'CLP') return `USD ${Math.round(clp / usd).toLocaleString('es-CL')} · UF ${(clp / uf).toFixed(1)}`
    if (moneda === 'USD') return `${fmtFull(clp)} · UF ${(clp / uf).toFixed(1)}`
    return `${fmtFull(clp)} · USD ${Math.round(clp / usd).toLocaleString('es-CL')}`
  }

  const estadoProb: Record<string, number> = {
    'Lead': 10, 'MQL': 20, 'SQL': 40, 'SAL': 75,
    'Evaluación de Opciones': 50, 'Resolución de Dudas': 60,
    'Comité de Compras': 70, 'Adjudicación': 85,
    'Llamada inicial': 10, 'Volver a llamar': 15,
    'Reunión agendada': 25, 'Presentación inicial': 40,
    'Propuesta enviada': 60, 'Cerrado ganado': 100, 'Cerrado perdido': 0,
  }

  const mesActual = new Date().getMonth()
  const meses6 = Array.from({ length: 6 }, (_, i) => {
    const idx = (mesActual + i) % 12
    return { idx, nombre: MESES_NOMBRES[idx], offsetMes: i }
  })

  const leadsConMonto = leads
    .filter(l => (l.montoSetup || l.montoMensual || l.montoAnual || l.monto) && l.estado !== 'Cerrado perdido')
    .map(l => {
      const setup = Number(l.montoSetup || 0)
      const mensual = Number(l.montoMensual || 0)
      const montoLegacy = Number(l.monto || 0)
      const prob = estadoProb[l.estado] || 10
      const tieneNuevosCampos = setup > 0 || mensual > 0
      const mensualEfectivo = tieneNuevosCampos ? mensual : 0
      const setupEfectivo = tieneNuevosCampos ? setup : montoLegacy
      return {
        empresa: l.empresa, estado: l.estado,
        setup: setupEfectivo, mensual: mensualEfectivo,
        montoMes1: setupEfectivo + mensualEfectivo,
        montoMes2plus: mensualEfectivo,
        montoTotal: tieneNuevosCampos ? (setup + mensual * 12) : montoLegacy,
        probabilidad: prob,
      }
    })

  const proyeccionPorMes = meses6.map(({ nombre, offsetMes }) => {
    const esperado = leadsConMonto.reduce((sum, l) => {
      const monto = offsetMes === 0 ? l.montoMes1 : l.montoMes2plus
      return sum + monto * (l.probabilidad / 100)
    }, 0)
    return { mes: nombre, pesimista: Math.round(esperado * 0.6), esperado: Math.round(esperado), optimista: Math.round(esperado * 1.4) }
  })

  const pipelineTotal = leadsConMonto.reduce((s, l) => s + l.montoTotal, 0)
  const revenueEsperadoMes1 = leadsConMonto.reduce((s, l) => s + l.montoMes1 * (l.probabilidad / 100), 0)
  const revenueRecurrenteMensual = leadsConMonto.reduce((s, l) => s + l.montoMes2plus * (l.probabilidad / 100), 0)
  const revenueAnualEsperado = revenueEsperadoMes1 + revenueRecurrenteMensual * 11

  const totalLeads = leads.length

  const enMQL = leads.filter(l => ['MQL', 'SQL', 'SAL', 'Reunión agendada',
    'Presentación inicial', 'Propuesta enviada', 'Evaluación de Opciones',
    'Resolución de Dudas', 'Comité de Compras', 'Adjudicación',
    'Cerrado ganado'].includes(l.estado)).length

  const etapas = [
    { nombre: 'Leads generados', sigla: 'LEAD', cantidad: totalLeads, conversion: null, tiempo: null },
    { nombre: 'Calificado', sigla: 'MQL', cantidad: enMQL, conversion: totalLeads > 0 ? Math.round(enMQL / totalLeads * 100) : 0, tiempo: 5 },
    {
      nombre: 'Primera reunión', sigla: 'SQL',
      cantidad: leads.filter(l => ['SQL', 'SAL', 'Reunión agendada', 'Evaluación de Opciones', 'Resolución de Dudas', 'Comité de Compras', 'Adjudicación', 'Cerrado ganado'].includes(l.estado)).length,
      conversion: 50, tiempo: 7
    },
    {
      nombre: 'Propuesta enviada', sigla: 'SAL',
      cantidad: leads.filter(l => ['SAL', 'Propuesta enviada', 'Evaluación de Opciones', 'Resolución de Dudas', 'Comité de Compras', 'Adjudicación', 'Cerrado ganado'].includes(l.estado)).length,
      conversion: 53, tiempo: 10
    },
    {
      nombre: 'Negociación', sigla: 'PIPELINE',
      cantidad: leads.filter(l => ['Presentación inicial', 'Evaluación de Opciones', 'Resolución de Dudas', 'Comité de Compras', 'Adjudicación'].includes(l.estado)).length,
      conversion: 50, tiempo: 14
    },
    { nombre: 'Cerrado ganado', sigla: 'FORECAST', cantidad: leads.filter(l => l.estado === 'Cerrado ganado').length, conversion: 44, tiempo: 20 },
  ]

  const dataBar = etapas.map((e, i) => ({
    name: e.sigla,
    valor: filtro === 'volumen' ? e.cantidad : filtro === 'conversion' ? (e.conversion ?? 100) : (e.tiempo ?? 0),
    color: COLORES[i],
  }))

  const label = filtro === 'volumen' ? 'Cantidad de leads' : filtro === 'conversion' ? 'Tasa de conversión (%)' : 'Días promedio en etapa'

  const consultarIA = async (pregunta?: string) => {
    setLoadingIA(true)
    setProyeccionIA('')
    const contexto = `
Datos del CRM — ${entidadId}:
Indicadores del día: USD = $${Math.round(usd).toLocaleString('es-CL')} CLP · UF = $${Math.round(uf).toLocaleString('es-CL')} CLP
PIPELINE ACTUAL:
${leadsConMonto.map(l => `- ${l.empresa}: Setup $${l.setup.toLocaleString('es-CL')} | Mensual $${l.mensual.toLocaleString('es-CL')} — Estado: ${l.estado} — Prob: ${l.probabilidad}%`).join('\n')}
MÉTRICAS:
- Pipeline total anual: ${fmtFull(pipelineTotal)}
- Revenue esperado mes actual: ${fmtFull(Math.round(revenueEsperadoMes1))}
- Revenue recurrente mensual: ${fmtFull(Math.round(revenueRecurrenteMensual))}
- Revenue anual esperado: ${fmtFull(Math.round(revenueAnualEsperado))}
- Total leads: ${totalLeads}
    `.trim()
    const mensajeFinal = pregunta || `Analiza este pipeline y dime:
1. ¿Cuánto revenue puedo esperar este mes en CLP, USD y UF?
2. ¿Cuáles son los leads con mayor impacto en revenue recurrente?
3. ¿Qué acciones concretas recomendas para maximizar el cierre este mes?`
    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: mensajeFinal, entidad: entidadId, tipo: 'proyeccion', contexto })
      })
      const data = await res.json()
      setProyeccionIA(data.response)
    } catch { setProyeccionIA('Error al conectar con la IA.') }
    setLoadingIA(false)
  }

  // Botones toggle de moneda — reutilizable
  const MonedaToggle = () => (
    <div style={{ display: 'flex', gap: 4, background: '#f5f5f5', borderRadius: 8, padding: 3 }}>
      {(['CLP', 'USD', 'UF'] as Moneda[]).map(m => (
        <button key={m} onClick={() => setMoneda(m)}
          disabled={loadingIndicadores || (m !== 'CLP' && errorIndicadores)}
          style={{
            border: 'none', borderRadius: 6, padding: '5px 12px', fontSize: 11,
            cursor: loadingIndicadores || (m !== 'CLP' && errorIndicadores) ? 'not-allowed' : 'pointer',
            background: moneda === m ? color : 'transparent',
            color: moneda === m ? '#fff' : '#666',
            fontWeight: moneda === m ? 700 : 400,
            transition: 'all 0.15s',
            opacity: (m !== 'CLP' && errorIndicadores) ? 0.4 : 1,
          }}>
          {m}
        </button>
      ))}
    </div>
  )

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#aaa' }}>Cargando reportes...</div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', flexDirection: isMobile ? 'column' : 'row', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0, fontWeight: 600, color: '#1a1a2e', fontSize: isMobile ? 16 : 18 }}>Reportes y proyección financiera</h3>
          <p style={{ margin: 0, color: '#888', fontSize: 13 }}>Funnel de ventas + proyección mensualizada con IA</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Indicadores */}
          {loadingIndicadores && (
            <div style={{ fontSize: 11, color: '#aaa' }}>Cargando indicadores...</div>
          )}
          {!loadingIndicadores && errorIndicadores && (
            <div style={{ fontSize: 11, color: '#dc3545', background: '#fff5f5', borderRadius: 8, padding: '4px 10px' }}>
              ⚠ Sin indicadores
            </div>
          )}
          {!loadingIndicadores && !errorIndicadores && uf > 0 && usd > 0 && (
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
          {/* Toggle moneda */}
          <MonedaToggle />
          {/* Filtros funnel */}
          {(['volumen', 'conversion', 'tiempo'] as Filtro[]).map(f => (
            <button key={f} onClick={() => setFiltro(f)}
              style={{ border: `1px solid ${filtro === f ? color : '#e8e8e8'}`, borderRadius: 8, padding: isMobile ? '5px 10px' : '6px 14px', fontSize: 11, cursor: 'pointer', background: filtro === f ? color : '#fff', color: filtro === f ? '#fff' : '#555', fontWeight: filtro === f ? 600 : 400 }}>
              {f === 'volumen' ? 'Vol.' : f === 'conversion' ? 'Conv.' : 'Tiempo'}
            </button>
          ))}
        </div>
      </div>

      {/* Etapas del funnel */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(3, 1fr)' : isTablet ? 'repeat(3, 1fr)' : 'repeat(6, 1fr)', gap: isMobile ? 8 : 12 }}>
        {etapas.map((e, i) => (
          <div key={e.sigla} style={{ background: '#fff', borderRadius: 10, padding: isMobile ? 12 : 16, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', borderTop: `3px solid ${COLORES[i]}`, textAlign: 'center' }}>
            <div style={{ fontSize: 10, color: COLORES[i], fontWeight: 700, marginBottom: 2 }}>{e.sigla}</div>
            <div style={{ fontSize: isMobile ? 18 : 22, fontWeight: 700, color: '#1a1a2e' }}>{e.cantidad}</div>
            {!isMobile && <div style={{ fontSize: 10, color: '#888', marginBottom: 4 }}>{e.nombre}</div>}
            {e.conversion !== null && !isMobile && <div style={{ fontSize: 10, color: '#aaa' }}>Conv: <span style={{ color: COLORES[i], fontWeight: 600 }}>{e.conversion}%</span></div>}
          </div>
        ))}
      </div>

      {/* Gráfico funnel */}
      <div style={{ background: '#fff', borderRadius: 10, padding: isMobile ? 14 : 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
        <div style={{ fontWeight: 600, marginBottom: 12, fontSize: 13, color: '#333' }}>{label}</div>
        <ResponsiveContainer width="100%" height={isMobile ? 160 : 200}>
          <BarChart data={dataBar}>
            <XAxis dataKey="name" tick={{ fontSize: isMobile ? 10 : 12 }} />
            <YAxis tick={{ fontSize: isMobile ? 10 : 12 }} />
            <Tooltip />
            <Bar dataKey="valor" radius={[4, 4, 0, 0]}>
              {dataBar.map((entry, i) => <Cell key={i} fill={entry.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* KPIs financieros */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : isTablet ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: isMobile ? 8 : 12 }}>
        {[
          { label: 'Pipeline anual', color: '#0d6efd', sub: 'Setup + 12 meses', clp: pipelineTotal },
          { label: `Revenue ${MESES_NOMBRES[mesActual]}`, color: '#198754', sub: 'Setup + mensual', clp: revenueEsperadoMes1 },
          { label: 'Recurrente/mes', color: '#6f42c1', sub: 'Desde mes 2', clp: revenueRecurrenteMensual },
          { label: 'Revenue anual', color: '#fd7e14', sub: 'Ponderado', clp: revenueAnualEsperado },
        ].map((k, i) => (
          <div key={i} style={{ background: '#fff', borderRadius: 10, padding: isMobile ? 14 : 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', borderLeft: `4px solid ${k.color}` }}>
            <div style={{ fontSize: isMobile ? 11 : 13, color: '#888', marginBottom: 6 }}>{k.label}</div>
            <div style={{ fontSize: isMobile ? 14 : 18, fontWeight: 700, color: k.color }}>
              {fmtMoneda(Math.round(k.clp))}
            </div>
            {!isMobile && fmtSecundario(Math.round(k.clp)) && (
              <div style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>{fmtSecundario(Math.round(k.clp))}</div>
            )}
            <div style={{ fontSize: 10, color: '#bbb', marginTop: 2 }}>{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Nota modelo */}
      {!isMobile && (
        <div style={{ background: '#f0f9ff', borderRadius: 10, padding: 14, borderLeft: `4px solid ${color}`, fontSize: 12, color: '#444' }}>
          <strong style={{ color }}>Modelo:</strong> Mes 1 = Setup + Mensual. Mes 2+ = solo recurrente. Ponderado por probabilidad.
          {uf > 0 && usd > 0 && (
            <span style={{ marginLeft: 12, color: '#888', fontSize: 11 }}>
              UF: ${Math.round(uf).toLocaleString('es-CL')} · USD: ${Math.round(usd).toLocaleString('es-CL')}
            </span>
          )}
        </div>
      )}

      {/* Proyección mensual */}
      <div style={{ background: '#fff', borderRadius: 10, padding: isMobile ? 14 : 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
        <div style={{ fontWeight: 600, marginBottom: 4, fontSize: 13, color: '#333' }}>
          Proyección — próximos 6 meses
        </div>
        <div style={{ fontSize: 11, color: '#888', marginBottom: 12 }}>
          Desde {MESES_NOMBRES[mesActual]} (mes 1 incluye setup)
        </div>
        <ResponsiveContainer width="100%" height={isMobile ? 180 : 220}>
          <LineChart data={proyeccionPorMes}>
            <XAxis dataKey="mes" tick={{ fontSize: isMobile ? 10 : 12 }} />
            <YAxis tick={{ fontSize: isMobile ? 10 : 12 }} tickFormatter={v => fmt(Number(v))} />
            <Tooltip formatter={(v) => fmtMoneda(Number(v))} />
            <Line type="monotone" dataKey="optimista" stroke="#198754" strokeWidth={2} dot={false} name="Optimista" />
            <Line type="monotone" dataKey="esperado" stroke={color} strokeWidth={2.5} dot={false} name="Esperado" />
            <Line type="monotone" dataKey="pesimista" stroke="#fd7e14" strokeWidth={2} dot={false} strokeDasharray="5 5" name="Pesimista" />
          </LineChart>
        </ResponsiveContainer>
        <div style={{ display: 'flex', gap: 16, marginTop: 8, justifyContent: 'center' }}>
          {[['#198754', 'Optimista'], [color, 'Esperado'], ['#fd7e14', 'Pesimista']].map(([c, l]) => (
            <span key={l} style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 20, height: 2, background: c, display: 'inline-block' }} />{l}
            </span>
          ))}
        </div>
      </div>

      {/* Tabla detalle por mes */}
      <div style={{ background: '#fff', borderRadius: 10, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
        <div style={{ padding: '14px 16px', fontWeight: 600, fontSize: 13, color: '#333', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span>Detalle mensual</span>
          {!isMobile && <MonedaToggle />}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#fafafa' }}>
                {['Mes', 'Pesimista', 'Esperado', 'Optimista', ...(isMobile ? [] : ['Equivalencia', 'Nota'])].map(h => (
                  <th key={h} style={{ padding: '8px 14px', textAlign: 'left', color: '#888', fontWeight: 500, whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {proyeccionPorMes.map((m, i) => (
                <tr key={m.mes} style={{ borderTop: '1px solid #f0f0f0', background: i === 0 ? color + '08' : 'transparent' }}>
                  <td style={{ padding: '10px 14px', fontWeight: i === 0 ? 700 : 400, color: i === 0 ? color : '#333', whiteSpace: 'nowrap' }}>
                    {m.mes} {i === 0 && !isMobile && <span style={{ fontSize: 10, background: color + '20', color, borderRadius: 20, padding: '1px 6px', marginLeft: 4 }}>actual</span>}
                  </td>
                  <td style={{ padding: '10px 14px', color: '#fd7e14' }}>{fmtMoneda(m.pesimista)}</td>
                  <td style={{ padding: '10px 14px', color, fontWeight: 600 }}>{fmtMoneda(m.esperado)}</td>
                  <td style={{ padding: '10px 14px', color: '#198754' }}>{fmtMoneda(m.optimista)}</td>
                  {!isMobile && (
                    <>
                      <td style={{ padding: '10px 14px', color: '#aaa', fontSize: 11 }}>{fmtSecundario(m.esperado) || '—'}</td>
                      <td style={{ padding: '10px 14px', color: '#aaa', fontSize: 11 }}>{i === 0 ? 'Setup + mensual' : 'Recurrente'}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pipeline por lead */}
      {leadsConMonto.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 10, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px', fontWeight: 600, fontSize: 13, color: '#333', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span>Pipeline por lead</span>
            {!isMobile && <MonedaToggle />}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#fafafa' }}>
                  {[
                    'Empresa', 'Estado',
                    ...(isMobile ? [] : ['Setup', 'Mensual']),
                    'Mes 1', 'Prob.',
                    'Esp. mes 1',
                    ...(isMobile ? [] : ['Recurrente esp.', 'Equiv.']),
                  ].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#888', fontWeight: 500, whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leadsConMonto.sort((a, b) => (b.montoMes1 * b.probabilidad) - (a.montoMes1 * a.probabilidad)).map((l, i) => {
                  const espMes1 = Math.round(l.montoMes1 * l.probabilidad / 100)
                  return (
                    <tr key={i} style={{ borderTop: '1px solid #f0f0f0' }}>
                      <td style={{ padding: '10px 12px', color: '#333', fontWeight: 500, maxWidth: isMobile ? 120 : 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.empresa}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{ fontSize: 11, background: '#f0f0f0', borderRadius: 20, padding: '2px 8px', color: '#555', whiteSpace: 'nowrap' }}>{l.estado}</span>
                      </td>
                      {!isMobile && (
                        <>
                          <td style={{ padding: '10px 12px', color: '#666' }}>{l.setup > 0 ? fmtMoneda(l.setup) : '—'}</td>
                          <td style={{ padding: '10px 12px', color: '#666' }}>{l.mensual > 0 ? fmtMoneda(l.mensual) : '—'}</td>
                        </>
                      )}
                      <td style={{ padding: '10px 12px', color: '#333', fontWeight: 600 }}>{fmtMoneda(l.montoMes1)}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          {!isMobile && (
                            <div style={{ width: 40, height: 5, background: '#f0f0f0', borderRadius: 3, overflow: 'hidden' }}>
                              <div style={{ width: `${l.probabilidad}%`, height: '100%', background: l.probabilidad >= 75 ? '#198754' : l.probabilidad >= 50 ? color : '#fd7e14', borderRadius: 3 }} />
                            </div>
                          )}
                          <span style={{ fontSize: 11, color: '#666' }}>{l.probabilidad}%</span>
                        </div>
                      </td>
                      <td style={{ padding: '10px 12px', color: '#198754', fontWeight: 600 }}>{fmtMoneda(espMes1)}</td>
                      {!isMobile && (
                        <>
                          <td style={{ padding: '10px 12px', color: '#6f42c1', fontWeight: 600 }}>
                            {l.mensual > 0 ? fmtMoneda(Math.round(l.montoMes2plus * l.probabilidad / 100)) : '—'}
                          </td>
                          <td style={{ padding: '10px 12px', color: '#aaa', fontSize: 11 }}>
                            {fmtSecundario(espMes1) || '—'}
                          </td>
                        </>
                      )}
                    </tr>
                  )
                })}
                <tr style={{ borderTop: '2px solid #e8e8e8', background: '#fafafa' }}>
                  <td colSpan={isMobile ? 2 : 4} style={{ padding: '10px 12px', fontWeight: 700, color: '#1a1a2e' }}>TOTAL</td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: '#1a1a2e' }}>
                    {fmtMoneda(leadsConMonto.reduce((s, l) => s + l.montoMes1, 0))}
                  </td>
                  <td />
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: '#198754' }}>
                    {fmtMoneda(Math.round(revenueEsperadoMes1))}
                  </td>
                  {!isMobile && (
                    <>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: '#6f42c1' }}>
                        {fmtMoneda(Math.round(revenueRecurrenteMensual))}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#aaa', fontSize: 11 }}>
                        {fmtSecundario(Math.round(revenueEsperadoMes1)) || '—'}
                      </td>
                    </>
                  )}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Asistente IA */}
      <div style={{ background: '#1a1a2e', borderRadius: 12, padding: isMobile ? 16 : 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ color: '#fff', fontWeight: 600, fontSize: isMobile ? 14 : 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color, fontSize: 18 }}>✦</span> Análisis con IA
            </div>
            {!isMobile && <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 4 }}>Setup + Mensual en CLP, USD y UF</div>}
          </div>
          <button onClick={() => consultarIA()} disabled={loadingIA}
            style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '8px 16px', cursor: loadingIA ? 'not-allowed' : 'pointer', fontSize: 12, fontWeight: 600, opacity: loadingIA ? 0.7 : 1 }}>
            {loadingIA ? 'Analizando...' : '✦ Analizar'}
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {[
            '¿Cuánto voy a facturar este mes en USD?',
            '¿Cuál lead tiene mayor impacto en recurrente?',
            ...(isMobile ? [] : ['¿Qué leads están en riesgo?', '¿Proyección anual en UF?'])
          ].map(q => (
            <button key={q} onClick={() => consultarIA(q)}
              style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.8)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 20, padding: '5px 12px', fontSize: 11, cursor: 'pointer' }}>
              {q}
            </button>
          ))}
        </div>
        {proyeccionIA ? (
          <div style={{ background: 'rgba(255,255,255,0.07)', borderRadius: 10, padding: isMobile ? 14 : 20, marginBottom: 14 }}>
            <div style={{ color: 'rgba(255,255,255,0.9)', fontSize: 13, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{proyeccionIA}</div>
          </div>
        ) : !loadingIA && (
          <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: 16, textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: 12 }}>
            Haz clic en "Analizar" para obtener proyecciones con IA
          </div>
        )}
        {loadingIA && (
          <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: 16, textAlign: 'center', color: 'rgba(255,255,255,0.5)', fontSize: 12 }}>
            Analizando tu pipeline...
          </div>
        )}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input value={preguntaCustom} onChange={e => setPreguntaCustom(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && preguntaCustom.trim() && consultarIA(preguntaCustom)}
            placeholder="Haz una pregunta..."
            style={{ flex: 1, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, padding: '10px 12px', fontSize: 13, color: '#fff', outline: 'none' }} />
          <button onClick={() => preguntaCustom.trim() && consultarIA(preguntaCustom)} disabled={loadingIA || !preguntaCustom.trim()}
            style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '10px 14px', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
            →
          </button>
        </div>
      </div>

    </div>
  )
}