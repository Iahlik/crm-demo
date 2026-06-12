# CRM Template — Demo de portafolio

Demo interactivo de un CRM multi-empresa desarrollado con React + TypeScript. Esta versión funciona **completamente sin backend**: todas las llamadas a la API son interceptadas por una capa mock en memoria con datos de ejemplo, por lo que puedes crear, editar y mover leads libremente — al recargar la página todo vuelve al estado inicial.

**🔗 Demo en vivo:** [https://crm-demo-brown.vercel.app](https://crm-demo-brown.vercel.app/)

**Credenciales:** `demo@crm.cl` / `demo123` (o el botón "⚡ Entrar como demo")

---

## ✨ Funcionalidades

- **Multi-empresa** — selector de 6 empresas, cada una con su dashboard, pipeline y datos independientes
- **Dashboard** — KPIs, distribución de leads por estado y evolución mensual (Recharts)
- **Gestión de leads** — CRUD completo con formulario de 3 pasos, bitácora de comentarios e historial automático de cambios
- **Pipeline Kanban** — tablero drag & drop por etapas de venta (Lead → MQL → SQL → ... → Adjudicación)
- **Forecast** — proyecciones mensuales por empresa con seguimiento de cumplimiento (proyectado vs. real)
- **Agenda global** — compromisos consolidados de todas las empresas con estados (vencido / hoy / pendiente)
- **Importación / exportación CSV** — carga masiva de leads con mapeo de columnas y manejo de duplicados
- **Asistente IA** — chat flotante que responde sobre los datos del CRM (en esta demo, simulado; en la versión productiva usa la API de Anthropic Claude)
- **Configuración** — gestión de usuarios por empresa y auditoría de logs
- **Responsive** — sidebar fijo en desktop, drawer + bottom nav en móvil

## 🛠 Stack

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + TypeScript + Vite |
| Estilos | Inline styles + Bootstrap |
| Gráficos | Recharts |
| Datos (demo) | Mock API en memoria (interceptor de `fetch`) |
| Deploy | Vercel |

La versión productiva de este sistema usa **Node.js + Express + Prisma + PostgreSQL** con autenticación JWT, integración con Google Calendar y asistente IA conectado a la API de Anthropic.

## 🏗 Arquitectura del modo demo

```
src/
├── mock/
│   └── mockApi.ts      # Intercepta window.fetch para /api/*
│                       # DB en memoria: leads, forecasts, bitácora,
│                       # historial, logs, usuarios y chat
├── pages/              # Vistas del CRM (sin modificaciones de lógica)
├── components/
│   └── AsistenteGlobal.tsx
└── App.tsx             # Routing, sidebar, selector de empresa
```

El mock replica la lógica del backend real: creación automática de forecast al registrar un lead con montos, historial de cambios al editar, y upsert de proyecciones. Las páginas consumen la "API" exactamente igual que en producción — la única diferencia es una línea en `main.tsx`.

## 🚀 Ejecutar localmente

```bash
cd frontend
npm install
npm run dev
```

---

Desarrollado por **Ignacio Larraín** · 2026
