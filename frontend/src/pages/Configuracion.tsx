import { useState, useEffect } from 'react'

interface Usuario {
  id: string
  email: string
  name: string
  role: string
  entidades: string[]
  createdAt: string
  googleRefreshToken?: string
}

interface Log {
  id: string
  email: string
  accion: string
  detalle: string
  entidadId: string
  ip: string
  createdAt: string
}

interface Props {
  color: string
  usuarioActual: { email: string; role: string }
}

const ENTIDADES = [
  'empresa1', 'empresa2', 'empresa3',
  'empresa4', 'empresa5', 'empresa6'
]
const ACCIONES = ['LOGIN', 'LOGOUT', 'CREAR_LEAD', 'EDITAR_LEAD', 'NAVEGACION', 'ACCESO_ENTIDAD', 'CAMBIO_ENTIDAD']
const API = import.meta.env.VITE_API_URL

export default function Configuracion({ color, usuarioActual }: Props) {
  const [tab, setTab] = useState<'usuarios' | 'logs'>('usuarios')
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [logs, setLogs] = useState<Log[]>([])
  const [logsFiltrados, setLogsFiltrados] = useState<Log[]>([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [mostrarFormPassword, setMostrarFormPassword] = useState<string | null>(null)
  const [loadingU, setLoadingU] = useState(true)
  const [loadingL, setLoadingL] = useState(true)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'user', entidades: [] as string[] })
  const [formPassword, setFormPassword] = useState({ nueva: '', confirmar: '' })
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')

  const [filtroUsuario, setFiltroUsuario] = useState('')
  const [filtroAccion, setFiltroAccion] = useState('')
  const [filtroEntidad, setFiltroEntidad] = useState('')
  const [filtroFechaDesde, setFiltroFechaDesde] = useState('')
  const [filtroFechaHasta, setFiltroFechaHasta] = useState('')
  const [busquedaLog, setBusquedaLog] = useState('')

  useEffect(() => { fetchUsuarios(); fetchLogs() }, [])
  useEffect(() => { aplicarFiltros() }, [logs, filtroUsuario, filtroAccion, filtroEntidad, filtroFechaDesde, filtroFechaHasta, busquedaLog])

  const fetchUsuarios = async () => {
    setLoadingU(true)
    try {
      const res = await fetch(`${API}/api/auth/users`)
      const data = await res.json()
      setUsuarios(data)
    } catch (e) { console.error(e) }
    setLoadingU(false)
  }

  const fetchLogs = async () => {
    setLoadingL(true)
    try {
      const res = await fetch(`${API}/api/logs?limit=200`)
      const data = await res.json()
      setLogs(data)
    } catch (e) { console.error(e) }
    setLoadingL(false)
  }

  const aplicarFiltros = () => {
    let resultado = [...logs]
    if (filtroUsuario) resultado = resultado.filter(l => l.email === filtroUsuario)
    if (filtroAccion) resultado = resultado.filter(l => l.accion === filtroAccion)
    if (filtroEntidad) resultado = resultado.filter(l => l.entidadId === filtroEntidad)
    if (filtroFechaDesde) resultado = resultado.filter(l => new Date(l.createdAt) >= new Date(filtroFechaDesde))
    if (filtroFechaHasta) resultado = resultado.filter(l => new Date(l.createdAt) <= new Date(filtroFechaHasta + 'T23:59:59'))
    if (busquedaLog) resultado = resultado.filter(l =>
      l.email?.toLowerCase().includes(busquedaLog.toLowerCase()) ||
      l.detalle?.toLowerCase().includes(busquedaLog.toLowerCase()) ||
      l.accion?.toLowerCase().includes(busquedaLog.toLowerCase())
    )
    setLogsFiltrados(resultado)
  }

  const limpiarFiltros = () => {
    setFiltroUsuario(''); setFiltroAccion(''); setFiltroEntidad('')
    setFiltroFechaDesde(''); setFiltroFechaHasta(''); setBusquedaLog('')
  }

  const crearUsuario = async () => {
    if (!form.name || !form.email || !form.password) { setError('Nombre, email y contraseña son requeridos'); return }
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Error al crear usuario'); return }
      setExito(`Usuario ${form.email} creado correctamente`)
      setMostrarForm(false)
      setForm({ name: '', email: '', password: '', role: 'user', entidades: [] })
      fetchUsuarios()
      setTimeout(() => setExito(''), 3000)
    } catch { setError('Error al conectar con el servidor') }
  }

  const eliminarUsuario = async (id: string, email: string) => {
    if (!confirm(`¿Eliminar al usuario ${email}?`)) return
    try {
      await fetch(`${API}/api/auth/users/${id}`, { method: 'DELETE' })
      fetchUsuarios()
    } catch { console.error('Error eliminando usuario') }
  }

  const cambiarPassword = async (id: string) => {
    if (!formPassword.nueva || !formPassword.confirmar) { setError('Completa ambos campos'); return }
    if (formPassword.nueva !== formPassword.confirmar) { setError('Las contraseñas no coinciden'); return }
    if (formPassword.nueva.length < 6) { setError('Mínimo 6 caracteres'); return }
    try {
      const res = await fetch(`${API}/api/auth/users/${id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: formPassword.nueva })
      })
      if (!res.ok) { setError('Error al cambiar contraseña'); return }
      setExito('Contraseña actualizada correctamente')
      setMostrarFormPassword(null)
      setFormPassword({ nueva: '', confirmar: '' })
      setTimeout(() => setExito(''), 3000)
    } catch { setError('Error al conectar con el servidor') }
  }

  const toggleEntidad = (e: string) => {
    setForm(prev => ({
      ...prev,
      entidades: prev.entidades.includes(e) ? prev.entidades.filter(x => x !== e) : [...prev.entidades, e]
    }))
  }

  const accionColor = (accion: string) => {
    switch (accion) {
      case 'LOGIN': return { bg: '#d1fae5', color: '#065f46' }
      case 'LOGOUT': return { bg: '#fff5f5', color: '#dc3545' }
      case 'CREAR_LEAD': return { bg: '#e8f4fd', color: '#0c447c' }
      case 'EDITAR_LEAD': return { bg: '#fff3cd', color: '#856404' }
      case 'ACCESO_ENTIDAD': return { bg: '#EEEDFE', color: '#534AB7' }
      case 'CAMBIO_ENTIDAD': return { bg: '#fdf0ff', color: '#9333ea' }
      default: return { bg: '#f0f0f0', color: '#555' }
    }
  }

  const usuariosUnicos = [...new Set(logs.map(l => l.email).filter(Boolean))]
  const esSuperadmin = usuarioActual.role === 'superadmin'
  const usuarioLogueado = usuarios.find(u => u.email === usuarioActual.email)
  const googleConectado = !!usuarioLogueado?.googleRefreshToken

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ margin: 0, fontWeight: 600, color: '#1a1a2e' }}>Configuración</h3>
          <p style={{ margin: 0, color: '#888', fontSize: 13 }}>Administración del sistema</p>
        </div>
      </div>

      {/* Google Calendar — visible para todos los usuarios */}
      <div style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #4285f4' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1a2e', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 18 }}>📅</span> Google Calendar
            </div>
            <div style={{ fontSize: 13, color: '#888' }}>
              {googleConectado
                ? 'Tu cuenta de Google Calendar está conectada. Los recordatorios se sincronizan automáticamente.'
                : 'Conecta tu Google Calendar para sincronizar recordatorios automáticamente.'}
            </div>
          </div>
          <div style={{ flexShrink: 0, marginLeft: 16 }}>
            {googleConectado ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 11, background: '#d1fae5', color: '#065f46', borderRadius: 20, padding: '4px 12px', fontWeight: 600 }}>
                  ✓ Conectado
                </span>
                <button
                  onClick={() => window.location.href = `${API}/api/auth/google?email=${usuarioActual.email}`}
                  style={{ background: '#f0f0f0', color: '#555', border: '1px solid #e8e8e8', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 12 }}>
                  Reconectar
                </button>
              </div>
            ) : (
              <button
                onClick={() => window.location.href = `${API}/api/auth/google?email=${usuarioActual.email}`}
                style={{ background: '#4285f4', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 20px', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                Conectar con Google
              </button>
            )}
          </div>
        </div>
      </div>

      {!esSuperadmin && (
        <div style={{ background: '#fff3cd', borderRadius: 10, padding: 20, borderLeft: '4px solid #ffc107' }}>
          <div style={{ fontSize: 14, color: '#856404' }}>Solo el superadmin puede gestionar usuarios y ver logs.</div>
        </div>
      )}

      {esSuperadmin && (
        <>
          <div style={{ display: 'flex', borderBottom: '1px solid #e8e8e8' }}>
            {(['usuarios', 'logs'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                style={{ padding: '10px 24px', border: 'none', background: 'none', cursor: 'pointer', fontSize: 14, fontWeight: tab === t ? 600 : 400, color: tab === t ? color : '#888', borderBottom: `2px solid ${tab === t ? color : 'transparent'}` }}>
                {t === 'usuarios' ? 'Gestión de usuarios' : `Logs de sesiones ${logs.length > 0 ? `(${logsFiltrados.length}/${logs.length})` : ''}`}
              </button>
            ))}
          </div>

          {/* TAB USUARIOS */}
          {tab === 'usuarios' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button onClick={() => { setMostrarForm(true); setError('') }}
                  style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '8px 20px', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                  + Nuevo usuario
                </button>
              </div>

              {exito && (
                <div style={{ background: '#d1fae5', borderRadius: 8, padding: 12, fontSize: 13, color: '#065f46', borderLeft: '3px solid #10b981' }}>
                  {exito}
                </div>
              )}

              {mostrarForm && (
                <div style={{ background: '#fff', borderRadius: 12, padding: 24, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', border: `1px solid ${color}33` }}>
                  <h4 style={{ margin: '0 0 16px', color: '#1a1a2e' }}>Crear nuevo usuario</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                    {[['Nombre completo', 'name', 'text'], ['Email', 'email', 'email'], ['Contraseña', 'password', 'password']].map(([label, field, type]) => (
                      <div key={field} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <label style={{ fontSize: 13, fontWeight: 500, color: '#444' }}>{label}</label>
                        <input type={type} value={(form as any)[field]}
                          onChange={e => setForm(prev => ({ ...prev, [field]: e.target.value }))}
                          style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '9px 12px', fontSize: 14, outline: 'none' }} />
                      </div>
                    ))}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 13, fontWeight: 500, color: '#444' }}>Rol</label>
                      <select value={form.role} onChange={e => setForm(prev => ({ ...prev, role: e.target.value }))}
                        style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '9px 12px', fontSize: 14, outline: 'none', background: '#fff' }}>
                        <option value="user">Usuario</option>
                        <option value="superadmin">Superadmin</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ fontSize: 13, fontWeight: 500, color: '#444', display: 'block', marginBottom: 8 }}>Acceso a entidades</label>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {ENTIDADES.map(e => (
                        <button key={e} onClick={() => toggleEntidad(e)}
                          style={{ border: `1px solid ${form.entidades.includes(e) ? color : '#e8e8e8'}`, borderRadius: 20, padding: '4px 14px', fontSize: 12, cursor: 'pointer', background: form.entidades.includes(e) ? color : '#fff', color: form.entidades.includes(e) ? '#fff' : '#555' }}>
                          {e}
                        </button>
                      ))}
                    </div>
                  </div>
                  {error && <div style={{ background: '#fff5f5', border: '1px solid #ffcdd2', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#dc3545', marginBottom: 12 }}>{error}</div>}
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button onClick={() => { setMostrarForm(false); setError('') }}
                      style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '8px 20px', cursor: 'pointer', background: '#fff', fontSize: 13, color: '#555' }}>
                      Cancelar
                    </button>
                    <button onClick={crearUsuario}
                      style={{ background: '#198754', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 20px', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                      Crear usuario
                    </button>
                  </div>
                </div>
              )}

              <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#fafafa' }}>
                      {['Nombre', 'Email', 'Rol', 'Entidades', 'Google Cal', 'Creado', 'Acciones'].map(h => (
                        <th key={h} style={{ padding: '10px 20px', textAlign: 'left', color: '#888', fontWeight: 500 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {loadingU ? (
                      <tr><td colSpan={7} style={{ padding: 24, textAlign: 'center', color: '#aaa' }}>Cargando...</td></tr>
                    ) : usuarios.map(u => (
                      <>
                        <tr key={u.id} style={{ borderTop: '1px solid #f0f0f0' }}>
                          <td style={{ padding: '12px 20px', fontWeight: 500, color: '#1a1a2e' }}>{u.name}</td>
                          <td style={{ padding: '12px 20px', color: '#666' }}>{u.email}</td>
                          <td style={{ padding: '12px 20px' }}>
                            <span style={{ background: u.role === 'superadmin' ? '#1a1a2e' : color + '22', color: u.role === 'superadmin' ? '#fff' : color, borderRadius: 20, padding: '2px 10px', fontSize: 11, fontWeight: 500 }}>
                              {u.role}
                            </span>
                          </td>
                          <td style={{ padding: '12px 20px', color: '#666' }}>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {u.entidades?.map(e => (
                                <span key={e} style={{ background: '#f0f0f0', borderRadius: 10, padding: '1px 8px', fontSize: 11 }}>{e}</span>
                              ))}
                            </div>
                          </td>
                          <td style={{ padding: '12px 20px' }}>
                            {u.googleRefreshToken ? (
                              <span style={{ fontSize: 11, background: '#d1fae5', color: '#065f46', borderRadius: 20, padding: '2px 10px', fontWeight: 500 }}>✓ Conectado</span>
                            ) : (
                              <span style={{ fontSize: 11, background: '#f0f0f0', color: '#aaa', borderRadius: 20, padding: '2px 10px' }}>Sin conectar</span>
                            )}
                          </td>
                          <td style={{ padding: '12px 20px', color: '#aaa' }}>{new Date(u.createdAt).toLocaleDateString('es-CL')}</td>
                          <td style={{ padding: '12px 20px' }}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button onClick={() => { setMostrarFormPassword(mostrarFormPassword === u.id ? null : u.id); setError(''); setFormPassword({ nueva: '', confirmar: '' }) }}
                                style={{ background: '#f0f9ff', color: '#0c447c', border: '1px solid #0d6efd', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 11 }}>
                                🔑 Contraseña
                              </button>
                              {u.email !== usuarioActual.email && (
                                <button onClick={() => eliminarUsuario(u.id, u.email)}
                                  style={{ background: '#fff5f5', color: '#dc3545', border: '1px solid #ffcdd2', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', fontSize: 11 }}>
                                  Eliminar
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                        {mostrarFormPassword === u.id && (
                          <tr key={u.id + '-pwd'} style={{ background: '#f8f9fa', borderTop: '1px solid #f0f0f0' }}>
                            <td colSpan={7} style={{ padding: '16px 20px' }}>
                              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                                <div>
                                  <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 4 }}>Nueva contraseña</label>
                                  <input type="password" value={formPassword.nueva}
                                    onChange={e => setFormPassword(prev => ({ ...prev, nueva: e.target.value }))}
                                    placeholder="Mínimo 6 caracteres"
                                    style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '7px 12px', fontSize: 13, outline: 'none', width: 200 }} />
                                </div>
                                <div>
                                  <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 4 }}>Confirmar contraseña</label>
                                  <input type="password" value={formPassword.confirmar}
                                    onChange={e => setFormPassword(prev => ({ ...prev, confirmar: e.target.value }))}
                                    placeholder="Repite la contraseña"
                                    style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '7px 12px', fontSize: 13, outline: 'none', width: 200 }} />
                                </div>
                                <button onClick={() => cambiarPassword(u.id)}
                                  style={{ background: '#198754', color: '#fff', border: 'none', borderRadius: 6, padding: '7px 16px', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                                  Guardar
                                </button>
                                <button onClick={() => { setMostrarFormPassword(null); setError('') }}
                                  style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '7px 16px', cursor: 'pointer', background: '#fff', fontSize: 12, color: '#555' }}>
                                  Cancelar
                                </button>
                                {error && <span style={{ fontSize: 12, color: '#dc3545' }}>{error}</span>}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB LOGS */}
          {tab === 'logs' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: '#fff', borderRadius: 12, padding: 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <span style={{ fontWeight: 600, fontSize: 14, color: '#333' }}>Filtros</span>
                  <button onClick={limpiarFiltros}
                    style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '4px 12px', cursor: 'pointer', background: '#fff', fontSize: 12, color: '#555' }}>
                    Limpiar filtros
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>Buscar</label>
                    <input value={busquedaLog} onChange={e => setBusquedaLog(e.target.value)}
                      placeholder="Usuario, acción, detalle..."
                      style={{ width: '100%', border: '1px solid #e8e8e8', borderRadius: 6, padding: '7px 10px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>Usuario</label>
                    <select value={filtroUsuario} onChange={e => setFiltroUsuario(e.target.value)}
                      style={{ width: '100%', border: '1px solid #e8e8e8', borderRadius: 6, padding: '7px 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
                      <option value="">Todos los usuarios</option>
                      {usuariosUnicos.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>Acción</label>
                    <select value={filtroAccion} onChange={e => setFiltroAccion(e.target.value)}
                      style={{ width: '100%', border: '1px solid #e8e8e8', borderRadius: 6, padding: '7px 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
                      <option value="">Todas las acciones</option>
                      {ACCIONES.map(a => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>Entidad</label>
                    <select value={filtroEntidad} onChange={e => setFiltroEntidad(e.target.value)}
                      style={{ width: '100%', border: '1px solid #e8e8e8', borderRadius: 6, padding: '7px 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
                      <option value="">Todas las entidades</option>
                      {ENTIDADES.map(e => <option key={e} value={e}>{e}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>Fecha desde</label>
                    <input type="date" value={filtroFechaDesde} onChange={e => setFiltroFechaDesde(e.target.value)}
                      style={{ width: '100%', border: '1px solid #e8e8e8', borderRadius: 6, padding: '7px 10px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, color: '#888', display: 'block', marginBottom: 4 }}>Fecha hasta</label>
                    <input type="date" value={filtroFechaHasta} onChange={e => setFiltroFechaHasta(e.target.value)}
                      style={{ width: '100%', border: '1px solid #e8e8e8', borderRadius: 6, padding: '7px 10px', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                  </div>
                </div>
                <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Total', valor: logs.length, color: '#555', bg: '#f0f0f0' },
                    { label: 'Filtrados', valor: logsFiltrados.length, color, bg: color + '15' },
                    { label: 'Login', valor: logsFiltrados.filter(l => l.accion === 'LOGIN').length, color: '#065f46', bg: '#d1fae5' },
                    { label: 'Crear lead', valor: logsFiltrados.filter(l => l.accion === 'CREAR_LEAD').length, color: '#0c447c', bg: '#e8f4fd' },
                    { label: 'Editar lead', valor: logsFiltrados.filter(l => l.accion === 'EDITAR_LEAD').length, color: '#856404', bg: '#fff3cd' },
                  ].map((k, i) => (
                    <div key={i} style={{ background: k.bg, borderRadius: 20, padding: '4px 12px', fontSize: 12, color: k.color, fontWeight: 500 }}>
                      {k.label}: {k.valor}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: 14, color: '#333' }}>
                    {logsFiltrados.length} registro{logsFiltrados.length !== 1 ? 's' : ''}
                  </span>
                  <button onClick={fetchLogs}
                    style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', background: '#fff', fontSize: 12, color: '#555' }}>
                    Actualizar
                  </button>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: '#fafafa' }}>
                        {['Usuario', 'Acción', 'Detalle', 'Entidad', 'IP', 'Fecha'].map(h => (
                          <th key={h} style={{ padding: '10px 20px', textAlign: 'left', color: '#888', fontWeight: 500, whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loadingL ? (
                        <tr><td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#aaa' }}>Cargando...</td></tr>
                      ) : logsFiltrados.length === 0 ? (
                        <tr><td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#aaa' }}>Sin resultados para los filtros aplicados</td></tr>
                      ) : logsFiltrados.map(l => {
                        const cfg = accionColor(l.accion)
                        return (
                          <tr key={l.id} style={{ borderTop: '1px solid #f0f0f0' }}>
                            <td style={{ padding: '10px 20px', color: '#333', whiteSpace: 'nowrap' }}>{l.email || '—'}</td>
                            <td style={{ padding: '10px 20px', whiteSpace: 'nowrap' }}>
                              <span style={{ background: cfg.bg, color: cfg.color, borderRadius: 20, padding: '2px 10px', fontSize: 11, fontWeight: 500 }}>
                                {l.accion}
                              </span>
                            </td>
                            <td style={{ padding: '10px 20px', color: '#666', maxWidth: 280 }}>{l.detalle || '—'}</td>
                            <td style={{ padding: '10px 20px', color: '#888', whiteSpace: 'nowrap' }}>{l.entidadId || '—'}</td>
                            <td style={{ padding: '10px 20px', color: '#aaa', fontSize: 11, whiteSpace: 'nowrap' }}>{l.ip?.split(',')[0] || '—'}</td>
                            <td style={{ padding: '10px 20px', color: '#aaa', whiteSpace: 'nowrap' }}>{new Date(l.createdAt).toLocaleString('es-CL')}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}