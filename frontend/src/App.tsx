import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import AsistenteGlobal from './components/AsistenteGlobal'
import Kanban from './pages/Kanban'
import Funnel from './pages/Funnel'
import Login from './pages/Login'
import LeadDetalle from './pages/LeadDetalle'
import Agenda from './pages/Agenda'
import NuevoLead from './pages/NuevoLead'
import Configuracion from './pages/Configuracion'
import Forecast from './pages/Forecast'
import Importar from './pages/Importar'
import Tabla from './pages/Tabla'

// DEMO: 6 empresas genéricas (deben coincidir con mockApi.ts,
// Configuracion.tsx, Importar.tsx, Agenda.tsx, NuevoLead.tsx y LeadDetalle.tsx)
const entidades = [
  { id: 'empresa1', nombre: 'Empresa Uno',    tipo: 'leads', descripcion: 'Software SaaS B2B',            color: '#0d6efd' },
  { id: 'empresa2', nombre: 'Empresa Dos',    tipo: 'leads', descripcion: 'Consultoría e implementación', color: '#6f42c1' },
  { id: 'empresa3', nombre: 'Empresa Tres',   tipo: 'leads', descripcion: 'Servicios por suscripción',    color: '#198754' },
  { id: 'empresa4', nombre: 'Empresa Cuatro', tipo: 'leads', descripcion: 'Desarrollo de software',       color: '#fd7e14' },
  { id: 'empresa5', nombre: 'Empresa Cinco',  tipo: 'leads', descripcion: 'Auditoría y capacitación',     color: '#dc3545' },
  { id: 'empresa6', nombre: 'Empresa Seis',   tipo: 'leads', descripcion: 'Distribución de productos',    color: '#20c997' },
]

const datosHallazgos = {
  kpis: [
    { label: 'Hallazgos totales', valor: 0 },
    { label: 'En revisión', valor: 0 },
    { label: 'Resueltos', valor: 0 },
    { label: 'Críticos', valor: 0 },
  ],
  pie: [] as { name: string; value: number }[],
  bar: [
    { mes: 'Nov', leads: 0 }, { mes: 'Dic', leads: 0 }, { mes: 'Ene', leads: 0 },
    { mes: 'Feb', leads: 0 }, { mes: 'Mar', leads: 0 }, { mes: 'Abr', leads: 0 },
  ],
  tabla: [] as { nombre: string; contacto: string; estado: string; fecha: string }[],
}

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const PIE_COLORS = ['#0d6efd', '#6f42c1', '#0dcaf0', '#198754', '#dc3545', '#fd7e14', '#20c997', '#6610f2']

const badgeColor: Record<string, string> = {
  // Estados del pipeline actual
  'Lead': '#0d6efd', 'MQL': '#0dcaf0', 'SQL': '#6f42c1', 'SAL': '#fd7e14',
  'Evaluación de Opciones': '#ffc107', 'Resolución de Dudas': '#20c997',
  'Comité de Compras': '#6610f2', 'Adjudicación': '#198754',
  // Estados heredados
  'Nuevo': '#0d6efd', 'Seguimiento': '#ffc107', 'Propuesta': '#0dcaf0',
  'Cerrado ganado': '#198754', 'Cerrado perdido': '#dc3545', 'Crítico': '#dc3545',
  'En revisión': '#ffc107', 'Resuelto': '#198754', 'Llamada inicial': '#0d6efd',
  'Volver a llamar': '#fd7e14', 'Reunión agendada': '#6f42c1',
  'Presentación inicial': '#0dcaf0', 'Propuesta enviada': '#ffc107',
}

const navItems = ['Dashboard', 'Registros', 'Pipeline', 'Reportes', 'Tabla', 'Forecast', 'Importar', 'Configuración']
const API = import.meta.env.VITE_API_URL || ''

const limpiarSesion = () => {
  localStorage.removeItem('crm_usuario')
  localStorage.removeItem('crm_token')
  localStorage.removeItem('crm_entidad')
}

function useWindowSize() {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight })
  useEffect(() => {
    const handler = () => setSize({ width: window.innerWidth, height: window.innerHeight })
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  return size
}

export default function App() {
  const { width } = useWindowSize()
  const isMobile = width < 768
  const isTablet = width < 1024

  const [usuario, setUsuario] = useState<{ name: string; email: string; role: string; entidades: string[] } | null>(null)
  const [verAgenda, setVerAgenda] = useState(false)
  const [entidadId, setEntidadId] = useState<string | null>(null)
  const [activeNav, setActiveNav] = useState('Dashboard')
  const [mostrarNuevoLead, setMostrarNuevoLead] = useState(false)
  const [leadsReales, setLeadsReales] = useState<any[]>([])
  const [sidebarAbierto, setSidebarAbierto] = useState(false)

  useEffect(() => {
    try {
      const usuarioGuardado = localStorage.getItem('crm_usuario')
      const entidadGuardada = localStorage.getItem('crm_entidad')
      if (usuarioGuardado) {
        setUsuario(JSON.parse(usuarioGuardado))
        setVerAgenda(false)
        if (entidadGuardada) {
          setEntidadId(entidadGuardada)
          setActiveNav('Dashboard')
        }
      }
    } catch {
      limpiarSesion()
    }
  }, [])

  const entidad = entidades.find(e => e.id === entidadId)

  useEffect(() => {
    if (entidadId) fetchLeadsReales()
  }, [entidadId, activeNav])

  useEffect(() => {
    if (entidadId) localStorage.setItem('crm_entidad', entidadId)
  }, [entidadId])

  useEffect(() => {
    if (isMobile) setSidebarAbierto(false)
  }, [activeNav])

  const fetchLeadsReales = async () => {
    try {
      const res = await fetch(`${API}/api/leads?entidadId=${entidadId}`)
      const data = await res.json()
      setLeadsReales(data)
    } catch (e) { console.error('Error:', e) }
  }

  const registrarLog = async (email: string, accion: string, detalle?: string, eid?: string | null) => {
    try {
      await fetch(`${API}/api/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, accion, detalle, entidadId: eid ?? entidadId ?? null })
      })
    } catch (e) { console.error('Error registrando log:', e) }
  }

  const cerrarSesion = () => {
    if (usuario) registrarLog(usuario.email, 'LOGOUT', 'Cerró sesión', null)
    limpiarSesion()
    setUsuario(null)
    setEntidadId(null)
    setVerAgenda(false)
  }

  const estadosCount = (estado: string) => leadsReales.filter(l => l.estado === estado).length

  const datos = entidad?.tipo === 'hallazgos' ? datosHallazgos : {
    // DEMO: KPIs adaptados a los estados del pipeline actual (Lead → Adjudicación)
    kpis: [
      { label: 'Leads totales', valor: leadsReales.length },
      { label: 'En pipeline', valor: leadsReales.filter(l => l.embudo === 'pipeline').length },
      { label: 'En negociación', valor: leadsReales.filter(l => ['Evaluación de Opciones', 'Resolución de Dudas', 'Comité de Compras'].includes(l.estado)).length },
      { label: 'Adjudicados', valor: estadosCount('Adjudicación') },
    ],
    // DEMO: pie dinámico — agrupa por los estados realmente presentes en los leads
    pie: Object.entries(
      leadsReales.reduce((acc: Record<string, number>, l: any) => {
        const e = l.estado || 'Sin estado'
        acc[e] = (acc[e] || 0) + 1
        return acc
      }, {})
    ).map(([name, value]) => ({ name, value: value as number }))
      .filter(p => p.value > 0) as { name: string; value: number }[],
    bar: MESES_CORTOS.map((mes, i) => ({
      mes,
      leads: leadsReales.filter(l => new Date(l.createdAt).getMonth() === i).length
    })),
    tabla: leadsReales.slice(0, 5).map(l => ({
      nombre: l.empresa,
      contacto: l.contacto,
      estado: l.estado,
      fecha: l.fecha || new Date(l.createdAt).toLocaleDateString('es-CL')
    })) as { nombre: string; contacto: string; estado: string; fecha: string }[]
  }

  if (!usuario) {
    return <Login onLogin={(u, token) => {
      setUsuario(u)
      setVerAgenda(false)
      localStorage.setItem('crm_usuario', JSON.stringify(u))
      localStorage.setItem('crm_token', token)
      registrarLog(u.email, 'LOGIN', 'Inicio de sesión exitoso', null)
    }} />
  }

  if (verAgenda) {
    return (
      <Agenda
        onEntrar={() => setVerAgenda(false)}
        entidadesFiltro={usuario.role === 'superadmin' ? [] : usuario.entidades}
      />
    )
  }

if (!entidadId) {
    const cols = isMobile ? 2 : isTablet ? 3 : 4
    const visibles = entidades.filter(e => usuario.role === 'superadmin' || usuario.entidades.includes(e.id))
    const resto = visibles.length % cols
    const relleno = resto === 0 ? 0 : cols - resto
    const items: (typeof entidades[0] | null)[] = [...visibles, ...Array(relleno).fill(null)]
    const cardWidth = `calc(${100 / cols}% - ${Math.ceil(16 * (cols - 1) / cols)}px)`

    return (
      <div style={{ minHeight: '100vh', background: '#f0f2f5', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h1 style={{ fontWeight: 700, fontSize: isMobile ? 24 : 32, color: '#1a1a2e' }}>Plataforma CRM</h1>
          <p style={{ color: '#666', fontSize: isMobile ? 14 : 16 }}>Selecciona la empresa para ingresar a su dashboard</p>
          <span style={{ display: 'inline-block', marginTop: 4, background: '#6f42c122', color: '#6f42c1', borderRadius: 20, padding: '4px 14px', fontSize: 12, fontWeight: 600 }}>
            🎭 Versión demo — datos de ejemplo
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, maxWidth: 900, width: '100%' }}>
          {items.map((e, i) => e ? (
            <div
              key={e.id}
              onClick={() => {
                setEntidadId(e.id)
                setActiveNav('Dashboard')
                registrarLog(usuario.email, 'ACCESO_ENTIDAD', `Accedió a ${e.nombre}`, e.id)
              }}
              style={{
                width: cardWidth,
                boxSizing: 'border-box',
                minHeight: 160,
                background: '#fff',
                borderRadius: 12,
                padding: isMobile ? 20 : 28,
                cursor: 'pointer',
                borderTop: `4px solid ${e.color}`,
                boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <h4 style={{ color: e.color, fontWeight: 700, marginBottom: 8, fontSize: e.nombre.length > 12 ? 13 : 15, lineHeight: 1.3 }}>{e.nombre}</h4>
                <p style={{ color: '#666', fontSize: 14, marginBottom: 0 }}>{e.descripcion}</p>
              </div>
              <span style={{
                marginTop: 16,
                background: e.color,
                color: '#fff',
                borderRadius: 20,
                padding: '3px 12px',
                fontSize: 12,
                alignSelf: 'flex-start',
              }}>
                {e.tipo === 'leads' ? 'CRM Leads' : 'CRM Hallazgos'}
              </span>
            </div>
          ) : (
            <div key={`empty-${i}`} style={{ width: cardWidth, boxSizing: 'border-box', minHeight: 160, visibility: 'hidden' }} />
          ))}
        </div>

        <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button onClick={() => setVerAgenda(true)}
            style={{ background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontSize: 13 }}>
            📅 Ver agenda global
          </button>
          <button onClick={cerrarSesion}
            style={{ background: '#fff', color: '#888', border: '1px solid #e8e8e8', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontSize: 13 }}>
            Cerrar sesión
          </button>
        </div>
        <p style={{ color: '#aaa', marginTop: 24, fontSize: 13 }}>CRM Template · Proyecto de portafolio · 2026</p>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f0f2f5', fontFamily: 'sans-serif' }}>

      {isMobile && sidebarAbierto && (
        <div onClick={() => setSidebarAbierto(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 40 }} />
      )}

      {/* Sidebar */}
      <div style={{
        width: 220, background: '#1a1a2e', display: 'flex', flexDirection: 'column',
        ...(isMobile ? {
          position: 'fixed', top: 0, left: sidebarAbierto ? 0 : -220,
          height: '100vh', zIndex: 50, transition: 'left 0.25s ease',
        } : {
          position: 'fixed', top: 0, left: 0, height: '100vh', zIndex: 20,
        })
      }}>
        <div style={{ padding: '24px 20px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: 18 }}>{entidad!.nombre}</div>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 4 }}>
            {entidad!.tipo === 'leads' ? 'CRM Leads' : 'CRM Hallazgos'}
          </div>
        </div>
        <nav style={{ flex: 1, padding: '16px 0', overflowY: 'auto' }}>
          {navItems.map(item => (
            <div key={item} onClick={() => {
              setActiveNav(item)
              registrarLog(usuario.email, 'NAVEGACION', `Navegó a ${item}`)
            }}
              style={{
                padding: '12px 20px', cursor: 'pointer',
                color: activeNav === item ? '#fff' : 'rgba(255,255,255,0.55)',
                background: activeNav === item ? `${entidad!.color}33` : 'transparent',
                borderLeft: activeNav === item ? `3px solid ${entidad!.color}` : '3px solid transparent',
                fontSize: 14, transition: 'all 0.15s',
              }}>
              {item}
            </div>
          ))}
        </nav>
        <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>{usuario.name}</div>
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, marginBottom: 4 }}>{usuario.email}</div>
          <div onClick={() => setVerAgenda(true)} style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, cursor: 'pointer' }}>
            📅 Agenda global
          </div>
          <div onClick={() => {
            registrarLog(usuario.email, 'CAMBIO_ENTIDAD', `Cambió de ${entidad?.nombre}`, null)
            localStorage.removeItem('crm_entidad')
            setEntidadId(null)
          }} style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, cursor: 'pointer' }}>
            ← Cambiar empresa
          </div>
          <div onClick={cerrarSesion} style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, cursor: 'pointer' }}>
            Cerrar sesión
          </div>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'auto', minWidth: 0, marginLeft: isMobile ? 0 : 220 }}>

        {/* Topbar */}
        <div style={{
          background: '#fff', padding: isMobile ? '12px 16px' : '16px 28px',
          borderBottom: '1px solid #e8e8e8', display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', position: isMobile ? 'sticky' : 'relative', top: 0, zIndex: 30,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {isMobile && (
              <button onClick={() => setSidebarAbierto(true)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, fontSize: 20, color: '#1a1a2e' }}>
                ☰
              </button>
            )}
            <h2 style={{ margin: 0, fontSize: isMobile ? 16 : 20, fontWeight: 600, color: '#1a1a2e' }}>{activeNav}</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 12 }}>
            {!isMobile && (
              <span style={{ fontSize: 13, color: '#888' }}>Hoy: {new Date().toLocaleDateString('es-CL')}</span>
            )}
            {(activeNav === 'Dashboard' || activeNav === 'Registros' || activeNav === 'Pipeline') && (
              <button onClick={() => setMostrarNuevoLead(true)}
                style={{ background: entidad!.color, color: '#fff', border: 'none', borderRadius: 8, padding: isMobile ? '7px 12px' : '8px 16px', cursor: 'pointer', fontSize: isMobile ? 12 : 13, fontWeight: 500 }}>
                + {isMobile ? 'Nuevo' : 'Nuevo lead'}
              </button>
            )}
            <div style={{ width: 34, height: 34, borderRadius: '50%', background: entidad!.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, flexShrink: 0 }}>
              {usuario.name.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>

        {/* Bottom nav móvil */}
        {isMobile && (
          <div style={{
            position: 'fixed', bottom: 0, left: 0, right: 0, background: '#fff',
            borderTop: '1px solid #e8e8e8', display: 'flex', zIndex: 30,
            boxShadow: '0 -2px 8px rgba(0,0,0,0.08)',
          }}>
            {['Dashboard', 'Registros', 'Pipeline', 'Reportes', 'Más'].map(item => {
              const esActivo = item === 'Más'
                ? ['Forecast', 'Importar', 'Configuración'].includes(activeNav)
                : activeNav === item
              return (
                <button key={item} onClick={() => {
                  if (item === 'Más') { setSidebarAbierto(true) }
                  else { setActiveNav(item); registrarLog(usuario.email, 'NAVEGACION', `Navegó a ${item}`) }
                }}
                  style={{
                    flex: 1, padding: '10px 4px', border: 'none', background: 'none', cursor: 'pointer',
                    fontSize: 10, color: esActivo ? entidad!.color : '#aaa', fontWeight: esActivo ? 700 : 400,
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                    borderTop: `2px solid ${esActivo ? entidad!.color : 'transparent'}`,
                  }}>
                  <span style={{ fontSize: 16 }}>
                    {item === 'Dashboard' ? '🏠' : item === 'Registros' ? '📋' : item === 'Pipeline' ? '🔀' : item === 'Reportes' ? '📊' : '⋯'}
                  </span>
                  {item}
                </button>
              )
            })}
          </div>
        )}

        {/* Contenido */}
        <div style={{
          padding: isMobile ? '16px 12px' : isTablet ? '20px 16px' : 24,
          paddingBottom: isMobile ? 80 : 24,
          display: 'flex', flexDirection: 'column', gap: 16,
        }}>

          {activeNav === 'Dashboard' && (
            <>
              {/* KPIs */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr 1fr' : isTablet ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                gap: isMobile ? 10 : 16,
              }}>
                {datos.kpis.map((k, i) => (
                  <div key={i} style={{ background: '#fff', borderRadius: 10, padding: isMobile ? '14px 16px' : '20px 24px', boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
                    <div style={{ fontSize: isMobile ? 22 : 28, fontWeight: 700, color: entidad!.color }}>{k.valor}</div>
                    <div style={{ fontSize: isMobile ? 11 : 13, color: '#888', marginTop: 4 }}>{k.label}</div>
                  </div>
                ))}
              </div>

              {/* Gráficos */}
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 2fr', gap: 16 }}>
                <div style={{ background: '#fff', borderRadius: 10, padding: 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
                  <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14, color: '#333' }}>Distribución por estado</div>
                  <ResponsiveContainer width="100%" height={isMobile ? 160 : 200}>
                    <PieChart>
                      <Pie data={datos.pie} cx="50%" cy="50%" innerRadius={isMobile ? 40 : 55} outerRadius={isMobile ? 65 : 85} dataKey="value">
                        {datos.pie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {datos.pie.map((p, i) => (
                      <span key={i} style={{ fontSize: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: PIE_COLORS[i % PIE_COLORS.length], display: 'inline-block', flexShrink: 0 }} />
                        {p.name}
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ background: '#fff', borderRadius: 10, padding: 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
                  <div style={{ fontWeight: 600, marginBottom: 16, fontSize: 14, color: '#333' }}>
                    {entidad!.tipo === 'leads' ? 'Leads por mes' : 'Hallazgos por mes'}
                  </div>
                  <ResponsiveContainer width="100%" height={isMobile ? 160 : 200}>
                    <BarChart data={datos.bar}>
                      <XAxis dataKey="mes" tick={{ fontSize: isMobile ? 10 : 12 }} />
                      <YAxis tick={{ fontSize: isMobile ? 10 : 12 }} />
                      <Tooltip />
                      <Bar dataKey="leads" fill={entidad!.color} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Tabla + placeholder IA */}
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '2fr 1fr', gap: 16 }}>
                <div style={{ background: '#fff', borderRadius: 10, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
                  <div style={{ padding: '16px 20px', fontWeight: 600, fontSize: 14, color: '#333', borderBottom: '1px solid #f0f0f0' }}>
                    {entidad!.tipo === 'leads' ? 'Leads recientes' : 'Hallazgos recientes'}
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                      <thead>
                        <tr style={{ background: '#fafafa' }}>
                          <th style={{ padding: '10px 16px', textAlign: 'left', color: '#888', fontWeight: 500, whiteSpace: 'nowrap' }}>
                            {entidad!.tipo === 'leads' ? 'Empresa' : 'Hallazgo'}
                          </th>
                          {!isMobile && (
                            <th style={{ padding: '10px 16px', textAlign: 'left', color: '#888', fontWeight: 500, whiteSpace: 'nowrap' }}>
                              {entidad!.tipo === 'leads' ? 'Contacto' : 'Área'}
                            </th>
                          )}
                          <th style={{ padding: '10px 16px', textAlign: 'left', color: '#888', fontWeight: 500, whiteSpace: 'nowrap' }}>Estado</th>
                          {!isMobile && (
                            <th style={{ padding: '10px 16px', textAlign: 'left', color: '#888', fontWeight: 500, whiteSpace: 'nowrap' }}>Fecha</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {datos.tabla.length === 0 ? (
                          <tr>
                            <td colSpan={isMobile ? 2 : 4} style={{ padding: '24px 16px', textAlign: 'center', color: '#aaa', fontSize: 13 }}>
                              Sin leads registrados aún
                            </td>
                          </tr>
                        ) : (
                          datos.tabla.map((f, i) => (
                            <tr key={i} style={{ borderTop: '1px solid #f0f0f0' }}>
                              <td style={{ padding: '10px 16px', color: '#333' }}>{f.nombre}</td>
                              {!isMobile && <td style={{ padding: '10px 16px', color: '#666' }}>{f.contacto}</td>}
                              <td style={{ padding: '10px 16px' }}>
                                <span style={{ background: (badgeColor[f.estado] || '#888') + '22', color: badgeColor[f.estado] || '#888', borderRadius: 20, padding: '3px 10px', fontSize: 11, fontWeight: 500, whiteSpace: 'nowrap' }}>
                                  {f.estado}
                                </span>
                              </td>
                              {!isMobile && <td style={{ padding: '10px 16px', color: '#aaa' }}>{f.fecha}</td>}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Placeholder Asistente IA */}
                <div style={{ background: '#fff', borderRadius: 10, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 }}>
                  <span style={{ color: entidad!.color, fontSize: 36 }}>✦</span>
                  <div style={{ fontWeight: 600, color: '#1a1a2e', fontSize: 14 }}>Asistente IA</div>
                  <div style={{ fontSize: 13, color: '#888', textAlign: 'center', lineHeight: 1.6 }}>
                    Disponible en el botón flotante<br />abajo a la derecha
                  </div>
                </div>
              </div>
            </>
          )}

          {activeNav === 'Registros' && <LeadDetalle color={entidad!.color} entidadId={entidadId!} usuario={usuario} />}
          {activeNav === 'Pipeline' && <Kanban color={entidad!.color} entidadId={entidadId!} usuario={usuario} />}
          {activeNav === 'Reportes' && <Funnel color={entidad!.color} entidadId={entidadId!} />}
          {activeNav === 'Tabla' && <Tabla color={entidad!.color} entidadId={entidadId!} usuario={usuario} />}
          {activeNav === 'Forecast' && <Forecast color={entidad!.color} entidadId={entidadId!} usuario={usuario} />}
          {activeNav === 'Importar' && <Importar color={entidad!.color} entidadId={entidadId!} usuario={usuario} />}
          {activeNav === 'Configuración' && <Configuracion color={entidad!.color} usuarioActual={usuario} />}
        </div>
      </div>

      {/* Asistente global flotante */}
      {entidadId && usuario && (
        <AsistenteGlobal
          color={entidad!.color}
          entidadId={entidadId}
          userEmail={usuario.email}
          isMobile={isMobile}
        />
      )}

      {/* Modal nuevo lead */}
      {mostrarNuevoLead && (
        <NuevoLead
          color={entidad!.color}
          entidadId={entidadId!}
          rol={usuario.role}
          onCancelar={() => setMostrarNuevoLead(false)}
          onIrATabla={() => {
            setMostrarNuevoLead(false)
            setActiveNav('Tabla')
          }}
          onGuardar={async (lead) => {
            try {
              const res = await fetch(`${API}/api/leads`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  ...lead,
                  entidadId: entidadId!,
                  creadoPor: usuario.email,
                  embudo: 'sal',
                  canal: lead.origenLead,
                  monto: lead.montoAnual ? parseFloat(lead.montoAnual) : null,
                  montoSetup: lead.montoSetup ? parseFloat(lead.montoSetup) : null,
                  montoMensual: lead.montoMensual ? parseFloat(lead.montoMensual) : null,
                  montoAnual: lead.montoAnual ? parseFloat(lead.montoAnual) : null,
                  contacto2: lead.contacto2 || null,
                  email2: lead.email2 || null,
                  telefono2: lead.telefono2 || null,
                })
              })
              const nuevoLead = await res.json()
              if (lead.comentarios?.trim() && nuevoLead?.id) {
                await fetch(`${API}/api/leads/${nuevoLead.id}/bitacora`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ tipo: 'comentario', texto: lead.comentarios.trim(), autor: usuario.email, autorNombre: usuario.name })
                })
              }
              if (lead.proximoPaso?.trim() && nuevoLead?.id) {
                await fetch(`${API}/api/leads/${nuevoLead.id}/bitacora`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ tipo: 'proximoPaso', texto: lead.proximoPaso.trim(), autor: usuario.email, autorNombre: usuario.name })
                })
              }
              await registrarLog(usuario.email, 'CREAR_LEAD', `Lead creado: ${lead.empresa}`)
              fetchLeadsReales()
            } catch {
              alert('Error al guardar el lead')
              throw new Error('Error al guardar')
            }
          }}
        />
      )}
    </div>
  )
}