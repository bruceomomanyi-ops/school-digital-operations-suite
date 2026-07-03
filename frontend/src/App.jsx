import React, { useEffect, useMemo, useState } from 'react'

const TABS = ['Overview', 'Students', 'Assets', 'Service Desk', 'Finance', 'API Catalog']
const GRADE_OPTIONS = [
  'Early Years 1',
  'Early Years 2',
  'Early Years 3',
  'Lower Primary 1',
  'Lower Primary 2',
  'Lower Primary 3',
  'Upper Primary 4',
  'Upper Primary 5',
  'Upper Primary 6',
  'Junior Secondary 7',
  'Junior Secondary 8',
  'Senior Secondary 9',
]
const COMPETENCY_AREAS = ['Literacy', 'Numeracy', 'ICT', 'STEM', 'Life Skills', 'Arts', 'PE']
const ASSET_TYPES = ['UPS', 'Printer', 'Scanner', 'Lab Workstation', 'Application Server', 'Networking']
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical']
const STATUS_OPTIONS = ['Active', 'Transitioning', 'Completed', 'Inactive']
const ASSET_STATUS = ['Healthy', 'Warning', 'Critical']

const emptyStudent = {
  studentId: '',
  name: '',
  grade: 'Lower Primary 1',
  focusArea: 'Literacy',
  guardian: '',
  status: 'Active',
  balanceDue: 0,
}

const emptyAsset = {
  assetId: '',
  type: 'Lab Workstation',
  label: '',
  location: '',
  lastService: '',
  nextService: '',
  status: 'Healthy',
}

const emptyTicket = {
  requester: '',
  location: '',
  issue: '',
  priority: 'Medium',
}

const emptyInvoice = {
  studentId: '',
  amount: '',
  term: 'Term 1',
}

function App() {
  const [activeTab, setActiveTab] = useState('Overview')
  const [health, setHealth] = useState(null)
  const [students, setStudents] = useState([])
  const [assets, setAssets] = useState([])
  const [tickets, setTickets] = useState([])
  const [financeQueue, setFinanceQueue] = useState([])
  const [syncLogs, setSyncLogs] = useState([])
  const [apiCatalog, setApiCatalog] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)

  const [studentForm, setStudentForm] = useState(emptyStudent)
  const [editingStudent, setEditingStudent] = useState(null)
  const [studentSearch, setStudentSearch] = useState('')

  const [assetForm, setAssetForm] = useState(emptyAsset)
  const [editingAsset, setEditingAsset] = useState(null)
  const [assetSearch, setAssetSearch] = useState('')

  const [ticketForm, setTicketForm] = useState(emptyTicket)
  const [ticketSearch, setTicketSearch] = useState('')

  const [invoiceForm, setInvoiceForm] = useState(emptyInvoice)

  useEffect(() => {
    refreshAll()
  }, [])

  const fetchJson = async (path, options = {}) => {
    const response = await fetch(path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
    const body = await response.text()
    let data = null
    try {
      data = body ? JSON.parse(body) : null
    } catch {
      data = body
    }

    if (!response.ok) {
      const message = data && data.error ? data.error : response.statusText
      throw new Error(message)
    }

    return data
  }

  const refreshAll = async () => {
    setLoading(true)
    setError(null)
    try {
      await Promise.all([
        fetchHealth(),
        fetchStudents(),
        fetchAssets(),
        fetchTickets(),
        fetchFinanceQueue(),
        fetchSyncLogs(),
        fetchApiCatalog(),
      ])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchHealth = async () => {
    const data = await fetchJson('/api/health')
    setHealth(data)
  }

  const fetchStudents = async () => {
    const data = await fetchJson('/api/students')
    setStudents(Array.isArray(data.items) ? data.items : [])
  }

  const fetchAssets = async () => {
    const data = await fetchJson('/api/assets')
    setAssets(Array.isArray(data.items) ? data.items : [])
  }

  const fetchTickets = async () => {
    const data = await fetchJson('/api/tickets')
    setTickets(Array.isArray(data.items) ? data.items : [])
  }

  const fetchFinanceQueue = async () => {
    const data = await fetchJson('/api/finance/queue')
    setFinanceQueue(Array.isArray(data.items) ? data.items : [])
  }

  const fetchSyncLogs = async () => {
    const data = await fetchJson('/api/finance/logs')
    setSyncLogs(Array.isArray(data.items) ? data.items : [])
  }

  const fetchApiCatalog = async () => {
    const data = await fetchJson('/api/catalog')
    setApiCatalog(Array.isArray(data.items) ? data.items : [])
  }

  const saveStudent = async (event) => {
    event.preventDefault()
    try {
      setLoading(true)
      setError(null)
      const payload = {
        studentId: studentForm.studentId,
        name: studentForm.name,
        grade: studentForm.grade,
        focusArea: studentForm.focusArea,
        guardian: studentForm.guardian,
        status: studentForm.status,
        balanceDue: Number(studentForm.balanceDue) || 0,
      }
      if (editingStudent) {
        await fetchJson(`/api/students/${encodeURIComponent(editingStudent.studentId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        setMessage('Student updated successfully.')
      } else {
        await fetchJson('/api/students', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setMessage('Student added successfully.')
      }
      setStudentForm(emptyStudent)
      setEditingStudent(null)
      await fetchStudents()
      setActiveTab('Students')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const editStudent = (student) => {
    setEditingStudent(student)
    setStudentForm({ ...student })
    setActiveTab('Students')
  }

  const deleteStudent = async (studentId) => {
    if (!window.confirm('Remove this student record?')) return
    try {
      setLoading(true)
      setError(null)
      await fetchJson(`/api/students/${encodeURIComponent(studentId)}`, {
        method: 'DELETE',
      })
      setMessage('Student deleted successfully.')
      await fetchStudents()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const saveAsset = async (event) => {
    event.preventDefault()
    try {
      setLoading(true)
      setError(null)
      const payload = {
        assetId: assetForm.assetId,
        type: assetForm.type,
        label: assetForm.label,
        location: assetForm.location,
        lastService: assetForm.lastService,
        nextService: assetForm.nextService,
        status: assetForm.status,
      }
      if (editingAsset) {
        await fetchJson(`/api/assets/${encodeURIComponent(editingAsset.assetId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        setMessage('Asset updated successfully.')
      } else {
        await fetchJson('/api/assets', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setMessage('Asset added successfully.')
      }
      setAssetForm(emptyAsset)
      setEditingAsset(null)
      await fetchAssets()
      setActiveTab('Assets')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const editAsset = (asset) => {
    setEditingAsset(asset)
    setAssetForm({ ...asset })
    setActiveTab('Assets')
  }

  const deleteAsset = async (assetId) => {
    if (!window.confirm('Remove this asset?')) return
    try {
      setLoading(true)
      setError(null)
      await fetchJson(`/api/assets/${encodeURIComponent(assetId)}`, {
        method: 'DELETE',
      })
      setMessage('Asset deleted successfully.')
      await fetchAssets()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const submitTicket = async (event) => {
    event.preventDefault()
    try {
      setLoading(true)
      setError(null)
      await fetchJson('/api/tickets', {
        method: 'POST',
        body: JSON.stringify(ticketForm),
      })
      setMessage('Support ticket created.')
      setTicketForm(emptyTicket)
      await fetchTickets()
      setActiveTab('Service Desk')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const updateTicketStatus = async (ticketId, status) => {
    try {
      setLoading(true)
      setError(null)
      await fetchJson(`/api/tickets/${encodeURIComponent(ticketId)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setMessage('Ticket status updated.')
      await fetchTickets()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const deleteTicket = async (ticketId) => {
    if (!window.confirm('Delete this ticket?')) return
    try {
      setLoading(true)
      setError(null)
      await fetchJson(`/api/tickets/${encodeURIComponent(ticketId)}`, {
        method: 'DELETE',
      })
      setMessage('Ticket deleted successfully.')
      await fetchTickets()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const addInvoice = async (event) => {
    event.preventDefault()
    try {
      setLoading(true)
      setError(null)
      await fetchJson('/api/finance/queue', {
        method: 'POST',
        body: JSON.stringify({
          studentId: invoiceForm.studentId,
          amount: Number(invoiceForm.amount) || 0,
          term: invoiceForm.term,
        }),
      })
      setMessage('Invoice added to finance queue.')
      setInvoiceForm(emptyInvoice)
      await fetchFinanceQueue()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const runFinanceSync = async () => {
    try {
      setLoading(true)
      setError(null)
      await fetchJson('/api/finance/sync', {
        method: 'POST',
      })
      setMessage('Finance sync completed.')
      await fetchFinanceQueue()
      await fetchSyncLogs()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const filteredStudents = useMemo(() => {
    const term = studentSearch.toLowerCase().trim()
    if (!term) return students
    return students.filter((student) =>
      [student.studentId, student.name, student.grade, student.guardian, student.status]
        .join(' ')
        .toLowerCase()
        .includes(term)
    )
  }, [students, studentSearch])

  const filteredAssets = useMemo(() => {
    const term = assetSearch.toLowerCase().trim()
    if (!term) return assets
    return assets.filter((asset) =>
      [asset.assetId, asset.type, asset.label, asset.location, asset.status]
        .join(' ')
        .toLowerCase()
        .includes(term)
    )
  }, [assets, assetSearch])

  const filteredTickets = useMemo(() => {
    const term = ticketSearch.toLowerCase().trim()
    if (!term) return tickets
    return tickets.filter((ticket) =>
      [ticket.id, ticket.requester, ticket.location, ticket.issue, ticket.priority, ticket.status]
        .join(' ')
        .toLowerCase()
        .includes(term)
    )
  }, [tickets, ticketSearch])

  const healthStatus = health?.status === 'ok' ? 'Online' : health?.status || 'Loading'

  return (
    <div className="app-shell">
      <header className="hero-panel">
        <div>
          <p className="eyebrow">School Operations Platform</p>
          <h1>SchoolMS Operations Suite</h1>
          <p>
            Complete school management with student administration, asset operations, service desk,
            finance sync, and API catalog.
          </p>
        </div>
        <div className="hero-stat-card">
          <span className="stat-label">Backend status</span>
          <strong className={healthStatus === 'Online' ? 'status-good' : 'status-bad'}>
            {healthStatus}
          </strong>
          <p className="stat-caption">Backend at /api is connected and ready.</p>
        </div>
      </header>

      <div className="tab-bar">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab-button ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {message && <div className="message success">{message}</div>}
      {error && <div className="message error">{error}</div>}
      {loading && <div className="message info">Refreshing data...</div>}

      {activeTab === 'Overview' && (
        <section className="section-panel overview-grid">
          <article className="kpi-card overview-card">
            <h3>Students</h3>
            <p>{students.length}</p>
            <span>Records available to view and manage.</span>
          </article>
          <article className="kpi-card overview-card">
            <h3>ICT Assets</h3>
            <p>{assets.length}</p>
            <span>Infrastructure items tracked by the admin team.</span>
          </article>
          <article className="kpi-card overview-card">
            <h3>Support Tickets</h3>
            <p>{tickets.length}</p>
            <span>Active service desk tickets and recent requests.</span>
          </article>
          <article className="kpi-card overview-card">
            <h3>Finance Queue</h3>
            <p>{financeQueue.filter((item) => item.status === 'Pending').length}</p>
            <span>Pending invoices waiting to sync.</span>
          </article>

          <div className="panel-card admin-intro">
            <h2>Admin and viewer experience</h2>
            <p>
              Use the tabs to view current data or manage collections. Student and asset sections
              allow creation, update, and removal of records.
            </p>
          </div>
        </section>
      )}

      {activeTab === 'Students' && (
        <section className="section-panel split-panel">
          <div>
            <div className="section-header">
              <div>
                <h2>Student Management</h2>
                <p>Administer student records and support data visibility.</p>
              </div>
              <input
                className="search-input"
                type="search"
                placeholder="Search students..."
                value={studentSearch}
                onChange={(event) => setStudentSearch(event.target.value)}
              />
            </div>

            <div className="data-table-wrap">
              {filteredStudents.map((student) => (
                <div key={student.studentId} className="data-row">
                  <div>
                    <strong>{student.name}</strong> · {student.grade}
                    <div className="row-meta">Competency: {student.focusArea} · ID: {student.studentId} · Guardian: {student.guardian}</div>
                  </div>
                  <div className="row-actions">
                    <button type="button" onClick={() => editStudent(student)}>
                      Edit
                    </button>
                    <button type="button" className="button-danger" onClick={() => deleteStudent(student.studentId)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {!filteredStudents.length && <div className="empty-state">No student records found.</div>}
            </div>
          </div>

          <div className="form-panel">
            <h3>{editingStudent ? 'Update student record' : 'Add new student'}</h3>
            <form className="form-grid" onSubmit={saveStudent}>
              <label>
                Student ID
                <input
                  required
                  value={studentForm.studentId}
                  onChange={(e) => setStudentForm({ ...studentForm, studentId: e.target.value })}
                  disabled={Boolean(editingStudent)}
                />
              </label>
              <label>
                Name
                <input
                  required
                  value={studentForm.name}
                  onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                />
              </label>
              <label>
                Grade
                <select
                  value={studentForm.grade}
                  onChange={(e) => setStudentForm({ ...studentForm, grade: e.target.value })}
                >
                  {GRADE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Guardian
                <input
                  required
                  value={studentForm.guardian}
                  onChange={(e) => setStudentForm({ ...studentForm, guardian: e.target.value })}
                />
              </label>
              <label>
                Status
                <select
                  value={studentForm.status}
                  onChange={(e) => setStudentForm({ ...studentForm, status: e.target.value })}
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Balance Due
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={studentForm.balanceDue}
                  onChange={(e) => setStudentForm({ ...studentForm, balanceDue: Number(e.target.value) })}
                />
              </label>
              <div className="form-actions">
                <button type="submit">{editingStudent ? 'Save changes' : 'Add student'}</button>
                {editingStudent && (
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => {
                      setEditingStudent(null)
                      setStudentForm(emptyStudent)
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>
      )}

      {activeTab === 'Assets' && (
        <section className="section-panel split-panel">
          <div>
            <div className="section-header">
              <div>
                <h2>Asset Inventory</h2>
                <p>Keep your ICT devices, UPS, printers and servers updated.</p>
              </div>
              <input
                className="search-input"
                type="search"
                placeholder="Search assets..."
                value={assetSearch}
                onChange={(event) => setAssetSearch(event.target.value)}
              />
            </div>

            <div className="data-table-wrap">
              {filteredAssets.map((asset) => (
                <div key={asset.assetId} className="data-row">
                  <div>
                    <strong>{asset.label}</strong> · {asset.type}
                    <div className="row-meta">ID: {asset.assetId} · Location: {asset.location}</div>
                  </div>
                  <div className="row-actions">
                    <button type="button" onClick={() => editAsset(asset)}>
                      Edit
                    </button>
                    <button type="button" className="button-danger" onClick={() => deleteAsset(asset.assetId)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {!filteredAssets.length && <div className="empty-state">No assets found.</div>}
            </div>
          </div>

          <div className="form-panel">
            <h3>{editingAsset ? 'Update asset entry' : 'Add new asset'}</h3>
            <form className="form-grid" onSubmit={saveAsset}>
              <label>
                Asset ID
                <input
                  required
                  value={assetForm.assetId}
                  onChange={(e) => setAssetForm({ ...assetForm, assetId: e.target.value })}
                  disabled={Boolean(editingAsset)}
                />
              </label>
              <label>
                Type
                <select value={assetForm.type} onChange={(e) => setAssetForm({ ...assetForm, type: e.target.value })}>
                  {ASSET_TYPES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Label
                <input
                  required
                  value={assetForm.label}
                  onChange={(e) => setAssetForm({ ...assetForm, label: e.target.value })}
                />
              </label>
              <label>
                Location
                <input
                  required
                  value={assetForm.location}
                  onChange={(e) => setAssetForm({ ...assetForm, location: e.target.value })}
                />
              </label>
              <label>
                Last service
                <input
                  type="date"
                  value={assetForm.lastService}
                  onChange={(e) => setAssetForm({ ...assetForm, lastService: e.target.value })}
                />
              </label>
              <label>
                Next service
                <input
                  type="date"
                  required
                  value={assetForm.nextService}
                  onChange={(e) => setAssetForm({ ...assetForm, nextService: e.target.value })}
                />
              </label>
              <label>
                Status
                <select value={assetForm.status} onChange={(e) => setAssetForm({ ...assetForm, status: e.target.value })}>
                  {ASSET_STATUS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <div className="form-actions">
                <button type="submit">{editingAsset ? 'Save changes' : 'Add asset'}</button>
                {editingAsset && (
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => {
                      setEditingAsset(null)
                      setAssetForm(emptyAsset)
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </section>
      )}

      {activeTab === 'Service Desk' && (
        <section className="section-panel split-panel">
          <div>
            <div className="section-header">
              <div>
                <h2>Service Desk</h2>
                <p>Track tickets, update status, and manage support workflows.</p>
              </div>
              <input
                className="search-input"
                type="search"
                placeholder="Search tickets..."
                value={ticketSearch}
                onChange={(event) => setTicketSearch(event.target.value)}
              />
            </div>

            <div className="data-table-wrap">
              {filteredTickets.map((ticket) => (
                <div key={ticket.id} className="data-row">
                  <div>
                    <strong>{ticket.issue}</strong>
                    <div className="row-meta">
                      {ticket.location} · {ticket.priority} · {ticket.status}
                    </div>
                  </div>
                  <div className="row-actions">
                    <select
                      value={ticket.status}
                      onChange={(e) => updateTicketStatus(ticket.id, e.target.value)}
                    >
                      {['Open', 'In Progress', 'Closed'].map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <button type="button" className="button-danger" onClick={() => deleteTicket(ticket.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {!filteredTickets.length && <div className="empty-state">No tickets found.</div>}
            </div>
          </div>

          <div className="form-panel">
            <h3>Create new support ticket</h3>
            <form className="form-grid" onSubmit={submitTicket}>
              <label>
                Requester
                <input
                  required
                  value={ticketForm.requester}
                  onChange={(e) => setTicketForm({ ...ticketForm, requester: e.target.value })}
                />
              </label>
              <label>
                Location
                <input
                  required
                  value={ticketForm.location}
                  onChange={(e) => setTicketForm({ ...ticketForm, location: e.target.value })}
                />
              </label>
              <label>
                Issue
                <input
                  required
                  value={ticketForm.issue}
                  onChange={(e) => setTicketForm({ ...ticketForm, issue: e.target.value })}
                />
              </label>
              <label>
                Priority
                <select
                  value={ticketForm.priority}
                  onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}
                >
                  {PRIORITIES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <div className="form-actions">
                <button type="submit">Create ticket</button>
              </div>
            </form>
          </div>
        </section>
      )}

      {activeTab === 'Finance' && (
        <section className="section-panel split-panel">
          <div>
            <div className="section-header">
              <div>
                <h2>Finance sync</h2>
                <p>Review pending invoices, add new invoices, and run synchronization.</p>
              </div>
            </div>

            <div className="data-table-wrap">
              {financeQueue.map((invoice) => (
                <div key={invoice.invoiceId} className="data-row">
                  <div>
                    <strong>{invoice.invoiceId}</strong>
                    <div className="row-meta">
                      Student: {invoice.studentId} · {invoice.currency} {invoice.amount.toFixed(2)} · {invoice.term}
                    </div>
                  </div>
                    <div className={`pill ${invoice.status === 'Synced' ? 'pill-success' : 'pill-warning'}`}>
                      {invoice.status}
                    </div>
                </div>
              ))}
              {!financeQueue.length && <div className="empty-state">No invoices currently queued.</div>}
            </div>

            <div className="log-panel">
              <div className="panel-header">
                <h3>Sync log</h3>
                <button type="button" className="button-secondary" onClick={runFinanceSync}>
                  Run sync batch
                </button>
              </div>
              <div className="log-list">
                {syncLogs.slice(0, 12).map((entry) => (
                  <div key={`${entry.invoiceId}-${entry.timestamp}`} className="log-row">
                    <span>{entry.invoiceId}</span>
                    <span>{entry.result}</span>
                    <span>{entry.message}</span>
                    <span>{new Date(entry.timestamp).toLocaleString()}</span>
                  </div>
                ))}
                {!syncLogs.length && <div className="empty-state">No sync events recorded yet.</div>}
              </div>
            </div>
          </div>

          <div className="form-panel">
            <h3>Add invoice to queue</h3>
            <form className="form-grid" onSubmit={addInvoice}>
              <label>
                Student ID
                <input
                  required
                  value={invoiceForm.studentId}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, studentId: e.target.value })}
                />
              </label>
              <label>
                Amount
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={invoiceForm.amount}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: e.target.value })}
                />
              </label>
              <label>
                Term
                <input
                  value={invoiceForm.term}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, term: e.target.value })}
                />
              </label>
              <div className="form-actions">
                <button type="submit">Add invoice</button>
              </div>
            </form>
          </div>
        </section>
      )}

      {activeTab === 'API Catalog' && (
        <section className="section-panel">
          <div className="section-header">
            <div>
              <h2>API Catalog</h2>
              <p>Review the available backend endpoints for data management and integration.</p>
            </div>
          </div>
          <div className="grid">
            {apiCatalog.map((item) => (
              <div key={`${item.method}-${item.path}`} className="card small-card">
                <p className="pill pill-outline">{item.method}</p>
                <h4>{item.path}</h4>
                <p>{item.purpose}</p>
              </div>
            ))}
            {!apiCatalog.length && <div className="empty-state">No API metadata available.</div>}
          </div>
        </section>
      )}
    </div>
  )
}

export default App
