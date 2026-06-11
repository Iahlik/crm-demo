// ============================================================
// MOCK API — Modo Demo (sin backend)
// Intercepta window.fetch: toda llamada a /api/* se responde
// desde una "base de datos" en memoria con datos de ejemplo.
// Los cambios (crear/editar/eliminar) funcionan durante la
// sesión, pero se reinician al recargar la página.
// Se activa con un solo import en main.tsx:
//   import './mock/mockApi'
// ============================================================

// ---------- Configuración demo ----------
export const DEMO_EMAIL = 'demo@crm.cl'
export const DEMO_PASSWORD = 'demo123'

const ENTIDADES_DEMO = ['empresa1', 'empresa2', 'empresa3', 'empresa4', 'empresa5', 'empresa6']

const PRODUCTOS: Record<string, string[]> = {
  empresa1: ['Licencia SaaS Básica', 'Licencia SaaS Pro', 'Módulo Reportes'],
  empresa2: ['Consultoría Estratégica', 'Implementación ERP', 'Soporte Anual'],
  empresa3: ['Plan Mensual', 'Plan Anual', 'Plan Enterprise'],
  empresa4: ['Desarrollo a Medida', 'Mantención de Software'],
  empresa5: ['Auditoría TI', 'Capacitación', 'Outsourcing'],
  empresa6: ['Producto Estándar', 'Producto Premium'],
}

const ESTADOS = ['Lead', 'MQL', 'SQL', 'SAL', 'Evaluación de Opciones', 'Resolución de Dudas', 'Comité de Compras', 'Adjudicación']

// ---------- Utilidades ----------
const uid = () =>
  (crypto as any).randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now()

const hoy = new Date()
const ANIO = hoy.getFullYear()
const MES = hoy.getMonth() + 1

/** Fecha relativa a hoy en formato YYYY-MM-DD */
const fechaRel = (dias: number) => {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}

const isoRel = (dias: number, horas = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  d.setHours(d.getHours() + horas)
  return d.toISOString()
}

// ---------- Tipos mínimos ----------
interface Lead { [k: string]: any }
interface Forecast { [k: string]: any }

// ---------- Base de datos en memoria ----------
const db = {
  usuarios: [
    {
      id: uid(),
      email: DEMO_EMAIL,
      name: 'Admin Demo',
      role: 'superadmin',
      entidades: [] as string[], // [] = ve todas las entidades
      createdAt: isoRel(-120),
    },
  ],
  leads: [] as Lead[],
  forecasts: [] as Forecast[],
  bitacora: [] as any[],
  historial: [] as any[],
  logs: [] as any[],
  chat: [] as any[],
}

// ---------- Seed: leads de ejemplo ----------
const EMPRESAS_CLIENTE = [
  'Comercial Andina SpA', 'Logística del Sur Ltda', 'Tecno Global SA', 'Constructora Horizonte',
  'Distribuidora Pacífico', 'Servicios Integrales Norte', 'Agroexport Valle Verde', 'Clínica San Rafael',
  'Inmobiliaria Cumbre', 'Transportes Rápido Express', 'Minera Cordillera', 'Retail Plaza Central',
  'Educación Futuro SpA', 'Energía Solar Andes', 'Alimentos La Pradera', 'Banca Regional SA',
  'Seguros Protege', 'Viñedos del Maule', 'Pesquera Austral', 'Telecom Conecta',
  'Farmacéutica Vital', 'Editorial Páginas', 'Hotelera Costa Azul', 'Automotriz Velocidad',
]

const NOMBRES = ['Carolina Reyes', 'Jorge Fuentes', 'Daniela Soto', 'Marcelo Vidal', 'Francisca Núñez', 'Rodrigo Paredes', 'Valentina Castro', 'Andrés Molina', 'Camila Rojas', 'Felipe Araya', 'Javiera Pinto', 'Sebastián Vergara']
const CARGOS = ['Gerente Comercial', 'Gerente General', 'Jefe de Operaciones', 'Director de TI', 'Subgerente de Ventas', 'Jefe de Adquisiciones']
const CANALES = ['LinkedIn', 'Email', 'Llamada', 'Referido', 'Web']
const ORIGENES = ['Contratante', 'Referido', 'RRSS', 'Otros']

function seedLeads() {
  let i = 0
  for (const ent of ENTIDADES_DEMO) {
    const productos = PRODUCTOS[ent]
    // 4 leads por entidad, en distintas etapas del pipeline
    for (let j = 0; j < 4; j++) {
      const estado = ESTADOS[(i + j * 2) % ESTADOS.length]
      const enPipeline = j >= 1 // 3 de 4 en el kanban
      const setup = 400000 + ((i * 137) % 9) * 150000
      const mensual = 150000 + ((i * 211) % 7) * 80000
      const lead: Lead = {
        id: uid(),
        empresa: EMPRESAS_CLIENTE[i % EMPRESAS_CLIENTE.length],
        contacto: NOMBRES[i % NOMBRES.length],
        email: `contacto${i + 1}@cliente.cl`,
        celular: `+56 9 ${5000 + i} ${1000 + i * 7}`,
        contacto2: '', email2: '', telefono2: '',
        cargo: CARGOS[i % CARGOS.length],
        canal: CANALES[i % CANALES.length],
        pais: 'Chile',
        producto: productos[j % productos.length],
        estado,
        monto: setup + mensual * 12,
        montoSetup: setup,
        montoMensual: mensual,
        montoAnual: mensual * 12,
        origenLead: ORIGENES[i % ORIGENES.length],
        responsable: DEMO_EMAIL,
        comentarios: 'Lead de demostración generado automáticamente.',
        proximoPaso: ['Enviar propuesta', 'Agendar reunión de seguimiento', 'Llamar para validar presupuesto', 'Presentar demo del producto'][j],
        fecha: fechaRel([-3, 0, 2, 7][j]), // vencido, hoy, próximo, futuro
        horaRecordatorio: ['09:00', '11:30', '15:00', '10:00'][j],
        entidadId: ent,
        creadoPor: DEMO_EMAIL,
        embudo: enPipeline ? 'pipeline' : 'sal', // mismos valores que usa la app real
        etiquetas: [],
        googleEventId: null,
        createdAt: isoRel(-150 + j * 45 - (i % 10)), // 4-5 meses distintos DENTRO de cada empresa
      }
      db.leads.push(lead)

      // Forecast vinculado al lead (mes actual)
      db.forecasts.push({
        id: uid(),
        email: DEMO_EMAIL,
        entidadId: ent,
        mes: MES,
        anio: ANIO,
        montoForecast: setup + mensual,
        montoSetup: setup,
        montoMensual: mensual,
        montoReal: estado === 'Adjudicación' ? setup + mensual : 0,
        leadsForecast: 1,
        leadsReal: estado === 'Adjudicación' ? 1 : 0,
        leadId: lead.id,
        createdAt: isoRel(-20),
      })

      // Bitácora inicial
      db.bitacora.push({
        id: uid(), leadId: lead.id, tipo: 'comentario',
        texto: 'Primer contacto realizado. Cliente muestra interés en evaluar la solución.',
        autor: DEMO_EMAIL, autorNombre: 'Admin Demo', createdAt: isoRel(-10),
      })
      db.bitacora.push({
        id: uid(), leadId: lead.id, tipo: 'proximoPaso',
        texto: lead.proximoPaso,
        autor: DEMO_EMAIL, autorNombre: 'Admin Demo', createdAt: isoRel(-5),
      })

      // Historial de ejemplo
      db.historial.push({
        id: uid(), leadId: lead.id, campo: 'estado',
        valorAntes: 'Lead', valorDespues: estado,
        autor: DEMO_EMAIL, autorNombre: 'Admin Demo', createdAt: isoRel(-7),
      })
      i++
    }

    // Forecasts mensuales agregados (sin leadId) para reportes/proyecciones
    for (let m = 1; m <= 12; m++) {
      const base = 2000000 + ((m * 53 + ent.length * 31) % 10) * 250000
      db.forecasts.push({
        id: uid(),
        email: DEMO_EMAIL,
        entidadId: ent,
        mes: m,
        anio: ANIO,
        montoForecast: base,
        montoSetup: Math.round(base * 0.4),
        montoMensual: Math.round(base * 0.05),
        montoReal: m < MES ? Math.round(base * (0.6 + (m % 4) * 0.15)) : m === MES ? Math.round(base * 0.45) : 0,
        leadsForecast: 4 + (m % 3),
        leadsReal: m < MES ? 2 + (m % 3) : m === MES ? 1 : 0,
        leadId: null,
        createdAt: isoRel(-60),
      })
    }
  }

  // Logs de ejemplo
  const acciones = ['LOGIN', 'CREAR_LEAD', 'EDITAR_LEAD', 'NAVEGACION', 'CAMBIO_ENTIDAD']
  for (let k = 0; k < 15; k++) {
    db.logs.push({
      id: uid(),
      email: DEMO_EMAIL,
      accion: acciones[k % acciones.length],
      detalle: 'Actividad de demostración',
      entidadId: ENTIDADES_DEMO[k % ENTIDADES_DEMO.length],
      ip: '127.0.0.1',
      createdAt: isoRel(-k, -k * 2),
    })
  }
}
seedLeads()

// ---------- Helpers de respuesta ----------
const delay = (ms: number) => new Promise(r => setTimeout(r, ms))

function json(body: any, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// ---------- Lógica de negocio replicada del backend ----------
const CAMPOS_HISTORIAL = ['estado', 'responsable', 'montoSetup', 'montoMensual', 'montoAnual', 'producto', 'embudo', 'proximoPaso', 'fecha']

function registrarHistorial(antes: Lead, despues: Lead, userEmail?: string) {
  for (const campo of CAMPOS_HISTORIAL) {
    const a = antes[campo], d = despues[campo]
    if (d !== undefined && String(a ?? '') !== String(d ?? '')) {
      db.historial.push({
        id: uid(), leadId: antes.id, campo,
        valorAntes: String(a ?? ''), valorDespues: String(d ?? ''),
        autor: userEmail || DEMO_EMAIL, autorNombre: 'Admin Demo',
        createdAt: new Date().toISOString(),
      })
    }
  }
}

function syncForecastDeLead(lead: Lead) {
  const setup = Number(lead.montoSetup) || 0
  const mensual = Number(lead.montoMensual) || 0
  if (setup === 0 && mensual === 0) return
  const existente = db.forecasts.find(f => f.leadId === lead.id && f.mes === MES && f.anio === ANIO)
  if (existente) {
    existente.montoSetup = setup
    existente.montoMensual = mensual
    existente.montoForecast = setup + mensual
  } else {
    db.forecasts.push({
      id: uid(), email: lead.responsable || DEMO_EMAIL, entidadId: lead.entidadId,
      mes: MES, anio: ANIO,
      montoForecast: setup + mensual, montoSetup: setup, montoMensual: mensual,
      montoReal: 0, leadsForecast: 1, leadsReal: 0,
      leadId: lead.id, createdAt: new Date().toISOString(),
    })
  }
}

// ---------- Asistente IA simulado ----------
function respuestaIA(message: string, entidadId?: string): string {
  const msg = (message || '').toLowerCase()
  const leadsEnt = entidadId ? db.leads.filter(l => l.entidadId === entidadId) : db.leads

  if (msg.includes('lead')) {
    const porEstado: Record<string, number> = {}
    leadsEnt.forEach(l => { porEstado[l.estado] = (porEstado[l.estado] || 0) + 1 })
    const detalle = Object.entries(porEstado).map(([e, n]) => `• ${e}: ${n}`).join('\n')
    return `Actualmente hay ${leadsEnt.length} leads${entidadId ? ` en ${entidadId}` : ''}.\n\nPor etapa:\n${detalle}\n\n(Respuesta generada en modo demo a partir de los datos de ejemplo)`
  }
  if (msg.includes('forecast') || msg.includes('proyec')) {
    const fc = db.forecasts.filter(f => (!entidadId || f.entidadId === entidadId) && f.mes === MES && f.anio === ANIO && !f.leadId)
    const total = fc.reduce((s, f) => s + (f.montoForecast || 0), 0)
    const real = fc.reduce((s, f) => s + (f.montoReal || 0), 0)
    const pct = total ? Math.round((real / total) * 100) : 0
    return `Forecast del mes actual${entidadId ? ` (${entidadId})` : ''}:\n• Proyectado: $${total.toLocaleString('es-CL')}\n• Real: $${real.toLocaleString('es-CL')}\n• Cumplimiento: ${pct}%\n\n(Respuesta generada en modo demo)`
  }
  if (msg.includes('compromiso') || msg.includes('hoy') || msg.includes('agenda') || msg.includes('urgente')) {
    const hoyStr = fechaRel(0)
    const pendientes = leadsEnt.filter(l => l.proximoPaso && l.fecha && l.fecha <= hoyStr)
    if (pendientes.length === 0) return 'No tienes compromisos vencidos ni para hoy. ¡Todo al día! ✅\n\n(Modo demo)'
    const lista = pendientes.slice(0, 5).map(l => `• ${l.empresa}: ${l.proximoPaso} (${l.fecha})`).join('\n')
    return `Tienes ${pendientes.length} compromisos que requieren atención:\n${lista}\n\n(Respuesta generada en modo demo)`
  }
  return `Soy el asistente del CRM en modo demostración. Puedo responder sobre los datos de ejemplo cargados: pregúntame "¿cuántos leads tengo?", "¿cómo va el forecast?" o "¿qué compromisos tengo hoy?".\n\nEn la versión productiva, este asistente usa la API de Anthropic (Claude) con contexto real de leads, forecasts y agenda.`
}

// ---------- Router ----------
async function handle(pathname: string, search: URLSearchParams, method: string, body: any): Promise<Response> {
  // --- AUTH ---
  if (pathname === '/api/auth/login' && method === 'POST') {
    if (body?.email === DEMO_EMAIL && body?.password === DEMO_PASSWORD) {
      const u = db.usuarios[0]
      return json({ token: 'demo-token-' + Date.now(), user: { name: u.name, email: u.email, role: u.role, entidades: u.entidades } })
    }
    return json({ error: `Credenciales incorrectas. Usa ${DEMO_EMAIL} / ${DEMO_PASSWORD}` }, 401)
  }
  if (pathname === '/api/auth/users' && method === 'GET') return json(db.usuarios)
  if (pathname === '/api/auth/register' && method === 'POST') {
    const nuevo = { id: uid(), email: body.email, name: body.name, role: body.role || 'user', entidades: body.entidades || [], createdAt: new Date().toISOString() }
    db.usuarios.push(nuevo)
    return json({ user: nuevo })
  }
  let m = pathname.match(/^\/api\/auth\/users\/([^/]+)\/password$/)
  if (m && method === 'PUT') return json({ ok: true })
  m = pathname.match(/^\/api\/auth\/users\/([^/]+)$/)
  if (m && method === 'DELETE') {
    const idx = db.usuarios.findIndex(u => u.id === m![1])
    if (idx >= 0 && db.usuarios[idx].email === DEMO_EMAIL) return json({ error: 'No puedes eliminar al usuario demo' }, 400)
    if (idx >= 0) db.usuarios.splice(idx, 1)
    return json({ ok: true })
  }

  // --- BITÁCORA (antes que rutas genéricas de leads) ---
  m = pathname.match(/^\/api\/leads\/bitacora\/([^/]+)$/)
  if (m && method === 'DELETE') {
    db.bitacora = db.bitacora.filter(b => b.id !== m![1])
    return json({ ok: true })
  }
  m = pathname.match(/^\/api\/leads\/([^/]+)\/bitacora$/)
  if (m) {
    const leadId = m[1]
    if (method === 'GET') {
      const tipo = search.get('tipo')
      return json(db.bitacora.filter(b => b.leadId === leadId && (!tipo || b.tipo === tipo)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
    }
    if (method === 'POST') {
      const entry = { id: uid(), leadId, tipo: body.tipo, texto: body.texto, autor: body.autor || DEMO_EMAIL, autorNombre: body.autorNombre || 'Admin Demo', createdAt: new Date().toISOString() }
      db.bitacora.push(entry)
      return json(entry)
    }
  }

  // --- HISTORIAL ---
  m = pathname.match(/^\/api\/leads\/([^/]+)\/historial$/)
  if (m && method === 'GET') {
    return json(db.historial.filter(h => h.leadId === m![1]).sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
  }

  // --- IMPORT BULK ---
  if (pathname === '/api/leads/import-bulk' && method === 'POST') {
    const { leads = [], entidadId, modoDuplicados } = body || {}
    let insertados = 0, actualizados = 0, saltados = 0
    for (const l of leads) {
      const dup = db.leads.find(x => x.entidadId === entidadId && x.empresa === l.empresa && x.contacto === l.contacto)
      if (dup) {
        if (modoDuplicados === 'actualizar') { Object.assign(dup, l); actualizados++ }
        else { saltados++ }
      } else {
        db.leads.push({ ...l, id: uid(), entidadId, creadoPor: DEMO_EMAIL, embudo: l.embudo || '', etiquetas: l.etiquetas || [], createdAt: new Date().toISOString() })
        insertados++
      }
    }
    return json({ insertados, actualizados, saltados, errores: 0 })
  }

  // --- LEADS ---
  if (pathname === '/api/leads') {
    if (method === 'GET') {
      const ent = search.get('entidadId')
      return json(ent ? db.leads.filter(l => l.entidadId === ent) : db.leads)
    }
    if (method === 'POST') {
      const lead = { id: uid(), etiquetas: [], embudo: '', ...body, createdAt: new Date().toISOString() }
      db.leads.push(lead)
      syncForecastDeLead(lead)
      return json(lead, 201)
    }
  }
  m = pathname.match(/^\/api\/leads\/([^/]+)$/)
  if (m) {
    const lead = db.leads.find(l => l.id === m![1])
    if (!lead) return json({ error: 'Lead no encontrado' }, 404)
    if (method === 'GET') return json(lead)
    if (method === 'PUT') {
      const { userEmail, ...cambios } = body || {}
      registrarHistorial(lead, cambios, userEmail)
      Object.assign(lead, cambios)
      syncForecastDeLead(lead)
      return json(lead)
    }
    if (method === 'DELETE') {
      db.leads = db.leads.filter(l => l.id !== lead.id)
      db.forecasts = db.forecasts.filter(f => f.leadId !== lead.id)
      db.bitacora = db.bitacora.filter(b => b.leadId !== lead.id)
      db.historial = db.historial.filter(h => h.leadId !== lead.id)
      return json({ ok: true })
    }
  }

  // --- FORECAST ---
  if (pathname === '/api/forecast') {
    if (method === 'GET') {
      let r = db.forecasts
      const f = (k: string) => search.get(k)
      if (f('entidadId')) r = r.filter(x => x.entidadId === f('entidadId'))
      if (f('email')) r = r.filter(x => x.email === f('email'))
      if (f('leadId')) r = r.filter(x => x.leadId === f('leadId'))
      if (f('mes')) r = r.filter(x => x.mes === Number(f('mes')))
      if (f('anio')) r = r.filter(x => x.anio === Number(f('anio')))
      return json(r)
    }
    if (method === 'POST') {
      // upsert por (email, entidadId, mes, anio, leadId)
      const key = (x: any) => [x.email, x.entidadId, x.mes, x.anio, x.leadId ?? null].join('|')
      const existente = db.forecasts.find(x => key(x) === key(body))
      if (existente) { Object.assign(existente, body); return json(existente) }
      const nuevo = { id: uid(), leadId: null, createdAt: new Date().toISOString(), ...body }
      db.forecasts.push(nuevo)
      return json(nuevo, 201)
    }
  }
  m = pathname.match(/^\/api\/forecast\/([^/]+)$/)
  if (m && method === 'DELETE') {
    db.forecasts = db.forecasts.filter(f => f.id !== m![1])
    return json({ ok: true })
  }

  // --- LOGS ---
  if (pathname === '/api/logs') {
    if (method === 'GET') {
      const limit = Number(search.get('limit')) || 200
      return json([...db.logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit))
    }
    if (method === 'POST') {
      const log = { id: uid(), ip: '127.0.0.1', createdAt: new Date().toISOString(), ...body }
      db.logs.push(log)
      return json(log, 201)
    }
  }

  // --- IA ---
  if (pathname === '/api/ai/chat' && method === 'POST') {
    await delay(600) // simula "pensando"
    return json({ response: respuestaIA(body?.message, body?.entidad || body?.entidadId) })
  }

  // --- CHAT (historial del asistente) ---
  if (pathname === '/api/chat/historial' && method === 'GET') {
    const email = search.get('email'), ent = search.get('entidadId')
    return json(db.chat.filter(c => c.email === email && c.entidadId === ent))
  }
  if (pathname === '/api/chat/mensaje' && method === 'POST') {
    const msg = { id: uid(), createdAt: new Date().toISOString(), ...body }
    db.chat.push(msg)
    return json(msg, 201)
  }

  // --- HEALTH ---
  if (pathname === '/api/health') return json({ status: 'ok', mode: 'demo' })

  // --- Catch-all: endpoint no implementado en el mock ---
  console.warn(`[mockApi] Endpoint sin mock: ${method} ${pathname} — respondiendo vacío`)
  return method === 'GET' ? json([]) : json({ ok: true })
}

// ---------- Instalación del interceptor ----------
const fetchOriginal = window.fetch.bind(window)

window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const parsed = new URL(url, window.location.origin)

  // Solo interceptamos rutas /api/*; el resto sigue su curso normal.
  // (indexOf en vez de startsWith: tolera VITE_API_URL vacío o "undefined")
  const apiIdx = parsed.pathname.indexOf('/api/')
  if (apiIdx === -1) {
    return fetchOriginal(input as any, init)
  }
  const apiPath = parsed.pathname.slice(apiIdx)

  const method = (init?.method || 'GET').toUpperCase()
  let body: any = null
  if (init?.body && typeof init.body === 'string') {
    try { body = JSON.parse(init.body) } catch { body = null }
  }

  await delay(120 + Math.random() * 200) // latencia simulada
  try {
    return await handle(apiPath, parsed.searchParams, method, body)
  } catch (e) {
    console.error('[mockApi] Error interno:', e)
    return json({ error: 'Error en mock API' }, 500)
  }
}

console.info(
  '%c🎭 CRM en MODO DEMO %c sin backend — datos de ejemplo en memoria. Login: ' + DEMO_EMAIL + ' / ' + DEMO_PASSWORD,
  'background:#6f42c1;color:#fff;padding:2px 8px;border-radius:4px;font-weight:bold',
  'color:#888'
)