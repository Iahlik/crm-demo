import { useState, useEffect } from 'react'

const ESTADOS = ['Lead', 'MQL', 'SQL', 'SAL', 'Evaluación de Opciones', 'Resolución de Dudas', 'Comité de Compras', 'Adjudicación']

const PRODUCTOS_POR_ENTIDAD: Record<string, string[]> = {
  empresa1: ['Licencia SaaS Básica', 'Licencia SaaS Pro', 'Módulo Reportes'],
  empresa2: ['Consultoría Estratégica', 'Implementación ERP', 'Soporte Anual'],
  empresa3: ['Plan Mensual', 'Plan Anual', 'Plan Enterprise'],
  empresa4: ['Desarrollo a Medida', 'Mantención de Software'],
  empresa5: ['Auditoría TI', 'Capacitación', 'Outsourcing'],
  empresa6: ['Producto Estándar', 'Producto Premium'],
}

const TODOS_LOS_PRODUCTOS = Object.values(PRODUCTOS_POR_ENTIDAD).flat()
const ORIGENES = ['Contratante', 'Referido', 'RRSS', 'Otros']
const ESTADO_DESC: Record<string, string> = {
  'Lead':                   'Contacto inicial sin calificar. Aún no se sabe si tiene interés o presupuesto.',
  'MQL':                    'Marketing Qualified Lead — mostró interés (descargó contenido, respondió campaña). Listo para prospección.',
  'SQL':                    'Sales Qualified Lead — el equipo comercial confirmó que tiene necesidad real y presupuesto. Listo para propuesta.',
  'SAL':                    'Sales Accepted Lead — el lead fue aceptado formalmente por ventas y está en proceso activo de cierre.',
  'Evaluación de Opciones': 'El cliente está comparando soluciones. Momento clave para destacar diferenciadores.',
  'Resolución de Dudas':    'El cliente tiene preguntas específicas antes de decidir. Alta probabilidad de avance si se responden bien.',
  'Comité de Compras':      'La decisión está siendo revisada por múltiples personas o áreas dentro del cliente.',
  'Adjudicación':           'El cliente ya decidió comprar. Se está cerrando el contrato o definiendo condiciones finales.',
}

const PAISES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan',
  'Bahamas', 'Bahrain', 'Bangladesh', 'Belarus', 'Belgium', 'Belize', 'Bolivia', 'Bosnia and Herzegovina', 'Brazil',
  'Bulgaria', 'Cambodia', 'Cameroon', 'Canada', 'Chad', 'Chile', 'China', 'Colombia', 'Congo', 'Costa Rica', 'Croatia',
  'Cuba', 'Cyprus', 'Czech Republic', 'Denmark', 'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Estonia',
  'Ethiopia', 'Finland', 'France', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Guatemala', 'Haiti', 'Honduras', 'Hungary',
  'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jordan', 'Kazakhstan',
  'Kenya', 'Kuwait', 'Latvia', 'Lebanon', 'Libya', 'Lithuania', 'Luxembourg', 'Malaysia', 'Malta', 'Mexico', 'Moldova',
  'Morocco', 'Mozambique', 'Myanmar', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua', 'Nigeria', 'Norway', 'Oman',
  'Pakistan', 'Panama', 'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia',
  'Saudi Arabia', 'Senegal', 'Serbia', 'Singapore', 'Slovakia', 'Slovenia', 'Somalia', 'South Africa', 'South Korea',
  'Spain', 'Sri Lanka', 'Sudan', 'Sweden', 'Switzerland', 'Syria', 'Taiwan', 'Tanzania', 'Thailand', 'Tunisia', 'Turkey',
  'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan',
  'Venezuela', 'Vietnam', 'Yemen', 'Zimbabwe'
].sort()

const API = import.meta.env.VITE_API_URL

interface Lead {
  empresa: string
  rut: string        // ← RUT
  pais: string
  producto: string
  estado: string
  responsable: string
  contacto: string
  correo: string
  celular: string
  cargo: string
  contacto2: string
  email2: string
  telefono2: string
  origenLead: string
  montoSetup: string
  montoMensual: string
  montoAnual: string
  comentarios: string
  proximoPaso: string
  fecha: string
  horaRecordatorio: string
  horaCompromiso: string
}

interface Props {
  color: string
  onGuardar: (lead: Lead) => Promise<void>
  onCancelar: () => void
  onIrATabla: () => void
  entidadId: string
  rol: string
}

export default function NuevoLead({ color, onGuardar, onCancelar, onIrATabla, entidadId, rol }: Props) {
  const [usuarios, setUsuarios] = useState<{ email: string; name: string }[]>([])
  const [guardando, setGuardando] = useState(false)
  const esSuperadmin = rol === 'superadmin'
  const productosDisponibles = esSuperadmin
    ? [...TODOS_LOS_PRODUCTOS, 'Otro']
    : [...(PRODUCTOS_POR_ENTIDAD[entidadId] || []), 'Otro']

  const [form, setForm] = useState<Lead>({
    empresa: '', rut: '', pais: 'Chile', producto: '', estado: 'Lead',  // ← RUT
    responsable: '',
    contacto: '', correo: '', celular: '', cargo: '',
    contacto2: '', email2: '', telefono2: '',
    origenLead: '',
    montoSetup: '', montoMensual: '', montoAnual: '',
    comentarios: '', proximoPaso: '',
    fecha: '', horaRecordatorio: '09:00', horaCompromiso: '09:00',
  })
  const [errores, setErrores] = useState<Partial<Lead>>({})
  const [paso, setPaso] = useState(1)

  useEffect(() => {
    fetch(`${API}/api/auth/users`)
      .then(r => r.json())
      .then(data => setUsuarios(data))
      .catch(() => { })
  }, [])

  const set = (campo: keyof Lead, valor: string) => {
    setForm(prev => ({ ...prev, [campo]: valor }))
    setErrores(prev => ({ ...prev, [campo]: '' }))
  }

  const validarPaso1 = () => {
    const e: Partial<Lead> = {}
    if (!form.empresa) e.empresa = 'Requerido'
    if (!form.contacto) e.contacto = 'Requerido'
    if (!form.producto) e.producto = 'Requerido'
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const validarPaso2 = () => {
    const e: Partial<Lead> = {}
    if (!form.proximoPaso) e.proximoPaso = 'Requerido'
    if (!form.fecha) e.fecha = 'Requerido'
    setErrores(e)
    return Object.keys(e).length === 0
  }

  const siguiente = () => {
    if (paso === 1 && validarPaso1()) setPaso(2)
    if (paso === 2 && validarPaso2()) setPaso(3)
  }

  const guardar = async () => {
    if (!validarPaso2()) return
    setGuardando(true)
    try {
      await onGuardar(form)
      setPaso(4)
    } catch {
      // El error ya fue manejado en App.tsx con alert
    }
    setGuardando(false)
  }

  const inputStyle = (campo?: keyof Lead) => ({
    border: `1px solid ${campo && errores[campo] ? '#dc3545' : '#e8e8e8'}`,
    borderRadius: 8, padding: '9px 12px', fontSize: 14, outline: 'none',
    width: '100%', boxSizing: 'border-box' as const,
  })

  const labelStyle = { fontSize: 13, fontWeight: 500 as const, color: '#444' }

  const campoTexto = (label: string, key: keyof Lead, tipo = 'text', placeholder = '') => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={labelStyle}>{label}</label>
      <input type={tipo} value={form[key]} onChange={e => set(key, e.target.value)}
        placeholder={placeholder}
        style={inputStyle(key)}
        onFocus={e => e.target.style.borderColor = color}
        onBlur={e => e.target.style.borderColor = errores[key] ? '#dc3545' : '#e8e8e8'}
      />
      {errores[key] && <span style={{ fontSize: 11, color: '#dc3545' }}>{errores[key]}</span>}
    </div>
  )

  const campoSelect = (label: string, key: keyof Lead, opciones: string[]) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={labelStyle}>{label}</label>
      <select value={form[key]} onChange={e => set(key, e.target.value)}
        style={{ ...inputStyle(key), background: '#fff', cursor: 'pointer' }}>
        <option value="">Seleccionar...</option>
        {opciones.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      {errores[key] && <span style={{ fontSize: 11, color: '#dc3545' }}>{errores[key]}</span>}
    </div>
  )

  const pasos = ['Datos del lead', 'Próximo paso', 'Confirmar']

  const seccionTitle = (text: string) => (
    <div style={{
      fontSize: 11, fontWeight: 700, color: '#888', letterSpacing: 0.5,
      borderBottom: '1px solid #f0f0f0', paddingBottom: 8, marginBottom: 12
    }}>
      {text}
    </div>
  )

  const tieneMontos = form.montoSetup || form.montoMensual || form.montoAnual

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
      <div style={{ background: '#fff', borderRadius: 16, width: 620, maxHeight: '92vh', overflowY: 'auto', boxShadow: '0 16px 48px rgba(0,0,0,0.2)' }}>

        {/* Header — se oculta en paso 4 */}
        {paso < 4 && (
          <div style={{ padding: '24px 28px 20px', borderBottom: '1px solid #f0f0f0', position: 'sticky', top: 0, background: '#fff', zIndex: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontWeight: 700, color: '#1a1a2e' }}>Nuevo lead</h3>
              <button onClick={onCancelar} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: 20, color: '#aaa' }}>✕</button>
            </div>
            {/* Stepper */}
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {pasos.map((p, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', flex: i < pasos.length - 1 ? 1 : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0,
                      background: paso > i + 1 ? '#198754' : paso === i + 1 ? color : '#e8e8e8',
                      color: paso >= i + 1 ? '#fff' : '#aaa'
                    }}>
                      {paso > i + 1 ? '✓' : i + 1}
                    </div>
                    <span style={{ fontSize: 12, fontWeight: paso === i + 1 ? 600 : 400, color: paso === i + 1 ? color : '#888' }}>{p}</span>
                  </div>
                  {i < pasos.length - 1 && <div style={{ flex: 1, height: 1, background: paso > i + 1 ? '#198754' : '#e8e8e8', margin: '0 12px' }} />}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Contenido */}
        <div style={{ padding: paso === 4 ? 0 : 28 }}>

          {/* ── PASO 1 ── */}
          {paso === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {seccionTitle('DATOS GENERALES')}

              {/* Empresa + RUT */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {campoTexto('Empresa *', 'empresa', 'text', 'Nombre de la empresa')}
                {campoTexto('RUT', 'rut', 'text', 'Ej: 76.543.210-K')}  {/* ← RUT */}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {campoSelect('País', 'pais', PAISES)}
                {campoSelect('Producto *', 'producto', productosDisponibles)}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={labelStyle}>Estado inicial</label>
                  <select value={form.estado} onChange={e => set('estado', e.target.value)}
                    style={{ ...inputStyle(), background: '#fff', cursor: 'pointer' }}>
                    {ESTADOS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                  {form.estado && ESTADO_DESC[form.estado] && (
                    <div style={{ fontSize: 12, color: '#666', background: '#f8f9fa', borderRadius: 6, padding: '6px 10px', borderLeft: `3px solid ${color}`, lineHeight: 1.5 }}>
                      {ESTADO_DESC[form.estado]}
                    </div>
                  )}
                </div>
                {campoSelect('Origen del lead', 'origenLead', ORIGENES)}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={labelStyle}>Responsable</label>
                  <select value={form.responsable} onChange={e => set('responsable', e.target.value)}
                    style={{ ...inputStyle(), background: '#fff', cursor: 'pointer' }}>
                    <option value="">Seleccionar...</option>
                    {usuarios.map(u => <option key={u.email} value={u.name}>{u.name}</option>)}
                  </select>
                </div>
              </div>

              {seccionTitle('CONTACTO COMERCIAL')}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {campoTexto('Nombre *', 'contacto', 'text', 'Nombre completo')}
                {campoTexto('Cargo', 'cargo', 'text', 'Ej: Gerente Comercial')}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {campoTexto('Email', 'correo', 'email', 'correo@empresa.cl')}
                {campoTexto('Teléfono', 'celular', 'text', '+569...')}
              </div>

              {seccionTitle('CONTACTO OPERACIONES')}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                {campoTexto('Nombre', 'contacto2', 'text', 'Nombre completo')}
                {campoTexto('Email', 'email2', 'email', 'correo@empresa.cl')}
              </div>
              {campoTexto('Teléfono', 'telefono2', 'text', '+569...')}

              {seccionTitle('MONTOS (CLP)')}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                {campoTexto('Monto Setup', 'montoSetup', 'number', 'Ej: 500000')}
                {campoTexto('Monto Mensual', 'montoMensual', 'number', 'Ej: 200000')}
                {campoTexto('Monto Anual', 'montoAnual', 'number', 'Ej: 2400000')}
              </div>

              {seccionTitle('COMENTARIOS')}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <textarea value={form.comentarios} onChange={e => set('comentarios', e.target.value)}
                  placeholder="Contexto del lead, observaciones..."
                  rows={3}
                  style={{ width: '100%', border: '1px solid #e8e8e8', borderRadius: 8, padding: '9px 12px', fontSize: 14, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
              </div>
            </div>
          )}

          {/* ── PASO 2 ── */}
          {paso === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: '#f0f9ff', borderRadius: 10, padding: 16, borderLeft: `4px solid ${color}` }}>
                <div style={{ fontSize: 12, color: color, fontWeight: 600, marginBottom: 4 }}>COMPROMISO AUTOMÁTICO</div>
                <div style={{ fontSize: 13, color: '#444' }}>Al guardar este lead, se creará automáticamente un recordatorio en la agenda global.</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={labelStyle}>Próximo paso *</label>
                <textarea value={form.proximoPaso} onChange={e => set('proximoPaso', e.target.value)}
                  placeholder="Ej: Llamar para agendar reunión de presentación..."
                  rows={3}
                  style={{ width: '100%', border: `1px solid ${errores.proximoPaso ? '#dc3545' : '#e8e8e8'}`, borderRadius: 8, padding: '9px 12px', fontSize: 14, outline: 'none', resize: 'none', boxSizing: 'border-box' }} />
                {errores.proximoPaso && <span style={{ fontSize: 11, color: '#dc3545' }}>{errores.proximoPaso}</span>}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={labelStyle}>Fecha de compromiso *</label>
                  <input type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)}
                    style={{ ...inputStyle('fecha') }}
                    onFocus={e => e.target.style.borderColor = color}
                    onBlur={e => e.target.style.borderColor = errores.fecha ? '#dc3545' : '#e8e8e8'} />
                  {errores.fecha && <span style={{ fontSize: 11, color: '#dc3545' }}>{errores.fecha}</span>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label style={labelStyle}>Hora de compromiso</label>
                  <input type="time" value={form.horaCompromiso} onChange={e => set('horaCompromiso', e.target.value)}
                    style={{ ...inputStyle() }} />
                </div>
              </div>
              <div style={{ background: '#fff3cd', borderRadius: 10, padding: 14, borderLeft: '4px solid #ffc107' }}>
                <div style={{ fontSize: 12, color: '#856404', fontWeight: 600, marginBottom: 8 }}>RECORDATORIO</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ fontSize: 13, color: '#664d03', flex: 1 }}>Notificación al responsable a las:</div>
                  <input type="time" value={form.horaRecordatorio} onChange={e => set('horaRecordatorio', e.target.value)}
                    style={{ border: '1px solid #ffc107', borderRadius: 6, padding: '4px 10px', fontSize: 13, outline: 'none', background: '#fffdf0', color: '#856404', fontWeight: 500 }} />
                </div>
              </div>
            </div>
          )}

          {/* ── PASO 3 ── */}
          {paso === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ background: '#f8f9fa', borderRadius: 10, padding: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 12 }}>RESUMEN DEL LEAD</div>
                {[
                  ['Empresa', form.empresa],
                  ['RUT', form.rut],            // ← RUT
                  ['País', form.pais],
                  ['Producto', form.producto],
                  ['Estado', form.estado],
                  ['Origen', form.origenLead],
                  ['Responsable', form.responsable],
                  ['Contacto comercial', form.contacto],
                  ['Cargo', form.cargo],
                  ['Email comercial', form.correo],
                  ['Teléfono comercial', form.celular],
                  ['Contacto operaciones', form.contacto2],
                  ['Email operaciones', form.email2],
                  ['Teléfono operaciones', form.telefono2],
                  ['Monto Setup', form.montoSetup ? `$${parseInt(form.montoSetup).toLocaleString('es-CL')}` : ''],
                  ['Monto Mensual', form.montoMensual ? `$${parseInt(form.montoMensual).toLocaleString('es-CL')}` : ''],
                  ['Monto Anual', form.montoAnual ? `$${parseInt(form.montoAnual).toLocaleString('es-CL')}` : ''],
                ].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f0f0f0', fontSize: 13 }}>
                    <span style={{ color: '#888' }}>{k}</span>
                    <span style={{ color: '#333', fontWeight: 500 }}>{v}</span>
                  </div>
                ))}
              </div>
              <div style={{ background: '#f0f9ff', borderRadius: 10, padding: 16, borderLeft: `4px solid ${color}` }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: color, marginBottom: 6 }}>COMPROMISO EN AGENDA</div>
                <div style={{ fontSize: 13, color: '#333', fontWeight: 500 }}>{form.proximoPaso}</div>
                <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
                  Fecha: {form.fecha} · {form.horaCompromiso} · Recordatorio: {form.horaRecordatorio}
                </div>
              </div>
              {form.comentarios && (
                <div style={{ background: '#f8f9fa', borderRadius: 10, padding: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#888', marginBottom: 6 }}>COMENTARIOS</div>
                  <div style={{ fontSize: 13, color: '#444', lineHeight: 1.6 }}>{form.comentarios}</div>
                </div>
              )}
            </div>
          )}

          {/* ── PASO 4 — Éxito ── */}
          {paso === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 28px 36px', gap: 20, textAlign: 'center' }}>
              {/* Ícono animado */}
              <div style={{
                width: 72, height: 72, borderRadius: '50%',
                background: '#f0fdf4', border: `3px solid #198754`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 32,
              }}>
                ✓
              </div>

              <div>
                <h3 style={{ margin: '0 0 8px', fontWeight: 700, color: '#1a1a2e', fontSize: 20 }}>
                  Lead creado exitosamente
                </h3>
                <p style={{ margin: 0, color: '#888', fontSize: 14 }}>
                  <strong style={{ color: '#333' }}>{form.empresa}</strong> fue agregado al CRM
                </p>
              </div>

              {/* Resumen rápido */}
              <div style={{ background: '#f8f9fa', borderRadius: 12, padding: 16, width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  ['Producto', form.producto],
                  ['Estado', form.estado],
                  ['Responsable', form.responsable],
                  ['Próximo paso', form.proximoPaso],
                  ['Fecha compromiso', `${form.fecha} · ${form.horaCompromiso}`],
                ].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, gap: 12 }}>
                    <span style={{ color: '#888', flexShrink: 0 }}>{k}</span>
                    <span style={{ color: '#333', fontWeight: 500, textAlign: 'right' }}>{v}</span>
                  </div>
                ))}
              </div>

              {/* Aviso tabla si tiene montos */}
              {tieneMontos && (
                <div style={{ background: '#f0f9ff', borderRadius: 10, padding: 14, borderLeft: `4px solid ${color}`, width: '100%', textAlign: 'left' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: color, marginBottom: 4 }}>
                    💡 Ingresos estimados registrados
                  </div>
                  <div style={{ fontSize: 13, color: '#444' }}>
                    Los montos ingresados ya están disponibles en la <strong>Tabla de proyecciones</strong>.
                    Puedes ajustar el forecast mes a mes desde ahí.
                  </div>
                </div>
              )}

              {/* Acciones */}
              <div style={{ display: 'flex', gap: 12, width: '100%', flexWrap: 'wrap' }}>
                <button
                  onClick={onCancelar}
                  style={{ flex: 1, border: '1px solid #e8e8e8', borderRadius: 8, padding: '11px 0', cursor: 'pointer', background: '#fff', fontSize: 14, color: '#555', fontWeight: 500 }}
                >
                  Cerrar
                </button>
                <button
                  onClick={onIrATabla}
                  style={{ flex: 2, background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '11px 0', cursor: 'pointer', fontSize: 14, fontWeight: 700 }}
                >
                  📊 Ir a tabla de ingresos
                </button>
              </div>

              {/* Link secundario para crear otro */}
              <button
                onClick={() => {
                  setForm({
                    empresa: '', rut: '', pais: 'Chile', producto: '', estado: 'Lead',  // ← RUT
                    responsable: '', contacto: '', correo: '', celular: '', cargo: '',
                    contacto2: '', email2: '', telefono2: '', origenLead: '',
                    montoSetup: '', montoMensual: '', montoAnual: '',
                    comentarios: '', proximoPaso: '', fecha: '',
                    horaRecordatorio: '09:00', horaCompromiso: '09:00',
                  })
                  setErrores({})
                  setPaso(1)
                }}
                style={{ background: 'none', border: 'none', color: '#aaa', fontSize: 13, cursor: 'pointer', textDecoration: 'underline' }}
              >
                + Crear otro lead
              </button>
            </div>
          )}
        </div>

        {/* Footer — se oculta en paso 4 */}
        {paso < 4 && (
          <div style={{ padding: '16px 28px', borderTop: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', position: 'sticky', bottom: 0, background: '#fff' }}>
            <button onClick={paso === 1 ? onCancelar : () => setPaso(p => p - 1)}
              style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', background: '#fff', fontSize: 14, color: '#555' }}>
              {paso === 1 ? 'Cancelar' : '← Atrás'}
            </button>
            {paso < 3 ? (
              <button onClick={siguiente}
                style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: '10px 24px', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
                Siguiente →
              </button>
            ) : (
              <button onClick={guardar} disabled={guardando}
                style={{ background: guardando ? '#aaa' : '#198754', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 24px', cursor: guardando ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 600 }}>
                {guardando ? 'Guardando...' : '✓ Guardar lead'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}