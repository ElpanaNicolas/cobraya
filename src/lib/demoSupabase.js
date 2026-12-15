// ─────────────────────────────────────────────────────────────
// MODO DEMO — cliente Supabase falso, en memoria (persistido en
// localStorage). Se activa con VITE_DEMO=true en .env.local.
// No toca la base real. Para resetear los datos: localStorage.clear()
// ─────────────────────────────────────────────────────────────

const STORE_KEY = 'cobraya-demo-db-v1'
const SESSION_KEY = 'cobraya-demo-session'
const DEMO_USER = { id: 'demo-user-0001', email: 'demo@cobraya.uy' }

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2))
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d }
const iso = (n) => daysAgo(n).toISOString()
const date = (n) => daysAgo(n).toISOString().slice(0, 10)

// ── Datos inventados ─────────────────────────────────────────
function seed() {
  const P = DEMO_USER.id
  const profiles = [{
    id: P, company: 'Distribuidora La Rambla', whatsapp: '+598 99 555 123', signature: 'Equipo La Rambla',
    plan: 'pro', onboarding_completed: true, wa_provider: 'meta', payment_instructions: 'Transferencia BROU o MercadoPago',
    bank_name: 'BROU', bank_account: '001234567-00001', bank_alias: 'larambla.cobros', mp_access_token: '', mp_public_key: '',
    parent_profile_id: null, pre_due_reminder_days: 3, plan_starts_at: iso(40), plan_expires_at: iso(-20), created_at: iso(120),
  }]

  const clientsSrc = [
    ['Supermercado El Trébol', '21.234.567-0012', '+59899111222', 'compras@eltrebol.uy'],
    ['Construcciones Del Este', '21.345.678-0019', '+59898222333', 'admin@delestecons.uy'],
    ['Farmacia Pocitos', '21.456.789-0015', '+59897333444', 'farmaciapocitos@gmail.com'],
    ['Estudio Contable Ferreira', '21.567.890-0011', '+59896444555', 'info@ferreira.com.uy'],
    ['Logística Río Negro', '21.678.901-0018', '+59895555666', 'pagos@logrionegro.uy'],
    ['Panadería La Espiga', '21.789.012-0014', '+59894666777', 'laespiga.pan@gmail.com'],
    ['Taller Mecánico Carrasco', '21.890.123-0010', '+59899777888', 'tallercarrasco@hotmail.com'],
    ['Restaurante Ciudad Vieja', '21.901.234-0017', '+59898888999', 'reservas@rcv.uy'],
    ['Ferretería Malvín', '22.012.345-0013', '+59897999000', 'ferreteriamalvin@gmail.com'],
    ['Clínica Dental Punta Carretas', '22.123.456-0016', '+59896000111', 'turnos@dentalpc.uy'],
  ]
  const clients = clientsSrc.map(([name, rut, phone, email], i) => ({
    id: uid(), profile_id: P, name, rut, phone, email, created_at: iso(110 - i * 5),
  }))

  // [clientIdx, amount, issuedDaysAgo, dueDaysAgo, status, channel, aiNote]
  const invSrc = [
    [0, 84200, 12, -18, 'paid', 'whatsapp', 'Pagó vía MercadoPago.'],
    [1, 38900, 20, -10, 'reminded', 'whatsapp', 'Leyó el mensaje. Sin respuesta aún.'],
    [2, 12400, 25, -5, 'ai_negotiating', 'whatsapp', 'Propuso plan de 3 cuotas. Cliente respondió "lo consulto".'],
    [3, 24700, 45, 15, 'overdue', 'whatsapp', '3er recordatorio enviado. Sin respuesta en 15 días.'],
    [4, 67300, 5, -25, 'pending', null, null],
    [5, 9800, 8, -22, 'paid', 'whatsapp', 'Pagó por transferencia BROU, comprobante verificado.'],
    [6, 15600, 35, 5, 'overdue', 'whatsapp', 'Dice que paga el viernes.'],
    [7, 42150, 10, -20, 'reminded', 'whatsapp', 'Recordatorio previo al vencimiento enviado.'],
    [8, 7300, 3, -27, 'pending', null, null],
    [9, 31000, 15, -15, 'ai_negotiating', 'whatsapp', 'Pidió 2 cuotas. IA ofreció 50% ahora y 50% en 15 días.'],
    [0, 56800, 40, 10, 'paid', 'whatsapp', null],
    [1, 22300, 50, 20, 'paid', 'whatsapp', null],
    [3, 18900, 70, 40, 'paid', 'email', null],
    [4, 73400, 80, 50, 'paid', 'whatsapp', null],
    [5, 11200, 95, 65, 'paid', 'whatsapp', null],
    [7, 39700, 110, 80, 'paid', 'whatsapp', null],
    [8, 6400, 130, 100, 'paid', 'whatsapp', null],
    [2, 14900, 150, 120, 'paid', 'whatsapp', null],
    [6, 28750, 2, -28, 'pending', null, null],
    [9, 19500, 18, -12, 'paid', 'whatsapp', 'Pagó con Apple Pay.'],
  ]
  const invoices = invSrc.map(([ci, amount, issued, due, status, channel, ai_note], i) => ({
    id: uid(), profile_id: P, client_id: clients[ci].id, cfe_id: `A-${String(1040 + i).padStart(6, '0')}`,
    amount, issued: date(issued), due: date(due), status, channel, ai_note, created_at: iso(issued),
  }))

  const conversations = []
  const messages = []
  const conv = (invIdx, msgs) => {
    const inv = invoices[invIdx]
    const c = { id: uid(), profile_id: P, client_id: inv.client_id, invoice_id: inv.id, created_at: iso(10) }
    conversations.push(c)
    msgs.forEach(([from_role, body, minsAgo, status]) => messages.push({
      id: uid(), conversation_id: c.id, from_role, body, status: status ?? 'read',
      sent_at: new Date(Date.now() - minsAgo * 60000).toISOString(),
    }))
  }
  conv(1, [
    ['agent', 'Hola! Te escribimos de Distribuidora La Rambla 👋 Te recordamos que la factura A-001041 por $38.900 vence en 10 días. Podés pagar acá: cobraya.uy/pagar/A-001041', 60 * 24 * 2],
  ])
  conv(2, [
    ['agent', 'Hola! Te recordamos la factura A-001042 por $12.400. ¿Te queda cómodo pagarla esta semana?', 60 * 24 * 3],
    ['client', 'Hola, este mes estamos complicados con la caja', 60 * 24 * 3 - 30],
    ['agent', 'Entiendo perfectamente. Podemos dividirla en 3 cuotas de $4.133 sin recargo. ¿Te sirve?', 60 * 24 * 3 - 29],
    ['client', 'lo consulto con mi socio y te aviso', 60 * 5, 'delivered'],
  ])
  conv(3, [
    ['agent', 'Hola, la factura A-001043 por $24.700 venció hace 5 días. ¿Podemos ayudarte con algo?', 60 * 24 * 10],
    ['agent', 'Te escribimos nuevamente por la factura A-001043. Recordá que podés pagar con MercadoPago o transferencia.', 60 * 24 * 5],
    ['agent', 'Último recordatorio automático por la factura A-001043 ($24.700). Si ya pagaste, podés mandarnos el comprobante por acá.', 60 * 24 * 1, 'delivered'],
  ])
  conv(6, [
    ['agent', 'Hola! La factura A-001046 por $15.600 está vencida. ¿Cuándo te queda bien abonarla?', 60 * 24 * 2],
    ['client', 'El viernes sin falta te transfiero 🙏', 60 * 3, 'delivered'],
  ])
  conv(0, [
    ['agent', 'Hola! Factura A-001040 por $84.200. Podés pagar con un click acá: cobraya.uy/pagar/A-001040', 60 * 24 * 6],
    ['client', 'Listo, pagado por MP', 60 * 24 * 5],
    ['agent', '¡Recibido! Muchas gracias 🙌 Ya quedó registrado el pago.', 60 * 24 * 5 - 1],
  ])
  conv(9, [
    ['agent', 'Hola! Te recordamos la factura A-001049 por $31.000.', 60 * 24],
    ['client', '¿La puedo pagar en 2 partes?', 60 * 20],
    ['agent', '¡Claro! Podés pagar $15.500 ahora y $15.500 en 15 días. Te paso el link de la primera cuota: cobraya.uy/pagar/A-001049', 60 * 20 - 1],
    ['client', 'dale, mañana pago la primera', 45, 'sent'],
  ])

  const agent_config = [{
    id: uid(), profile_id: P, enabled: true, tone: 'amigable', first_reminder_days: 3, follow_up_days: 5, max_follow_ups: 3,
    offer_payment_plan: true, payment_plan_installments: 3, escalate_after_days: 15, channel_whatsapp: true,
    channel_email: false, working_hours_from: '09:00', working_hours_to: '18:00', created_at: iso(120),
  }]

  const invitations = [
    { id: uid(), profile_id: P, email: 'sofia@larambla.uy', role: 'member', token: uid(), accepted_at: null, expires_at: iso(-5), created_at: iso(2) },
  ]

  return { profiles, clients, invoices, conversations, messages, agent_config, invitations }
}

// ── Persistencia ─────────────────────────────────────────────
let db
try { db = JSON.parse(localStorage.getItem(STORE_KEY)) } catch { db = null }
if (!db) { db = seed(); save() }
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(db)) }

// ── Realtime falso ───────────────────────────────────────────
const listeners = new Set()
function emitInsert(table, row) {
  for (const l of listeners) {
    if (l.table && l.table !== table) continue
    if (l.filter) {
      const [col, rest] = l.filter.split('=')
      const val = rest.replace(/^eq\./, '')
      if (String(row[col]) !== val) continue
    }
    setTimeout(() => l.cb({ new: row, eventType: 'INSERT' }), 0)
  }
}

// ── Parser de select con embeds: '*, clients(name), invoices(x)' ──
function parseSelect(str = '*') {
  const parts = []; let depth = 0, cur = ''
  for (const ch of str) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = '' } else cur += ch
  }
  if (cur.trim()) parts.push(cur.trim())
  const cols = [], embeds = []
  for (const p of parts) {
    const m = p.match(/^(\w+)\((.*)\)$/s)
    if (m) embeds.push({ table: m[1], select: m[2] }); else cols.push(p)
  }
  return { cols, embeds }
}
const singular = (t) => t.replace(/s$/, '')

function project(table, row, selectStr, orderForeign) {
  const { cols, embeds } = parseSelect(selectStr)
  const out = cols.includes('*') || cols.length === 0 && embeds.length === 0
    ? { ...row }
    : Object.fromEntries(cols.map(c => [c, row[c] ?? null]))
  for (const e of embeds) {
    const fk = `${singular(e.table)}_id`
    if (fk in row) {
      const target = (db[e.table] ?? []).find(r => r.id === row[fk])
      out[e.table] = target ? project(e.table, target, e.select) : null
    } else {
      const back = `${singular(table)}_id`
      let rows = (db[e.table] ?? []).filter(r => r[back] === row.id)
      const o = orderForeign?.[e.table]
      if (o) rows = sortRows(rows, o.col, o.asc)
      out[e.table] = rows.map(r => project(e.table, r, e.select))
    }
  }
  return out
}
function sortRows(rows, col, asc) {
  return [...rows].sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (asc ? 1 : -1))
}

// ── Query builder ────────────────────────────────────────────
class Query {
  constructor(table) {
    this.table = table; this.filters = []; this.op = 'select'; this.selectStr = '*'
    this.orders = []; this.orderForeign = {}; this.lim = null; this.mode = 'many'; this.countOpt = null; this.head = false
    this.returning = false
  }
  select(str = '*', opts = {}) {
    if (this.op === 'select') { this.selectStr = str; this.countOpt = opts.count; this.head = !!opts.head }
    else { this.returning = true; this.selectStr = str || '*' }
    return this
  }
  insert(v) { this.op = 'insert'; this.payload = Array.isArray(v) ? v : [v]; return this }
  upsert(v, opts = {}) { this.op = 'upsert'; this.payload = Array.isArray(v) ? v : [v]; this.onConflict = opts.onConflict ?? 'id'; return this }
  update(v) { this.op = 'update'; this.payload = v; return this }
  delete() { this.op = 'delete'; return this }
  eq(c, v) { this.filters.push(r => r[c] === v); return this }
  neq(c, v) { this.filters.push(r => r[c] !== v); return this }
  in(c, vs) { this.filters.push(r => vs.includes(r[c])); return this }
  gt(c, v) { this.filters.push(r => r[c] > v); return this }
  gte(c, v) { this.filters.push(r => r[c] >= v); return this }
  lt(c, v) { this.filters.push(r => r[c] < v); return this }
  lte(c, v) { this.filters.push(r => r[c] <= v); return this }
  is(c, v) { this.filters.push(r => (r[c] ?? null) === v); return this }
  ilike(c, p) { const re = new RegExp('^' + p.replace(/%/g, '.*') + '$', 'i'); this.filters.push(r => re.test(r[c] ?? '')); return this }
  order(col, opts = {}) {
    const asc = opts.ascending !== false
    if (opts.foreignTable || opts.referencedTable) this.orderForeign[opts.foreignTable || opts.referencedTable] = { col, asc }
    else this.orders.push({ col, asc })
    return this
  }
  limit(n) { this.lim = n; return this }
  single() { this.mode = 'single'; return this }
  maybeSingle() { this.mode = 'maybe'; return this }
  then(res, rej) { return Promise.resolve().then(() => this._run()).then(res, rej) }

  _defaults(row) {
    const base = { id: uid(), created_at: new Date().toISOString() }
    if (this.table === 'messages') { delete base.created_at; base.sent_at = new Date().toISOString(); base.status = 'sent' }
    if (this.table === 'invoices') base.status = 'pending'
    if (this.table === 'invitations') { base.token = uid().replace(/-/g, ''); base.role = 'member'; base.accepted_at = null; base.expires_at = iso(-7) }
    return { ...base, ...row }
  }

  _run() {
    const t = (db[this.table] ??= [])
    const match = (r) => this.filters.every(f => f(r))
    let rows
    if (this.op === 'insert') {
      rows = this.payload.map(p => this._defaults(p)); t.push(...rows)
      save(); rows.forEach(r => emitInsert(this.table, r)); simulateReply(this.table, rows)
    } else if (this.op === 'upsert') {
      rows = this.payload.map(p => {
        const ex = t.find(r => r[this.onConflict] === p[this.onConflict])
        if (ex) { Object.assign(ex, p); return ex }
        const n = this._defaults(p); t.push(n); return n
      }); save()
    } else if (this.op === 'update') {
      rows = t.filter(match); rows.forEach(r => Object.assign(r, this.payload)); save()
    } else if (this.op === 'delete') {
      rows = t.filter(match); db[this.table] = t.filter(r => !match(r)); save()
    } else {
      rows = t.filter(match)
      for (const o of [...this.orders].reverse()) rows = sortRows(rows, o.col, o.asc)
      if (this.lim != null) rows = rows.slice(0, this.lim)
    }

    if (this.op !== 'select' && !this.returning) return { data: null, error: null, count: null }
    if (this.head) return { data: null, error: null, count: rows.length }

    const data = rows.map(r => project(this.table, r, this.selectStr, this.orderForeign))
    const count = this.countOpt ? rows.length : null
    if (this.mode === 'single') {
      if (data.length !== 1) return { data: null, error: { message: 'Row not found (demo)' }, count }
      return { data: data[0], error: null, count }
    }
    if (this.mode === 'maybe') return { data: data[0] ?? null, error: null, count }
    return { data, error: null, count }
  }
}

// Cuando "el agente" escribe, el cliente inventado contesta a los pocos segundos
const REPLIES = ['Dale, gracias por avisar 👍', 'Ok, lo pago hoy de tarde', '¿Me pasás el link de nuevo?', 'Perfecto, ya transferí', 'Ahí lo veo, gracias!']
function simulateReply(table, rows) {
  if (table !== 'messages') return
  for (const r of rows) {
    if (r.from_role !== 'agent') continue
    setTimeout(() => {
      const reply = { id: uid(), conversation_id: r.conversation_id, from_role: 'client', status: 'delivered',
        body: REPLIES[Math.floor(Math.random() * REPLIES.length)], sent_at: new Date().toISOString() }
      db.messages.push(reply); save(); emitInsert('messages', reply)
    }, 2500)
  }
}

// ── Auth falso ───────────────────────────────────────────────
const authSubs = new Set()
const makeSession = () => ({ access_token: 'demo', user: DEMO_USER })
let session = localStorage.getItem(SESSION_KEY) === 'out' ? null : makeSession()
const setSession = (s) => {
  session = s; localStorage.setItem(SESSION_KEY, s ? 'in' : 'out')
  authSubs.forEach(cb => cb(s ? 'SIGNED_IN' : 'SIGNED_OUT', s))
}

const auth = {
  async getSession() { return { data: { session }, error: null } },
  async getUser() { return { data: { user: session?.user ?? null }, error: null } },
  onAuthStateChange(cb) { authSubs.add(cb); return { data: { subscription: { unsubscribe: () => authSubs.delete(cb) } } } },
  async signInWithPassword() { setSession(makeSession()); return { data: { session }, error: null } },
  async signUp() { setSession(makeSession()); return { data: { session, user: DEMO_USER }, error: null } },
  async signOut() { setSession(null); return { error: null } },
  async resetPasswordForEmail() { return { data: {}, error: null } },
  async updateUser() { return { data: { user: DEMO_USER }, error: null } },
}

// ── Edge functions falsas ────────────────────────────────────
const functions = {
  async invoke(name, { body } = {}) {
    await new Promise(r => setTimeout(r, 400))
    if (name === 'whatsapp-send' && body?.invoiceId) {
      const inv = db.invoices.find(i => i.id === body.invoiceId)
      if (inv) {
        let c = db.conversations.find(x => x.invoice_id === inv.id)
        if (!c) { c = { id: uid(), profile_id: inv.profile_id, client_id: inv.client_id, invoice_id: inv.id, created_at: new Date().toISOString() }; db.conversations.push(c) }
        const msg = { id: uid(), conversation_id: c.id, from_role: 'agent', status: 'sent', sent_at: new Date().toISOString(),
          body: `Hola! Te recordamos la factura ${inv.cfe_id} por $${Number(inv.amount).toLocaleString('es-UY')}. Podés pagar acá: cobraya.uy/pagar/${inv.cfe_id}` }
        db.messages.push(msg); save(); emitInsert('messages', msg)
      }
    }
    if (name === 'auto-reminder') return { data: { ok: true, sent: 3, demo: true }, error: null }
    return { data: { ok: true, demo: true }, error: null }
  },
}

export const demoSupabase = {
  from: (t) => new Query(t),
  auth,
  functions,
  channel() {
    const subs = []
    const ch = {
      on(_type, opts, cb) { subs.push({ table: opts.table, filter: opts.filter, cb }); return ch },
      subscribe() { subs.forEach(s => listeners.add(s)); return ch },
      _subs: subs,
    }
    return ch
  },
  removeChannel(ch) { ch?._subs?.forEach(s => listeners.delete(s)) },
  storage: { from: () => ({ upload: async () => ({ data: {}, error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
}
