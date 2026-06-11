import { useState, useEffect, useCallback } from 'react'

interface Props {
    color: string
    entidadId: string
    usuario: { email: string; role: string; name: string }
}

const API = import.meta.env.VITE_API_URL
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

type Moneda = 'CLP' | 'USD' | 'UF'

interface Lead {
    id: string
    empresa: string
    contacto: string
    estado: string
    montoSetup?: number
    montoMensual?: number
}

interface Fila {
    mes: string
    mesNum: number
    anio: number
    setup: number
    mensual: number
    real: number
    descripcion: string
    total: number
    forecastId: string | null
    guardado: boolean
    editado: boolean
}

const parsear = (raw: string): number => {
    const s = raw.replace(/[$\s]/g, '').replace(/\./g, '').replace(',', '.').toUpperCase()
    if (s.endsWith('K')) return parseFloat(s) * 1000
    if (s.endsWith('M')) return parseFloat(s) * 1000000
    return parseFloat(s) || 0
}

const fmt = (n: number) => '$' + Math.round(n).toLocaleString('es-CL')

function useWindowSize() {
    const [width, setWidth] = useState(window.innerWidth)
    useEffect(() => {
        const h = () => setWidth(window.innerWidth)
        window.addEventListener('resize', h)
        return () => window.removeEventListener('resize', h)
    }, [])
    return { isMobile: width < 768 }
}

function CeldaMonto({ valor, color, onChange }: {
    valor: number; color: string; onChange: (v: number) => void
}) {
    const [editando, setEditando] = useState(false)
    const [raw, setRaw] = useState('')

    const abrir = () => { setRaw(String(Math.round(valor))); setEditando(true) }
    const cerrar = () => { onChange(parsear(raw)); setEditando(false) }

    if (editando) {
        return (
            <input
                autoFocus
                value={raw}
                onChange={e => setRaw(e.target.value)}
                onBlur={cerrar}
                onKeyDown={e => { if (e.key === 'Enter') cerrar(); if (e.key === 'Escape') setEditando(false) }}
                style={{
                    width: '100%', maxWidth: 110,
                    border: `2px solid ${color}`, borderRadius: 6,
                    padding: '4px 8px', fontSize: 12, outline: 'none',
                    background: color + '0d', color: '#1a1a2e',
                    fontVariantNumeric: 'tabular-nums',
                }}
            />
        )
    }

    return (
        <span
            onClick={abrir}
            title="Click para editar"
            style={{
                cursor: 'text', padding: '4px 8px', borderRadius: 6,
                border: '1.5px dashed #e0e0e0', display: 'inline-block',
                minWidth: 75, fontSize: 12, color: '#1a1a2e',
                transition: 'all 0.15s', userSelect: 'none',
                fontVariantNumeric: 'tabular-nums',
            }}
            onMouseEnter={e => {
                const el = e.currentTarget
                el.style.borderColor = color
                el.style.background = color + '0a'
            }}
            onMouseLeave={e => {
                const el = e.currentTarget
                el.style.borderColor = '#e0e0e0'
                el.style.background = 'transparent'
            }}
        >
            {fmt(valor)}
        </span>
    )
}

function ModalConfirm({ mes, anio, onConfirm, onCancel }: {
    mes: string; anio: number; onConfirm: () => void; onCancel: () => void
}) {
    return (
        <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000,
        }}>
            <div style={{
                background: '#fff', borderRadius: 12, padding: 28,
                maxWidth: 360, width: '90%',
                boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
            }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1a2e', marginBottom: 10 }}>
                    ¿Eliminar proyección?
                </div>
                <div style={{ fontSize: 13, color: '#666', marginBottom: 24, lineHeight: 1.6 }}>
                    Vas a eliminar los datos de <strong>{mes} {anio}</strong>. Esta acción no se puede deshacer.
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                    <button onClick={onCancel}
                        style={{ background: '#f0f0f0', color: '#555', border: 'none', borderRadius: 8, padding: '8px 18px', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                        Cancelar
                    </button>
                    <button onClick={onConfirm}
                        style={{ background: '#dc3545', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                        Eliminar
                    </button>
                </div>
            </div>
        </div>
    )
}

export default function Tabla({ color, entidadId, usuario }: Props) {
    const { isMobile } = useWindowSize()
    const [leads, setLeads] = useState<Lead[]>([])
    const [leadSeleccionado, setLeadSeleccionado] = useState<Lead | null>(null)
    const [filas, setFilas] = useState<Fila[]>([])
    const [loading, setLoading] = useState(false)
    const [loadingLeads, setLoadingLeads] = useState(true)
    const [guardando, setGuardando] = useState(false)
    const [guardadoOk, setGuardadoOk] = useState(false)
    const [eliminando, setEliminando] = useState<number | null>(null)
    const [confirmarIdx, setConfirmarIdx] = useState<number | null>(null)
    const [error, setError] = useState<string | null>(null)

    // Indicadores
    const [uf, setUf] = useState<number>(0)
    const [usd, setUsd] = useState<number>(0)
    const [moneda, setMoneda] = useState<Moneda>('CLP')
    const [loadingIndicadores, setLoadingIndicadores] = useState(true)
    const [errorIndicadores, setErrorIndicadores] = useState(false)

    const [kpisTotales, setKpisTotales] = useState<{
        totalSetup: number; totalMensual: number; totalReal: number; totalProyectado: number
    }>({ totalSetup: 0, totalMensual: 0, totalReal: 0, totalProyectado: 0 })

    // Fetch indicadores desde el backend (evita CORS con mindicador.cl)
    useEffect(() => {
        setLoadingIndicadores(true)
        setErrorIndicadores(false)
        fetch(`${API}/api/indicadores`)
            .then(r => r.json())
            .then(d => { setUf(d.uf); setUsd(d.usd) })
            .catch(() => setErrorIndicadores(true))
            .finally(() => setLoadingIndicadores(false))
    }, [])

    // Formateo según moneda seleccionada
    const fmtMoneda = (clp: number): string => {
        if (moneda === 'USD') return usd > 0 ? 'USD ' + Math.round(clp / usd).toLocaleString('es-CL') : 'USD —'
        if (moneda === 'UF') return uf > 0 ? 'UF ' + (clp / uf).toFixed(1) : 'UF —'
        return fmt(clp)
    }

    // Línea secundaria con equivalencias
    const fmtSecundario = (clp: number): string | null => {
        if (!uf || !usd || clp === 0) return null
        if (moneda === 'CLP') return `USD ${Math.round(clp / usd).toLocaleString('es-CL')} · UF ${(clp / uf).toFixed(1)}`
        if (moneda === 'USD') return `${fmt(clp)} · UF ${(clp / uf).toFixed(1)}`
        return `${fmt(clp)} · USD ${Math.round(clp / usd).toLocaleString('es-CL')}`
    }

    // Cargar todos los leads de la entidad
    useEffect(() => {
        const fetchLeads = async () => {
            setLoadingLeads(true)
            try {
                const res = await fetch(`${API}/api/leads?entidadId=${entidadId}`)
                const data = await res.json()
                const lista = Array.isArray(data) ? data : []
                setLeads(lista)
                if (lista.length > 0) setLeadSeleccionado(lista[0])
            } catch {
                setError('No se pudieron cargar los leads')
            }
            setLoadingLeads(false)
        }
        fetchLeads()
    }, [entidadId])

    // KPIs consolidados
    const cargarKpisTotales = useCallback(async () => {
        try {
            const params = new URLSearchParams({ entidadId, email: usuario.email })
            const res = await fetch(`${API}/api/forecast?${params}`)
            const data = await res.json()
            const lista = Array.isArray(data) ? data : []
            setKpisTotales({
                totalSetup: lista.reduce((s: number, f: any) => s + (f.montoSetup ?? 0), 0),
                totalMensual: lista.reduce((s: number, f: any) => s + (f.montoMensual ?? 0), 0),
                totalReal: lista.reduce((s: number, f: any) => s + (f.montoReal ?? 0), 0),
                totalProyectado: lista.reduce((s: number, f: any) => s + (f.montoForecast ?? 0), 0),
            })
        } catch { /* silencioso */ }
    }, [entidadId, usuario.email])

    // Generar 12 filas
    const generarFilas = useCallback((forecasts: any[], lead?: Lead | null): Fila[] => {
        const now = new Date()
        const mesActual = now.getMonth()
        const anioActual = now.getFullYear()

        return Array.from({ length: 12 }, (_, i) => {
            const mesIdx = (mesActual + i) % 12
            const anio = anioActual + Math.floor((mesActual + i) / 12)
            const mesNum = mesIdx + 1

            const guardado = Array.isArray(forecasts)
                ? forecasts.find(f => f.mes === mesNum && f.anio === anio)
                : null

            const setupDefault = !guardado && i === 0 ? (lead?.montoSetup ?? 0) : 0
            const mensualDefault = !guardado && i === 0 ? (lead?.montoMensual ?? 0) : 0

            const setup = guardado?.montoSetup ?? setupDefault
            const mensual = guardado?.montoMensual ?? mensualDefault
            const real = guardado?.montoReal ?? 0

            return {
                mes: MESES[mesIdx],
                mesNum,
                anio,
                setup,
                mensual,
                real,
                descripcion: guardado?.descripcion ?? '',
                total: guardado?.montoForecast ?? (setup + mensual),
                forecastId: guardado?.id ?? null,
                guardado: !!guardado,
                editado: !guardado && i === 0 && (setupDefault > 0 || mensualDefault > 0),
            }
        })
    }, [])

    // Cargar datos del lead seleccionado
    const cargarDatosLead = useCallback(async (lead: Lead) => {
        if (!lead) return
        setLoading(true)
        setError(null)
        try {
            const params = new URLSearchParams({
                entidadId,
                email: usuario.email,
                leadId: lead.id,
            })
            const res = await fetch(`${API}/api/forecast?${params}`)
            const data = await res.json()
            setFilas(generarFilas(Array.isArray(data) ? data : [], lead))
        } catch {
            setError('No se pudieron cargar los datos')
            setFilas(generarFilas([], lead))
        }
        setLoading(false)
    }, [entidadId, usuario.email, generarFilas])

    useEffect(() => {
        if (leadSeleccionado) {
            cargarDatosLead(leadSeleccionado)
            cargarKpisTotales()
        }
    }, [leadSeleccionado, cargarDatosLead, cargarKpisTotales])

    const actualizarFila = (idx: number, campo: keyof Fila, valor: number | string) => {
        setGuardadoOk(false)
        setFilas(prev => {
            const next = [...prev]
            const fila = { ...next[idx], [campo]: valor, editado: true, guardado: false }
            if (campo === 'setup' || campo === 'mensual') {
                fila.total = Number(fila.setup) + Number(fila.mensual)
            }
            next[idx] = fila
            return next
        })
    }

    const guardarTodo = async () => {
        if (!leadSeleccionado) return
        setGuardando(true)
        setError(null)
        setGuardadoOk(false)

        let errores = 0

        for (const fila of filas) {
            try {
                const res = await fetch(`${API}/api/forecast`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: usuario.email,
                        entidadId,
                        leadId: leadSeleccionado.id,
                        mes: fila.mesNum,
                        anio: fila.anio,
                        montoForecast: fila.total,
                        montoReal: fila.real,
                        montoSetup: fila.setup,
                        montoMensual: fila.mensual,
                        leadsForecast: 0,
                    })
                })
                if (!res.ok) errores++
            } catch {
                errores++
            }
        }

        if (errores === 0) {
            setGuardadoOk(true)
            await cargarDatosLead(leadSeleccionado)
            await cargarKpisTotales()
        } else {
            setError(`${errores} fila(s) no se pudieron guardar`)
        }

        setGuardando(false)
    }

    const ejecutarEliminar = async () => {
        if (confirmarIdx === null || !leadSeleccionado) return
        const idx = confirmarIdx
        const fila = filas[idx]
        setConfirmarIdx(null)

        if (!fila.forecastId) {
            setFilas(prev => {
                const next = [...prev]
                next[idx] = { ...next[idx], setup: 0, mensual: 0, real: 0, descripcion: '', total: 0, guardado: false, editado: false }
                return next
            })
            return
        }

        setEliminando(idx)
        try {
            const res = await fetch(`${API}/api/forecast/${fila.forecastId}`, { method: 'DELETE' })
            if (!res.ok) throw new Error()
            setFilas(prev => {
                const next = [...prev]
                next[idx] = { ...next[idx], setup: 0, mensual: 0, real: 0, descripcion: '', total: 0, forecastId: null, guardado: false, editado: false }
                return next
            })
            await cargarKpisTotales()
        } catch {
            setError(`Error al eliminar ${fila.mes} ${fila.anio}`)
        }
        setEliminando(null)
    }

    const totalSetupLead = filas.reduce((s, f) => s + f.setup, 0)
    const totalMensualLead = filas.reduce((s, f) => s + f.mensual, 0)
    const totalRealLead = filas.reduce((s, f) => s + f.real, 0)
    const totalGeneralLead = filas.reduce((s, f) => s + f.total, 0)

    const anioActual = new Date().getFullYear()
    const mesActual = new Date().getMonth() + 1

    const coloresEstado: Record<string, string> = {
        'Cerrado ganado': '#198754', 'Cerrado perdido': '#dc3545',
        'Propuesta enviada': '#ffc107', 'Reunión agendada': '#6f42c1',
    }

    // Toggle reutilizable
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
                        opacity: m !== 'CLP' && errorIndicadores ? 0.4 : 1,
                        transition: 'all 0.15s',
                    }}>
                    {m}
                </button>
            ))}
        </div>
    )

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 14 : 20 }}>

            {confirmarIdx !== null && (
                <ModalConfirm
                    mes={filas[confirmarIdx].mes}
                    anio={filas[confirmarIdx].anio}
                    onConfirm={ejecutarEliminar}
                    onCancel={() => setConfirmarIdx(null)}
                />
            )}

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', flexDirection: isMobile ? 'column' : 'row', gap: 12 }}>
                <div>
                    <h3 style={{ margin: 0, fontWeight: 700, color: '#1a1a2e', fontSize: isMobile ? 16 : 18 }}>
                        Tabla de proyecciones
                    </h3>
                    <p style={{ margin: '4px 0 0', color: '#888', fontSize: 12 }}>
                        Proyección por lead · edita mes a mes · guarda todo de una vez
                    </p>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    {/* Indicadores */}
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
                    {!loadingIndicadores && errorIndicadores && (
                        <div style={{ fontSize: 11, color: '#dc3545', background: '#fff5f5', borderRadius: 8, padding: '4px 10px' }}>
                            ⚠ Sin indicadores
                        </div>
                    )}
                    <MonedaToggle />
                </div>
            </div>

            {/* KPIs consolidados */}
            <div style={{ background: '#1a1a2e', borderRadius: 12, padding: isMobile ? 14 : 20 }}>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', fontWeight: 600, marginBottom: 12, letterSpacing: 0.5 }}>
                    PROYECCIÓN CONSOLIDADA — TODOS LOS LEADS
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: isMobile ? 10 : 14 }}>
                    {[
                        { label: 'Total Setup', valor: kpisTotales.totalSetup, c: '#0d6efd' },
                        { label: 'Total Mensual', valor: kpisTotales.totalMensual, c: '#6f42c1' },
                        { label: 'Total Real', valor: kpisTotales.totalReal, c: '#198754' },
                        { label: 'Total Proyectado', valor: kpisTotales.totalProyectado, c: color },
                    ].map((k, i) => (
                        <div key={i} style={{
                            background: 'rgba(255,255,255,0.07)', borderRadius: 10,
                            padding: isMobile ? '10px 12px' : '14px 16px',
                            borderTop: `3px solid ${k.c}`,
                            gridColumn: i === 3 && isMobile ? 'span 2' : 'span 1',
                        }}>
                            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', marginBottom: 4 }}>{k.label}</div>
                            <div style={{ fontSize: isMobile ? 14 : 17, fontWeight: 700, color: k.c, fontVariantNumeric: 'tabular-nums' }}>
                                {fmtMoneda(k.valor)}
                            </div>
                            {!isMobile && fmtSecundario(k.valor) && (
                                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', marginTop: 3, fontVariantNumeric: 'tabular-nums' }}>
                                    {fmtSecundario(k.valor)}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Selector de lead */}
            <div style={{ background: '#fff', borderRadius: 12, padding: isMobile ? 14 : 20, boxShadow: '0 1px 8px rgba(0,0,0,0.06)' }}>
                <div style={{ fontSize: 12, color: '#888', marginBottom: 8, fontWeight: 600 }}>SELECCIONAR LEAD</div>
                {loadingLeads ? (
                    <div style={{ color: '#aaa', fontSize: 13 }}>Cargando leads...</div>
                ) : (
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                        <select
                            value={leadSeleccionado?.id ?? ''}
                            onChange={e => {
                                const lead = leads.find(l => l.id === e.target.value)
                                if (lead) { setLeadSeleccionado(lead); setGuardadoOk(false); setError(null) }
                            }}
                            style={{ flex: 1, minWidth: 200, border: `1.5px solid ${color}`, borderRadius: 8, padding: '9px 12px', fontSize: 13, outline: 'none', background: '#fff', color: '#1a1a2e', cursor: 'pointer' }}
                        >
                            {leads.map(l => (
                                <option key={l.id} value={l.id}>{l.empresa} — {l.contacto}</option>
                            ))}
                        </select>
                        {leadSeleccionado && (
                            <span style={{ fontSize: 11, background: (coloresEstado[leadSeleccionado.estado] ?? color) + '22', color: coloresEstado[leadSeleccionado.estado] ?? color, borderRadius: 20, padding: '4px 12px', fontWeight: 600 }}>
                                {leadSeleccionado.estado}
                            </span>
                        )}
                        <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
                            <button
                                onClick={() => leadSeleccionado && cargarDatosLead(leadSeleccionado)}
                                style={{ background: 'transparent', border: `1.5px solid ${color}`, borderRadius: 8, padding: '7px 14px', fontSize: 12, color, cursor: 'pointer', fontWeight: 600 }}
                            >
                                ↻ Recargar
                            </button>
                            {!isMobile && (
                                <button
                                    onClick={guardarTodo}
                                    disabled={guardando}
                                    style={{ background: guardando ? '#ccc' : guardadoOk ? '#198754' : color, color: '#fff', border: 'none', borderRadius: 8, padding: '7px 20px', fontSize: 12, cursor: guardando ? 'not-allowed' : 'pointer', fontWeight: 700, transition: 'background 0.2s' }}
                                >
                                    {guardando ? 'Guardando...' : guardadoOk ? '✓ Guardado' : '💾 Guardar proyección'}
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Feedback */}
            {error && (
                <div style={{ padding: '10px 16px', background: '#fff5f5', borderRadius: 8, border: '1px solid #ffe0e0', fontSize: 13, color: '#c53030' }}>⚠ {error}</div>
            )}
            {guardadoOk && (
                <div style={{ padding: '10px 16px', background: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0', fontSize: 13, color: '#198754', fontWeight: 600 }}>
                    ✓ Proyección guardada correctamente para {leadSeleccionado?.empresa}
                </div>
            )}

            {/* Tabla */}
            {leadSeleccionado && (
                <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 1px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
                    <div style={{ padding: '12px 18px', borderBottom: '1px solid #f0f0f0', background: '#fafafa', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <div>
                            <span style={{ fontWeight: 700, fontSize: 13, color: '#1a1a2e' }}>{leadSeleccionado.empresa}</span>
                            <span style={{ fontSize: 11, color: '#888', marginLeft: 8 }}>{leadSeleccionado.contacto}</span>
                        </div>
                        {!isMobile && (
                            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                                <div style={{ fontSize: 11, color: '#aaa', display: 'flex', gap: 16 }}>
                                    <span>💡 Click en monto para editar</span>
                                    <span>· Setup + Mensual = Total presup.</span>
                                </div>
                                <MonedaToggle />
                            </div>
                        )}
                    </div>

                    {loading ? (
                        <div style={{ padding: 40, textAlign: 'center', color: '#aaa', fontSize: 13 }}>Cargando...</div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: isMobile ? 11 : 13 }}>
                                <thead>
                                    <tr style={{ background: '#fafafa' }}>
                                        {['Mes', 'Setup presup.', 'Mensual presup.', ...(isMobile ? [] : ['Descripción']), 'Total presup.', 'Monto real', 'Dif.', ''].map((h, i) => (
                                            <th key={i} style={{ padding: isMobile ? '8px 8px' : '10px 14px', textAlign: 'left', color: '#888', fontWeight: 500, fontSize: 11, whiteSpace: 'nowrap', borderBottom: '1px solid #f0f0f0' }}>
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filas.map((fila, idx) => {
                                        const esActual = fila.mesNum === mesActual && fila.anio === anioActual
                                        const isDeleting = eliminando === idx
                                        const tieneData = fila.guardado || fila.setup > 0 || fila.mensual > 0 || fila.real > 0
                                        const diferencia = fila.real - fila.total
                                        const difColor = diferencia >= 0 ? '#198754' : '#dc3545'

                                        return (
                                            <tr key={`${fila.mesNum}-${fila.anio}`}
                                                style={{ borderTop: '1px solid #f5f5f5', background: esActual ? color + '06' : 'transparent', opacity: isDeleting ? 0.4 : 1, transition: 'opacity 0.2s' }}>

                                                <td style={{ padding: isMobile ? '10px 8px' : '12px 14px', whiteSpace: 'nowrap' }}>
                                                    <span style={{ fontWeight: esActual ? 700 : 500, color: esActual ? color : '#444', fontSize: isMobile ? 11 : 13 }}>
                                                        {fila.mes}{fila.anio !== anioActual ? ` ${fila.anio}` : ''}
                                                    </span>
                                                    {esActual && (
                                                        <span style={{ marginLeft: 4, fontSize: 9, fontWeight: 700, background: color + '20', color, borderRadius: 20, padding: '1px 5px', textTransform: 'uppercase' }}>
                                                            hoy
                                                        </span>
                                                    )}
                                                    {fila.guardado && !fila.editado && (
                                                        <div style={{ fontSize: 9, color: '#198754', marginTop: 2, fontWeight: 600 }}>✓ guardado</div>
                                                    )}
                                                    {fila.editado && (
                                                        <div style={{ fontSize: 9, color: '#fd7e14', marginTop: 2 }}>sin guardar</div>
                                                    )}
                                                </td>

                                                {/* CeldaMonto siempre en CLP — el toggle es solo para display de totales */}
                                                <td style={{ padding: isMobile ? '8px' : '10px 14px' }}>
                                                    <CeldaMonto valor={fila.setup} color='#0d6efd' onChange={v => actualizarFila(idx, 'setup', v)} />
                                                </td>

                                                <td style={{ padding: isMobile ? '8px' : '10px 14px' }}>
                                                    <CeldaMonto valor={fila.mensual} color='#6f42c1' onChange={v => actualizarFila(idx, 'mensual', v)} />
                                                </td>

                                                {!isMobile && (
                                                    <td style={{ padding: '10px 14px' }}>
                                                        <input
                                                            value={fila.descripcion}
                                                            onChange={e => actualizarFila(idx, 'descripcion', e.target.value)}
                                                            placeholder="ej. KronoIA contrato"
                                                            style={{ border: '1.5px dashed #e0e0e0', borderRadius: 6, padding: '4px 8px', fontSize: 12, color: '#555', outline: 'none', width: 160, background: 'transparent', transition: 'border-color 0.15s' }}
                                                            onFocus={e => { e.target.style.borderColor = color; e.target.style.borderStyle = 'solid' }}
                                                            onBlur={e => { e.target.style.borderColor = '#e0e0e0'; e.target.style.borderStyle = 'dashed' }}
                                                        />
                                                    </td>
                                                )}

                                                <td style={{ padding: isMobile ? '8px' : '10px 14px' }}>
                                                    <div>
                                                        <span style={{ fontWeight: 700, color: fila.total > 0 ? color : '#ccc', fontSize: isMobile ? 11 : 13, fontVariantNumeric: 'tabular-nums' }}>
                                                            {fmtMoneda(fila.total)}
                                                        </span>
                                                        {!isMobile && fmtSecundario(fila.total) && (
                                                            <div style={{ fontSize: 10, color: '#bbb', marginTop: 2, fontVariantNumeric: 'tabular-nums' }}>
                                                                {fmtSecundario(fila.total)}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>

                                                <td style={{ padding: isMobile ? '8px' : '10px 14px' }}>
                                                    <CeldaMonto valor={fila.real} color='#198754' onChange={v => actualizarFila(idx, 'real', v)} />
                                                </td>

                                                <td style={{ padding: isMobile ? '8px' : '10px 14px', whiteSpace: 'nowrap' }}>
                                                    {fila.total > 0 || fila.real > 0 ? (
                                                        <span style={{ fontSize: isMobile ? 10 : 12, fontWeight: 600, color: difColor, fontVariantNumeric: 'tabular-nums' }}>
                                                            {diferencia >= 0 ? '+' : ''}{fmtMoneda(diferencia)}
                                                        </span>
                                                    ) : (
                                                        <span style={{ color: '#ddd', fontSize: 11 }}>—</span>
                                                    )}
                                                </td>

                                                <td style={{ padding: isMobile ? '8px 4px' : '10px 10px', textAlign: 'center' }}>
                                                    {tieneData && (
                                                        <button
                                                            onClick={() => setConfirmarIdx(idx)}
                                                            disabled={isDeleting}
                                                            title="Eliminar fila"
                                                            style={{ background: 'transparent', border: '1px solid #f0f0f0', borderRadius: 6, padding: '4px 7px', cursor: isDeleting ? 'not-allowed' : 'pointer', fontSize: 12, color: '#ccc', transition: 'all 0.15s' }}
                                                            onMouseEnter={e => { const el = e.currentTarget; el.style.borderColor = '#dc3545'; el.style.color = '#dc3545'; el.style.background = '#fff5f5' }}
                                                            onMouseLeave={e => { const el = e.currentTarget; el.style.borderColor = '#f0f0f0'; el.style.color = '#ccc'; el.style.background = 'transparent' }}
                                                        >
                                                            {isDeleting ? '...' : '🗑'}
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>

                                <tfoot>
                                    <tr style={{ borderTop: '2px solid #e8e8e8', background: '#fafafa' }}>
                                        <td style={{ padding: isMobile ? '10px 8px' : '12px 14px', fontWeight: 700, color: '#1a1a2e', fontSize: 13 }}>TOTAL</td>
                                        <td style={{ padding: isMobile ? '10px 8px' : '12px 14px', fontWeight: 700, color: '#0d6efd', fontVariantNumeric: 'tabular-nums' }}>{fmtMoneda(totalSetupLead)}</td>
                                        <td style={{ padding: isMobile ? '10px 8px' : '12px 14px', fontWeight: 700, color: '#6f42c1', fontVariantNumeric: 'tabular-nums' }}>{fmtMoneda(totalMensualLead)}</td>
                                        {!isMobile && <td />}
                                        <td style={{ padding: isMobile ? '10px 8px' : '12px 14px', fontWeight: 700, color, fontVariantNumeric: 'tabular-nums' }}>
                                            <div>{fmtMoneda(totalGeneralLead)}</div>
                                            {!isMobile && fmtSecundario(totalGeneralLead) && (
                                                <div style={{ fontSize: 10, color: '#bbb', marginTop: 2 }}>{fmtSecundario(totalGeneralLead)}</div>
                                            )}
                                        </td>
                                        <td style={{ padding: isMobile ? '10px 8px' : '12px 14px', fontWeight: 700, color: '#198754', fontVariantNumeric: 'tabular-nums' }}>{fmtMoneda(totalRealLead)}</td>
                                        <td style={{ padding: isMobile ? '10px 8px' : '12px 14px', fontWeight: 700, color: totalRealLead >= totalGeneralLead && totalGeneralLead > 0 ? '#198754' : '#dc3545', fontVariantNumeric: 'tabular-nums' }}>
                                            {totalGeneralLead > 0 || totalRealLead > 0 ? (
                                                <>{totalRealLead - totalGeneralLead >= 0 ? '+' : ''}{fmtMoneda(totalRealLead - totalGeneralLead)}</>
                                            ) : '—'}
                                        </td>
                                        <td />
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Botón guardar móvil */}
            {isMobile && leadSeleccionado && (
                <button
                    onClick={guardarTodo}
                    disabled={guardando}
                    style={{ background: guardando ? '#ccc' : guardadoOk ? '#198754' : color, color: '#fff', border: 'none', borderRadius: 10, padding: '14px', fontSize: 14, cursor: guardando ? 'not-allowed' : 'pointer', fontWeight: 700, width: '100%', marginBottom: 16 }}
                >
                    {guardando ? 'Guardando...' : guardadoOk ? '✓ Guardado' : '💾 Guardar proyección'}
                </button>
            )}
        </div>
    )
}