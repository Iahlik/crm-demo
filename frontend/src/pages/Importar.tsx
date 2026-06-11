import { useState, useRef, useEffect } from 'react'

const API = import.meta.env.VITE_API_URL

interface Props {
  color: string
  entidadId: string
  usuario: { email: string; role: string; name: string }
}

const ENTIDADES = [
  'empresa1', 'empresa2', 'empresa3',
  'empresa4', 'empresa5', 'empresa6'
]

const CAMPOS_LEAD = [
  { value: '', label: '— Ignorar columna —' },
  { value: 'empresa', label: 'Empresa' },
  { value: 'rut', label: 'RUT' },                                        // ← RUT
  { value: 'contacto', label: 'Nombre contacto comercial' },
  { value: 'cargo', label: 'Cargo' },
  { value: 'email', label: 'Email contacto comercial' },
  { value: 'celular', label: 'Teléfono contacto comercial' },
  { value: 'contacto2', label: 'Nombre contacto operaciones' },
  { value: 'email2', label: 'Email contacto operaciones' },
  { value: 'telefono2', label: 'Teléfono contacto operaciones' },
  { value: 'origenLead', label: 'Origen del lead' },
  { value: 'producto', label: 'Producto' },
  { value: 'pais', label: 'País' },
  { value: 'responsable', label: 'Responsable' },
  { value: 'estado', label: 'Estado' },
  { value: 'montoSetup', label: 'Monto Setup' },
  { value: 'montoMensual', label: 'Monto Mensual' },
  { value: 'montoAnual', label: 'Monto Anual' },
  { value: 'comentarios', label: 'Comentarios' },
  { value: 'proximoPaso', label: 'Próxima acción' },
  { value: 'fecha', label: 'Fecha compromiso' },
]

const AUTO_MAP: Record<string, string> = {
  empresa: 'empresa', company: 'empresa', compañia: 'empresa', cliente: 'empresa',
  rut: 'rut', 'rut empresa': 'rut', 'rut cliente': 'rut', tax_id: 'rut', taxid: 'rut',  // ← RUT
  contacto: 'contacto', nombre: 'contacto', name: 'contacto', persona: 'contacto',
  'contacto comercial': 'contacto', 'nombre comercial': 'contacto',
  cargo: 'cargo', puesto: 'cargo', position: 'cargo',
  email: 'email', correo: 'email', mail: 'email',
  'email comercial': 'email', 'correo comercial': 'email',
  celular: 'celular', telefono: 'celular', phone: 'celular', movil: 'celular',
  'telefono comercial': 'celular', 'celular comercial': 'celular',
  'contacto2': 'contacto2', 'contacto operaciones': 'contacto2', 'nombre operaciones': 'contacto2',
  'email2': 'email2', 'email operaciones': 'email2', 'correo operaciones': 'email2',
  'telefono2': 'telefono2', 'telefono operaciones': 'telefono2', 'celular operaciones': 'telefono2',
  origen: 'origenLead', fuente: 'origenLead', source: 'origenLead',
  producto: 'producto', servicio: 'producto', product: 'producto',
  pais: 'pais', país: 'pais', country: 'pais',
  responsable: 'responsable', vendedor: 'responsable', assigned: 'responsable',
  estado: 'estado', status: 'estado', etapa: 'estado',
  setup: 'montoSetup', 'monto setup': 'montoSetup',
  mensual: 'montoMensual', 'monto mensual': 'montoMensual',
  anual: 'montoAnual', 'monto anual': 'montoAnual',
  comentarios: 'comentarios', notas: 'comentarios', notes: 'comentarios',
  'proximo paso': 'proximoPaso', accion: 'proximoPaso', 'próximo paso': 'proximoPaso',
  fecha: 'fecha', 'fecha compromiso': 'fecha', date: 'fecha',
}

function useWindowSize() {
  const [width, setWidth] = useState(window.innerWidth)
  useEffect(() => {
    const h = () => setWidth(window.innerWidth)
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [])
  return { isMobile: width < 768, isTablet: width < 1024 }
}

export default function Importar({ color, entidadId, usuario }: Props) {
  const { isMobile } = useWindowSize()
  const esSuperadmin = usuario.role === 'superadmin'
  const [paso, setPaso] = useState(1)
  const [entidadSeleccionada, setEntidadSeleccionada] = useState(entidadId)
  const [separador, setSeparador] = useState(',')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [columnas, setColumnas] = useState<string[]>([])
  const [filas, setFilas] = useState<string[][]>([])
  const [mapeo, setMapeo] = useState<Record<string, string>>({})
  const [importando, setImportando] = useState(false)
  const [resultado, setResultado] = useState<{ ok: number; errores: number; actualizados: number; saltados: number } | null>(null)
  const [exportando, setExportando] = useState(false)
  const [errImport, setErrImport] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const [modoDuplicados, setModoDuplicados] = useState<'saltar' | 'sobreescribir'>('saltar')

  const procesarArchivo = (file: File, sep: string) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const texto = e.target?.result as string
      const lineas = texto.split('\n').filter(l => l.trim())
      if (lineas.length < 2) { setErrImport('El archivo no tiene datos suficientes'); return }
      const cols = lineas[0].split(sep).map(c => c.trim().replace(/^"|"$/g, ''))
      const rows = lineas.slice(1).map(l => l.split(sep).map(c => c.trim().replace(/^"|"$/g, '')))
      setColumnas(cols)
      setFilas(rows.slice(0, 5))
      const autoMapeo: Record<string, string> = {}
      cols.forEach(col => {
        const key = col.toLowerCase().trim()
        autoMapeo[col] = AUTO_MAP[key] || ''
      })
      setMapeo(autoMapeo)
      setErrImport('')
    }
    reader.readAsText(file, 'UTF-8')
  }

  const handleFile = (file: File) => {
    setArchivo(file)
    if (file.name.endsWith('.csv') || file.name.endsWith('.txt')) {
      procesarArchivo(file, separador)
    } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      setErrImport('Para Excel, guarda el archivo como CSV primero (Archivo → Guardar como → CSV UTF-8)')
    }
  }

  const handleSeparadorChange = (sep: string) => {
    setSeparador(sep)
    if (archivo) procesarArchivo(archivo, sep)
  }

  const exportarLeads = async () => {
    setExportando(true)
    try {
      const res = await fetch(`${API}/api/leads?entidadId=${entidadSeleccionada}`)
      const leads = await res.json()
      const campos = [
        'empresa', 'rut',                                                  // ← RUT
        'contacto', 'cargo', 'email', 'celular',
        'contacto2', 'email2', 'telefono2',
        'origenLead', 'producto', 'pais', 'responsable', 'estado',
        'montoSetup', 'montoMensual', 'montoAnual',
        'comentarios', 'proximoPaso', 'fecha', 'etiquetas'
      ]
      const header = campos.join(',')
      const rows = leads.map((l: any) =>
        campos.map(c => {
          const val = c === 'etiquetas' ? (l[c] || []).join('|') : (l[c] ?? '')
          return `"${String(val).replace(/"/g, '""')}"`
        }).join(',')
      )
      const csv = [header, ...rows].join('\n')
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `leads_${entidadSeleccionada}_${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) { console.error(e) }
    setExportando(false)
  }

  const construirLeads = () => {
    const reader = new FileReader()
    return new Promise<any[]>((resolve) => {
      reader.onload = (e) => {
        const texto = e.target?.result as string
        const lineas = texto.split('\n').filter(l => l.trim())
        const cols = lineas[0].split(separador).map(c => c.trim().replace(/^"|"$/g, ''))
        const rows = lineas.slice(1)
        const leads = rows.map(linea => {
          const vals = linea.split(separador).map(c => c.trim().replace(/^"|"$/g, ''))
          const lead: any = { entidadId: entidadSeleccionada, estado: 'Lead' }
          cols.forEach((col, i) => {
            const campo = mapeo[col]
            if (campo && vals[i]) lead[campo] = vals[i]
          })
          return lead
        }).filter(l => l.empresa || l.contacto)
        resolve(leads)
      }
      reader.readAsText(archivo!, 'UTF-8')
    })
  }

  const importarLeads = async () => {
    setImportando(true)
    setErrImport('')
    try {
      const leads = await construirLeads()
      const res = await fetch(`${API}/api/leads/import-bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads, entidadId: entidadSeleccionada, modoDuplicados })
      })
      const data = await res.json()
      setResultado({ ok: data.insertados || 0, errores: data.errores || 0, actualizados: data.actualizados || 0, saltados: data.saltados || 0 })
      setPaso(4)
    } catch (e) {
      setErrImport('Error al importar. Verifica que el backend tenga el endpoint /api/leads/import-bulk')
    }
    setImportando(false)
  }

  const camposObligatorios = ['empresa', 'contacto']
  const camposMapeados = Object.values(mapeo).filter(v => v)
  const tieneObligatorios = camposObligatorios.every(c => camposMapeados.includes(c))
  const pasos = ['Backup', 'Archivo', 'Mapear', 'Resultado']

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 16 : 24 }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', flexDirection: isMobile ? 'column' : 'row', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontWeight: 600, color: '#1a1a2e', fontSize: isMobile ? 16 : 18 }}>Importar / Exportar</h3>
          <p style={{ margin: 0, color: '#888', fontSize: 13, marginTop: 4 }}>Gestiona tus leads en masa con archivos CSV</p>
        </div>
        {esSuperadmin && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13, color: '#888' }}>Entidad:</span>
            <select value={entidadSeleccionada} onChange={e => setEntidadSeleccionada(e.target.value)}
              style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: '6px 12px', fontSize: 13, outline: 'none', background: '#fff' }}>
              {ENTIDADES.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Stepper */}
      <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? '14px 16px' : '20px 28px', boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          {pasos.map((p, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', flex: i < pasos.length - 1 ? 1 : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 4 : 8 }}>
                <div style={{
                  width: isMobile ? 24 : 30, height: isMobile ? 24 : 30, borderRadius: '50%', flexShrink: 0,
                  background: paso > i + 1 ? '#198754' : paso === i + 1 ? color : '#e8e8e8',
                  color: paso >= i + 1 ? '#fff' : '#aaa',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: isMobile ? 11 : 13, fontWeight: 700,
                }}>
                  {paso > i + 1 ? '✓' : i + 1}
                </div>
                <span style={{ fontSize: isMobile ? 11 : 13, fontWeight: paso === i + 1 ? 600 : 400, color: paso === i + 1 ? color : '#888', whiteSpace: 'nowrap' }}>{p}</span>
              </div>
              {i < pasos.length - 1 && <div style={{ flex: 1, height: 1, background: paso > i + 1 ? '#198754' : '#e8e8e8', margin: isMobile ? '0 6px' : '0 16px' }} />}
            </div>
          ))}
        </div>
      </div>

      {/* ── PASO 1 — Backup ── */}
      {paso === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: '#fff3cd', borderRadius: 12, padding: isMobile ? 16 : 20, borderLeft: '4px solid #ffc107' }}>
            <div style={{ fontSize: isMobile ? 13 : 14, fontWeight: 600, color: '#856404', marginBottom: 8 }}>⚠️ Paso recomendado antes de importar</div>
            <div style={{ fontSize: 13, color: '#664d03', lineHeight: 1.6 }}>
              Exporta tus leads actuales antes de importar. Así puedes recuperar los datos originales si algo sale mal.
            </div>
          </div>

          <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 20 : 28, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
            <div style={{ fontSize: isMobile ? 14 : 15, fontWeight: 600, color: '#1a1a2e', marginBottom: 8 }}>Exportar leads de {entidadSeleccionada}</div>
            <div style={{ fontSize: 13, color: '#888', marginBottom: 20, lineHeight: 1.6 }}>
              Se exportará un CSV con todos los campos incluyendo <strong>RUT, ambos contactos</strong> (comercial y operaciones), montos y etiquetas.
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button onClick={exportarLeads} disabled={exportando}
                style={{ background: '#198754', color: '#fff', border: 'none', borderRadius: 8, padding: isMobile ? '9px 16px' : '10px 24px', cursor: 'pointer', fontSize: isMobile ? 13 : 14, fontWeight: 600 }}>
                {exportando ? 'Exportando...' : '⬇️ Descargar backup CSV'}
              </button>
              <button onClick={() => setPaso(2)}
                style={{ background: 'transparent', color: '#888', border: '1px solid #e8e8e8', borderRadius: 8, padding: isMobile ? '9px 16px' : '10px 24px', cursor: 'pointer', fontSize: isMobile ? 13 : 14 }}>
                Saltar
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={() => setPaso(2)}
              style={{ background: color, color: '#fff', border: 'none', borderRadius: 8, padding: isMobile ? '9px 20px' : '10px 24px', cursor: 'pointer', fontSize: isMobile ? 13 : 14, fontWeight: 600 }}>
              Continuar →
            </button>
          </div>
        </div>
      )}

      {/* ── PASO 2 — Subir archivo ── */}
      {paso === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 16 : 28, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
            <div style={{ fontSize: isMobile ? 14 : 15, fontWeight: 600, color: '#1a1a2e', marginBottom: 16 }}>Configuración del archivo</div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 13, fontWeight: 500, color: '#444', display: 'block', marginBottom: 8 }}>Separador de columnas</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {[{ label: 'Coma (,)', value: ',' }, { label: 'Punto y coma (;)', value: ';' }, { label: isMobile ? 'Tab' : 'Tabulación', value: '\t' }, { label: 'Pipe (|)', value: '|' }].map(s => (
                  <button key={s.value} onClick={() => handleSeparadorChange(s.value)}
                    style={{ border: `1px solid ${separador === s.value ? color : '#e8e8e8'}`, borderRadius: 8, padding: isMobile ? '5px 10px' : '6px 14px', cursor: 'pointer', background: separador === s.value ? color + '15' : '#fff', color: separador === s.value ? color : '#555', fontSize: isMobile ? 12 : 13, fontWeight: separador === s.value ? 600 : 400 }}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div
              onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}
              onDragOver={e => e.preventDefault()}
              onClick={() => fileRef.current?.click()}
              style={{ border: `2px dashed ${archivo ? color : '#e8e8e8'}`, borderRadius: 12, padding: isMobile ? '28px 16px' : 40, textAlign: 'center', cursor: 'pointer', background: archivo ? color + '08' : '#fafafa', transition: 'all 0.2s' }}>
              <div style={{ fontSize: isMobile ? 28 : 32, marginBottom: 10 }}>{archivo ? '✅' : '📂'}</div>
              {archivo ? (
                <div>
                  <div style={{ fontSize: isMobile ? 14 : 15, fontWeight: 600, color }}>{archivo.name}</div>
                  <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>{(archivo.size / 1024).toFixed(1)} KB · {filas.length} filas detectadas</div>
                </div>
              ) : (
                <div>
                  <div style={{ fontSize: isMobile ? 14 : 15, fontWeight: 500, color: '#555', marginBottom: 6 }}>
                    {isMobile ? 'Toca para seleccionar archivo' : 'Arrastra tu archivo aquí o haz clic para seleccionar'}
                  </div>
                  <div style={{ fontSize: 12, color: '#aaa' }}>Formato: CSV (.csv)</div>
                </div>
              )}
              <input ref={fileRef} type="file" accept=".csv,.txt" style={{ display: 'none' }}
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
            </div>

            {errImport && (
              <div style={{ background: '#fff5f5', border: '1px solid #ffcdd2', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#dc3545', marginTop: 12 }}>
                {errImport}
              </div>
            )}

            {columnas.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#555', marginBottom: 10 }}>Vista previa ({filas.length} filas)</div>
                <div style={{ overflowX: 'auto', borderRadius: 8, border: '1px solid #f0f0f0' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: '#fafafa' }}>
                        {columnas.map(c => <th key={c} style={{ padding: '8px 12px', textAlign: 'left', color: '#888', fontWeight: 500, borderBottom: '1px solid #f0f0f0', whiteSpace: 'nowrap' }}>{c}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {filas.map((fila, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid #f5f5f5' }}>
                          {fila.map((val, j) => <td key={j} style={{ padding: '7px 12px', color: '#555', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{val}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button onClick={() => setPaso(1)}
              style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: isMobile ? '9px 16px' : '10px 20px', cursor: 'pointer', background: '#fff', fontSize: isMobile ? 13 : 14, color: '#555' }}>
              ← Atrás
            </button>
            <button onClick={() => setPaso(3)} disabled={columnas.length === 0}
              style={{ background: columnas.length > 0 ? color : '#ccc', color: '#fff', border: 'none', borderRadius: 8, padding: isMobile ? '9px 16px' : '10px 24px', cursor: columnas.length > 0 ? 'pointer' : 'not-allowed', fontSize: isMobile ? 13 : 14, fontWeight: 600 }}>
              Mapear columnas →
            </button>
          </div>
        </div>
      )}

      {/* ── PASO 3 — Mapear columnas ── */}
      {paso === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 16 : 28, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
            <div style={{ fontSize: isMobile ? 14 : 15, fontWeight: 600, color: '#1a1a2e', marginBottom: 6 }}>Mapear columnas del archivo</div>
            <div style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>
              Asigna cada columna a un campo del CRM. <strong>Empresa</strong> y <strong>Contacto comercial</strong> son obligatorios.
            </div>

            {/* Versión mobile: cards */}
            {isMobile ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {columnas.map((col, i) => {
                  const campomapeado = mapeo[col]
                  const esObligatorio = campomapeado === 'empresa' || campomapeado === 'contacto'
                  const ejemplo = filas[0]?.[i] || ''
                  return (
                    <div key={col} style={{ background: esObligatorio ? color + '08' : '#fafafa', borderRadius: 8, padding: 12, border: `1px solid ${esObligatorio ? color + '33' : '#f0f0f0'}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: '#333' }}>{col}</span>
                        {ejemplo && <span style={{ fontSize: 11, color: '#aaa', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ejemplo}</span>}
                      </div>
                      <select value={mapeo[col] || ''} onChange={e => setMapeo(prev => ({ ...prev, [col]: e.target.value }))}
                        style={{ width: '100%', border: `1px solid ${esObligatorio ? color : '#e8e8e8'}`, borderRadius: 6, padding: '7px 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
                        {CAMPOS_LEAD.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                      </select>
                    </div>
                  )
                })}
              </div>
            ) : (
              // Versión desktop: tabla
              <div style={{ display: 'flex', flexDirection: 'column', gap: 0, border: '1px solid #f0f0f0', borderRadius: 10, overflow: 'hidden' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 40px 1fr 1fr', gap: 0, background: '#fafafa', padding: '10px 16px', borderBottom: '1px solid #f0f0f0' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#888' }}>COLUMNA DEL ARCHIVO</div>
                  <div />
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#888' }}>CAMPO EN EL CRM</div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#888' }}>EJEMPLO (primera fila)</div>
                </div>
                {columnas.map((col, i) => {
                  const ejemplo = filas[0]?.[i] || ''
                  const campomapeado = mapeo[col]
                  const esObligatorio = campomapeado === 'empresa' || campomapeado === 'contacto'
                  return (
                    <div key={col} style={{ display: 'grid', gridTemplateColumns: '1fr 40px 1fr 1fr', gap: 0, padding: '12px 16px', borderBottom: '1px solid #f5f5f5', alignItems: 'center', background: esObligatorio ? color + '05' : 'transparent' }}>
                      <div style={{ fontSize: 13, color: '#333', fontWeight: 500 }}>{col}</div>
                      <div style={{ fontSize: 16, color: '#aaa', textAlign: 'center' }}>→</div>
                      <div>
                        <select value={mapeo[col] || ''} onChange={e => setMapeo(prev => ({ ...prev, [col]: e.target.value }))}
                          style={{ width: '100%', border: `1px solid ${esObligatorio ? color : '#e8e8e8'}`, borderRadius: 6, padding: '6px 10px', fontSize: 13, outline: 'none', background: '#fff' }}>
                          {CAMPOS_LEAD.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                        </select>
                      </div>
                      <div style={{ fontSize: 12, color: '#888', paddingLeft: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ejemplo}</div>
                    </div>
                  )
                })}
              </div>
            )}

            {!tieneObligatorios && (
              <div style={{ background: '#fff5f5', border: '1px solid #ffcdd2', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#dc3545', marginTop: 12 }}>
                Debes mapear al menos <strong>Empresa</strong> y <strong>Nombre contacto comercial</strong> para continuar.
              </div>
            )}

            <div style={{ marginTop: 20, background: '#f0f9ff', borderRadius: 10, padding: 16, borderLeft: `4px solid ${color}` }}>
              <div style={{ fontSize: 13, fontWeight: 600, color, marginBottom: 6 }}>RESUMEN</div>
              <div style={{ fontSize: 13, color: '#444', marginBottom: 10 }}>
                {filas.length} leads → <strong>{entidadSeleccionada}</strong> · {camposMapeados.length} campos mapeados
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {camposMapeados.map(c => {
                  const cfg = CAMPOS_LEAD.find(f => f.value === c)
                  return <span key={c} style={{ background: color + '15', color, borderRadius: 20, padding: '2px 10px', fontSize: 11 }}>{cfg?.label || c}</span>
                })}
              </div>
            </div>
          </div>

          {/* Modo duplicados */}
          <div style={{ background: '#fff3cd', borderRadius: 10, padding: 16, borderLeft: '4px solid #ffc107' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#856404', marginBottom: 8 }}>¿Qué hacer si el lead ya existe?</div>
            <div style={{ display: 'flex', gap: 8, flexDirection: isMobile ? 'column' : 'row' }}>
              {[
                { value: 'saltar', label: 'Saltar duplicados', desc: 'Recomendado — no importa si ya existe' },
                { value: 'sobreescribir', label: 'Sobreescribir', desc: 'Actualiza los datos existentes' },
              ].map(op => (
                <button key={op.value} onClick={() => setModoDuplicados(op.value as any)}
                  style={{ flex: 1, border: `2px solid ${modoDuplicados === op.value ? '#856404' : '#e8e8e8'}`, borderRadius: 8, padding: '10px 14px', cursor: 'pointer', background: modoDuplicados === op.value ? '#fff3cd' : '#fff', textAlign: 'left' }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#444' }}>{op.label}</div>
                  <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{op.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <button onClick={() => setPaso(2)}
              style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: isMobile ? '9px 16px' : '10px 20px', cursor: 'pointer', background: '#fff', fontSize: isMobile ? 13 : 14, color: '#555' }}>
              ← Atrás
            </button>
            <button onClick={importarLeads} disabled={!tieneObligatorios || importando}
              style={{ background: tieneObligatorios ? '#198754' : '#ccc', color: '#fff', border: 'none', borderRadius: 8, padding: isMobile ? '9px 16px' : '10px 28px', cursor: tieneObligatorios ? 'pointer' : 'not-allowed', fontSize: isMobile ? 13 : 14, fontWeight: 600 }}>
              {importando ? 'Importando...' : '✓ Importar leads'}
            </button>
          </div>
        </div>
      )}

      {/* ── PASO 4 — Resultado ── */}
      {paso === 4 && resultado && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 24 : 40, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', textAlign: 'center' }}>
            <div style={{ fontSize: isMobile ? 40 : 48, marginBottom: 14 }}>{resultado.errores === 0 ? '🎉' : '⚠️'}</div>
            <div style={{ fontSize: isMobile ? 16 : 20, fontWeight: 700, color: '#1a1a2e', marginBottom: 8 }}>
              {resultado.errores === 0 ? 'Importación completada' : 'Importación con advertencias'}
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 20, flexWrap: 'wrap' }}>
              {resultado.ok > 0 && (
                <div style={{ background: '#d1fae5', borderRadius: 12, padding: isMobile ? '14px 20px' : '20px 28px', textAlign: 'center' }}>
                  <div style={{ fontSize: isMobile ? 22 : 28, fontWeight: 700, color: '#065f46' }}>{resultado.ok}</div>
                  <div style={{ fontSize: 12, color: '#065f46' }}>Leads nuevos</div>
                </div>
              )}
              {resultado.actualizados > 0 && (
                <div style={{ background: '#e8f4fd', borderRadius: 12, padding: isMobile ? '14px 20px' : '20px 28px', textAlign: 'center' }}>
                  <div style={{ fontSize: isMobile ? 22 : 28, fontWeight: 700, color: '#0c447c' }}>{resultado.actualizados}</div>
                  <div style={{ fontSize: 12, color: '#0c447c' }}>Actualizados</div>
                </div>
              )}
              {resultado.saltados > 0 && (
                <div style={{ background: '#fff3cd', borderRadius: 12, padding: isMobile ? '14px 20px' : '20px 28px', textAlign: 'center' }}>
                  <div style={{ fontSize: isMobile ? 22 : 28, fontWeight: 700, color: '#856404' }}>{resultado.saltados}</div>
                  <div style={{ fontSize: 12, color: '#856404' }}>Duplicados saltados</div>
                </div>
              )}
              {resultado.errores > 0 && (
                <div style={{ background: '#fff5f5', borderRadius: 12, padding: isMobile ? '14px 20px' : '20px 28px', textAlign: 'center' }}>
                  <div style={{ fontSize: isMobile ? 22 : 28, fontWeight: 700, color: '#dc3545' }}>{resultado.errores}</div>
                  <div style={{ fontSize: 12, color: '#dc3545' }}>Con errores</div>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 24, flexWrap: 'wrap' }}>
              <button onClick={() => { setPaso(1); setArchivo(null); setColumnas([]); setFilas([]); setMapeo({}); setResultado(null) }}
                style={{ border: '1px solid #e8e8e8', borderRadius: 8, padding: isMobile ? '9px 16px' : '10px 24px', cursor: 'pointer', background: '#fff', fontSize: isMobile ? 13 : 14, color: '#555' }}>
                Nueva importación
              </button>
              <button onClick={exportarLeads}
                style={{ background: '#198754', color: '#fff', border: 'none', borderRadius: 8, padding: isMobile ? '9px 16px' : '10px 24px', cursor: 'pointer', fontSize: isMobile ? 13 : 14, fontWeight: 600 }}>
                ⬇️ Exportar resultado
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exportar siempre visible */}
      {paso !== 4 && (
        <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 16 : 24, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', borderTop: '3px solid #198754' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexDirection: isMobile ? 'column' : 'row', gap: 12 }}>
            <div>
              <div style={{ fontSize: isMobile ? 13 : 14, fontWeight: 600, color: '#1a1a2e', marginBottom: 4 }}>Exportar leads</div>
              <div style={{ fontSize: 13, color: '#888' }}>Descarga todos los leads de <strong>{entidadSeleccionada}</strong> en CSV — incluye RUT, ambos contactos y montos</div>
            </div>
            <button onClick={exportarLeads} disabled={exportando}
              style={{ background: '#198754', color: '#fff', border: 'none', borderRadius: 8, padding: isMobile ? '9px 16px' : '10px 20px', cursor: 'pointer', fontSize: 13, fontWeight: 600, flexShrink: 0, width: isMobile ? '100%' : 'auto' }}>
              {exportando ? 'Exportando...' : '⬇️ Exportar CSV'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}