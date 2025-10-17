import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';
import { apiFetch } from './api';

function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [show, setShow] = useState(false);

  const emailValid = /[^@\s]+@[^@\s]+\.[^@\s]+/.test(email);
  const passwordValid = password.length >= 6;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!emailValid) { setError('Enter a valid email'); return; }
    if (!passwordValid) { setError('Password must be at least 6 characters'); return; }
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      onLogin(data.token, data.user);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="card">
      <h2>Admin Login</h2>
      <form onSubmit={submit} className="form">
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.com" aria-invalid={!emailValid}
          />
        </label>
        <label>Password
          <div className="password-field">
            <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••" aria-invalid={!passwordValid} />
            <button type="button" className="password-toggle" onClick={() => setShow((v) => !v)}>{show ? 'Hide' : 'Show'}</button>
          </div>
        </label>
        {!emailValid && <div className="error">Enter a valid email</div>}
        {!passwordValid && <div className="error">Password must be at least 6 characters</div>}
        {error && <div className="error">{error}</div>}
        <button type="submit" disabled={!emailValid || !passwordValid}>Login</button>
      </form>
      
    </div>
  );
}

function AgentForm({ token, onCreated }) {
  const [form, setForm] = useState({ name: '', email: '', mobile: '', password: '' });
  const [error, setError] = useState('');

  const onMobileChange = (e) => {
    const digitsOnly = e.target.value.replace(/\D+/g, '').slice(0, 15);
    setForm({ ...form, mobile: digitsOnly });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[0-9]{10,15}$/.test(form.mobile)) { setError('Enter a valid phone (10-15 digits)'); return; }
    try {
      await apiFetch('/agents', {
        method: 'POST',
        token,
        body: JSON.stringify(form),
      });
      setForm({ name: '', email: '', mobile: '', password: '' });
      onCreated && onCreated();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="agent-form-panel">
      <div className="agent-form-header">
        <h3>Add Agent</h3>
      </div>
      <form onSubmit={submit} className="form agent-form-grid">
        <input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Mobile (digits only)" inputMode="numeric" pattern="[0-9]*" value={form.mobile} onChange={onMobileChange} />
        <input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button type="submit">Add</button>
      </form>
      {error && <div className="error">{error}</div>}
    </div>
  );
}

function AgentList({ agents }) {
  return (
    <div className="card agent-card">
      <h3>Agents</h3>
      <div className="agent-list-wrapper">
        <ul className="agent-list">
          {agents.map((a) => (
            <li key={a._id} className="agent-list-item">{a.name} — {a.email} — {a.mobile}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Uploader({ token }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    try {
      const res = await fetch((process.env.REACT_APP_API_BASE_URL || 'http://localhost:5000/api') + '/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Upload failed');
      const data = await res.json();
      setResult(data);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="card">
      <h3>Upload and Distribute</h3>
      <form onSubmit={submit} className="form">
        <input type="file" accept=".csv,.xlsx,.xls" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <button type="submit">Upload</button>
      </form>
      {error && <div className="error">{error}</div>}
      {result && (
        <div>
          <h4>Batch: {result.batchId}</h4>
          <div className="grid-2">
            <div className="subcard">
              <div><strong>Total rows:</strong> {result.totalRows}</div>
              <div><strong>Valid rows:</strong> {result.validRows}</div>
              <div><strong>Invalid rows:</strong> {result.invalidRows}</div>
            </div>
            <div className="subcard">
              <div><strong>Per Agent:</strong></div>
              <ul className="agent-list">
                {result.perAgent?.map((p, idx) => (
                  <li key={idx} className="agent-list-item">{result.assignments[idx]?.agent?.name || p.agentId} — {p.count} items</li>
                ))}
              </ul>
            </div>
          </div>
          {result.invalidRows > 0 && (
            <div className="subcard">
              <div><strong>Invalid rows:</strong></div>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr><th>#</th><th>Reason</th></tr>
                  </thead>
                  <tbody>
                    {result.invalid?.map((r, i) => (
                      <tr key={i}><td>{r.idx}</td><td>{r.reason}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <div className="subcard">
            <div><strong>Detailed Assignments:</strong></div>
            {result.assignments.map((as) => (
              <div key={as._id} className="subcard">
                <div><strong>Agent:</strong> {as.agent?.name} ({as.agent?.email})</div>
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr><th>#</th><th>FirstName</th><th>Phone</th><th>Notes</th></tr>
                    </thead>
                    <tbody>
                      {as.items.map((it, i) => (
                        <tr key={i}><td>{i+1}</td><td>{it.firstName}</td><td>{it.phone}</td><td>{it.notes}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AssignmentsViewer({ token, agents }) {
  const [selectedAgent, setSelectedAgent] = useState(agents[0]?._id || '');
  const [assignments, setAssignments] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { if (agents.length && !selectedAgent) setSelectedAgent(agents[0]._id); }, [agents, selectedAgent]);

  const load = useCallback(async () => {
    if (!selectedAgent) return;
    try {
      const data = await apiFetch(`/upload/agent/${selectedAgent}`, { token });
      setAssignments(data);
      if (data.length && !selectedBatchId) setSelectedBatchId(data[0].batchId);
    } catch (e) {
      setError(e.message);
    }
  }, [selectedAgent, token, selectedBatchId]);

  useEffect(() => { load(); }, [load]);

  const batchIds = Array.from(new Set(assignments.map(a => a.batchId)));
  const currentItems = assignments
    .filter(a => !selectedBatchId || a.batchId === selectedBatchId)
    .flatMap(a => a.items || []);

  return (
    <div className="card">
      <h3>Assigned Tasks</h3>
      <div className="input-row">
        <label style={{ flex: 1 }}>Agent
          <select value={selectedAgent} onChange={(e) => { setSelectedAgent(e.target.value); setSelectedBatchId(''); }}>
            {agents.map(a => <option key={a._id} value={a._id}>{a.name}</option>)}
          </select>
        </label>
        <label style={{ flex: 1 }}>Batch
          <select value={selectedBatchId} onChange={(e)=>setSelectedBatchId(e.target.value)}>
            {batchIds.map(id => <option key={id} value={id}>{id}</option>)}
          </select>
        </label>
        <button onClick={load}>Refresh</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="muted" style={{ marginBottom: 8 }}>Total items: {currentItems.length}</div>
      {currentItems.length > 0 ? (
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>FirstName</th>
                <th>Phone</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {currentItems.map((it, idx) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td>{it.firstName}</td>
                  <td>{it.phone}</td>
                  <td>{it.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="muted">No assignments yet.</div>
      )}
    </div>
  );
}

function Dashboard({ token, user, onLogout }) {
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [agents, setAgents] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [tab, setTab] = useState('agents'); // 'agents' | 'assignments' | 'upload'

  const loadAgents = useCallback(async () => {
    const data = await apiFetch('/agents', { token });
    setAgents(data);
  }, [token]);

  useEffect(() => { loadAgents(); }, [loadAgents]);

  const changePw = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        token,
        body: JSON.stringify(pw),
      });
      setMsg('Password updated');
      setPw({ currentPassword: '', newPassword: '' });
    } catch (e) {
      setMsg(e.message);
    }
  };

  return (
    <div className="container dashboard-container">
      <div className="header">
        <div className="header-left">
          <button className="toggle-btn" onClick={() => setSidebarOpen(v => !v)}>{sidebarOpen ? '◀' : '▶'}</button>
        </div>
        <div className="tabs">
          <button className={`tab ${tab==='agents'?'active':''}`} onClick={()=>setTab('agents')}>Add Agent</button>
          <button className={`tab ${tab==='assignments'?'active':''}`} onClick={()=>setTab('assignments')}>Assigned Tasks</button>
          <button className={`tab ${tab==='upload'?'active':''}`} onClick={()=>setTab('upload')}>Upload & Distribute</button>
        </div>
        <div className="header-right" />
      </div>
      {showPw && (
        <div className="pw-modal-bg" onClick={() => setShowPw(false)}>
          <div className="pw-modal" onClick={e => e.stopPropagation()}>
            <h3>Change Password</h3>
            <form onSubmit={changePw} className="form">
              <input type="password" placeholder="Current password" value={pw.currentPassword} onChange={(e)=>setPw({...pw,currentPassword:e.target.value})} />
              <input type="password" placeholder="New password (8+ with Aa1!)" value={pw.newPassword} onChange={(e)=>setPw({...pw,newPassword:e.target.value})} />
              <button type="submit">Update</button>
              {msg && <div className="muted">{msg}</div>}
            </form>
            <button className="close-modal" onClick={() => setShowPw(false)}>Close</button>
          </div>
        </div>
      )}
      <div className="dashboard-main">
        <aside className={`left-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
          <div className="avatar-circle">{user.name?.[0]?.toUpperCase() || 'U'}</div>
          <div className="user-name" title={user.name}>{user.name}</div>
          <button onClick={() => setShowPw(true)} className="sidebar-btn">Change Password</button>
          <button onClick={onLogout} className="sidebar-btn">Logout</button>
        </aside>
        <section className="content-area vstack">
          {tab === 'agents' && (
            <>
              <AgentForm token={token} onCreated={loadAgents} />
              <AgentList agents={agents} />
            </>
          )}
          {tab === 'assignments' && (
            <AssignmentsViewer token={token} agents={agents} />
          )}
          {tab === 'upload' && (
            <Uploader token={token} />
          )}
        </section>
      </div>
    </div>
  );
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  });

  const loggedIn = useMemo(() => Boolean(token && user), [token, user]);

  const onLogin = (t, u) => {
    setToken(t);
    setUser(u);
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
  };

  const onLogout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  };

  return (
    <div className="App">
      <h1 className="title">CSTech MERN Assignment</h1>
      {!loggedIn ? (
        <Login onLogin={onLogin} />
      ) : (
        <Dashboard token={token} user={user} onLogout={onLogout} />
      )}
    </div>
  );
}

export default App;
