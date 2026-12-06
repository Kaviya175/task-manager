import { useEffect, useMemo, useState } from 'react'
import './App.css'

const amplifyOutputFiles = import.meta.glob('../amplify_outputs.json', { eager: true, import: 'default' })
const amplifyOutputs = amplifyOutputFiles['../amplify_outputs.json']
const backendReady = Boolean(amplifyOutputs)
const client = backendReady ? (await import('aws-amplify/data')).generateClient() : null
if (backendReady) {
  const { Amplify } = await import('aws-amplify')
  Amplify.configure(amplifyOutputs)
}
const today = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())
const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('') || 'U'

function Workspace({ signOut = () => {}, user = { username: 'Local preview', signInDetails: { loginId: 'Local preview' } } }) {
  const [tasks, setTasks] = useState(() => JSON.parse(localStorage.getItem('daymark-tasks') || '[]'))
  const [displayName, setDisplayName] = useState(() => localStorage.getItem('daymark-profile-name') || '')
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileDraft, setProfileDraft] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [theme, setTheme] = useState(() => localStorage.getItem('task-manager-theme') || 'light')
  useEffect(() => {
    if (!client) return undefined
    const subscription = client.models.Task.observeQuery({ sort: { createdAt: 'DESC' } }).subscribe({
      next: ({ items }) => setTasks(items),
      error: () => setError('Could not connect to your task workspace. Check your Amplify backend setup and try again.'),
    })
    return () => subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!client) localStorage.setItem('daymark-tasks', JSON.stringify(tasks))
  }, [tasks])
  useEffect(() => {
    if (!client) return
    client.models.Profile.get({ id: user.userId })
      .then(({ data }) => { if (data?.displayName) setDisplayName(data.displayName) })
      .catch(() => {})
  }, [user.userId])
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('task-manager-theme', theme) }, [theme])
  useEffect(() => {
    if (!client) setDisplayName(localStorage.getItem('daymark-profile-name') || '')
  }, [])
  const completed = tasks.filter(task => task.completed).length
  const pending = tasks.length - completed
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0
  const visibleTasks = useMemo(() => tasks.filter(task => {
    const matchesFilter = filter === 'all' || (filter === 'completed' ? task.completed : !task.completed)
    return matchesFilter && task.title.toLowerCase().includes(query.toLowerCase())
  }), [tasks, filter, query])
  async function addTask(event) {
    event.preventDefault()
    if (!title.trim() || saving) return
    setSaving(true); setError('')
    try {
      if (client) {
        const result = await client.models.Task.create({ title: title.trim(), completed: false, dueDate: dueDate || undefined })
        if (result.errors?.length) throw new Error('Save failed')
      } else setTasks(current => [{ id: crypto.randomUUID(), title: title.trim(), completed: false, dueDate: dueDate || undefined }, ...current])
      setTitle(''); setDueDate('')
    } catch { setError('Your task could not be saved. Please try again.') }
    finally { setSaving(false) }
  }
  async function toggleTask(task) {
    if (client) await client.models.Task.update({ id: task.id, completed: !task.completed })
    else setTasks(current => current.map(item => item.id === task.id ? { ...item, completed: !item.completed } : item))
  }
  async function deleteTask(task) {
    if (client) await client.models.Task.delete({ id: task.id })
    else setTasks(current => current.filter(item => item.id !== task.id))
  }
  async function saveProfile(event) {
    event.preventDefault()
    const nextName = profileDraft.trim()
    if (!nextName || profileSaving) return
    setProfileSaving(true)
    try {
      if (client) {
        const { data: profile } = await client.models.Profile.get({ id: user.userId })
        const result = profile
          ? await client.models.Profile.update({ id: user.userId, displayName: nextName })
          : await client.models.Profile.create({ id: user.userId, displayName: nextName })
        if (result.errors?.length) throw new Error('Profile save failed')
      } else {
        localStorage.setItem('daymark-profile-name', nextName)
      }
      setDisplayName(nextName)
      setProfileOpen(false)
    } catch {
      setError('Could not update your profile name. Please try again.')
    } finally { setProfileSaving(false) }
  }
  const dueSoon = tasks.filter(task => !task.completed && task.dueDate && task.dueDate <= new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10)).length
  const login = displayName || user.signInDetails?.loginId || user.username
  return <main className="app-shell">
    <aside className="sidebar"><a className="brand" href="#home" aria-label="Daymark home"><span className="brand-icon">✳</span><span>daymark<span className="brand-dot">.</span></span></a>
      <div className="workspace-switch"><span className="workspace-avatar">{initials(login)}</span><span className="workspace-copy"><strong>My workspace</strong><small>{backendReady ? 'Personal plan' : 'Local preview'}</small></span><span className="chevron">⌄</span></div>
      <p className="nav-label">WORKSPACE</p><nav className="nav-list" aria-label="Task views"><button className={`nav-item ${filter === 'all' ? 'selected' : ''}`} onClick={() => setFilter('all')}><span className="nav-icon">▦</span>All tasks<span className="nav-count">{tasks.length}</span></button><button className={`nav-item ${filter === 'pending' ? 'selected' : ''}`} onClick={() => setFilter('pending')}><span className="nav-icon">◷</span>In progress<span className="nav-count">{pending}</span></button><button className={`nav-item ${filter === 'completed' ? 'selected' : ''}`} onClick={() => setFilter('completed')}><span className="nav-icon">✓</span>Completed<span className="nav-count">{completed}</span></button></nav>
      <div className="sidebar-spacer"/><div className="sidebar-note"><div className="note-spark">✦</div><strong>A little progress<br/>goes a long way.</strong><p>Keep showing up for what matters.</p></div>
      <button className="nav-item theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}><span className="nav-icon">{theme === 'light' ? '◐' : '☼'}</span>{theme === 'light' ? 'Dark appearance' : 'Light appearance'}</button>
      <button className="profile" onClick={() => { setProfileDraft(displayName || (backendReady ? user.signInDetails?.loginId || user.username : '')); setProfileOpen(true) }}><span className="profile-avatar">{initials(login)}</span><span className="profile-copy"><strong>{login}</strong><small>Edit profile</small></span><span className="profile-menu">···</span></button>
    </aside>
    <section className="main-panel"><header className="topbar"><span className="breadcrumb">My workspace <span>/</span> Tasks</span><div className="top-actions"><span className="date-label">{today}</span><button className="top-avatar profile-open-button" aria-label="Edit profile" onClick={() => { setProfileDraft(displayName || (backendReady ? user.signInDetails?.loginId || user.username : '')); setProfileOpen(true) }}>{initials(login)}</button></div></header>
      <div className="content"><div className="welcome-row"><div><p className="eyebrow">YOUR PERSONAL SPACE</p><h1>Make room for <em>what matters.</em></h1><p className="welcome-subtitle">A calmer way to keep track of everything on your plate.</p></div><div className="welcome-mark">✳</div></div>
        {!backendReady && <div className="preview-banner"><span>✳</span><div><strong>Preview mode</strong><p>Tasks save in this browser. Connect an Amplify backend for secure sign-in and cloud sync.</p></div></div>}
        <div className="summary-grid"><article className="summary-card summary-total"><div className="summary-head"><span>All tasks</span><span className="summary-icon">▦</span></div><div className="summary-value">{tasks.length}<span> tasks</span></div><div className="summary-foot">Everything in one place</div></article><article className="summary-card"><div className="summary-head"><span>In progress</span><span className="summary-icon amber">◷</span></div><div className="summary-value">{pending}<span> tasks</span></div><div className="summary-foot">{dueSoon ? <><b className="urgent">{dueSoon} due soon</b> · stay on track</> : 'One step at a time'}</div></article><article className="summary-card"><div className="summary-head"><span>Completed</span><span className="summary-icon green">✓</span></div><div className="summary-value">{completed}<span> tasks</span></div><div className="progress-track"><span style={{width:`${progress}%`}}/></div><div className="summary-foot">{progress}% of your list complete</div></article></div>
        <section className="task-section"><div className="section-heading"><div><p className="eyebrow">THE PLAN</p><h2>Your tasks <span className="task-total">{tasks.length}</span></h2></div><label className="search-box"><span>⌕</span><input aria-label="Search tasks" placeholder="Find a task..." value={query} onChange={event => setQuery(event.target.value)}/><kbd>⌘ K</kbd></label></div>
          <form className="task-composer" onSubmit={addTask}><span className="composer-plus">＋</span><input aria-label="New task" placeholder="What needs your attention?" value={title} onChange={event => setTitle(event.target.value)} maxLength={180}/><label className="composer-date"><span>↗</span><input aria-label="Due date" type="date" value={dueDate} onChange={event => setDueDate(event.target.value)}/></label><button className="add-button" disabled={!title.trim()||saving}>{saving?'Adding…':'Add task'}<span>↗</span></button></form>
          {error&&<p className="error-banner" role="alert">{error}</p>}
          <div className="list-toolbar"><div className="filter-tabs"><button type="button" className={filter==='all'?'active':''} onClick={()=>setFilter('all')}>All <span>{tasks.length}</span></button><button type="button" className={filter==='pending'?'active':''} onClick={()=>setFilter('pending')}>To do <span>{pending}</span></button><button type="button" className={filter==='completed'?'active':''} onClick={()=>setFilter('completed')}>Done <span>{completed}</span></button></div><span className="sort-label">Recently added <span>⌄</span></span></div>
          <div className="task-list">{visibleTasks.map(task=><article className={`task-row ${task.completed?'is-complete':''}`} key={task.id}><button className={`task-check ${task.completed?'checked':''}`} aria-label={task.completed?`Mark ${task.title} incomplete`:`Complete ${task.title}`} onClick={()=>toggleTask(task)}>{task.completed?'✓':''}</button><div className="task-info"><span className="task-title">{task.title}</span><div className="task-meta">{task.dueDate&&<span className="due-date">Due {new Intl.DateTimeFormat('en',{month:'short',day:'numeric'}).format(new Date(`${task.dueDate}T00:00:00`))}</span>}</div></div><span className={`status-pill ${task.completed?'done':'open'}`}>{task.completed?'Done':'To do'}</span><button className="delete-button" aria-label={`Delete ${task.title}`} onClick={()=>deleteTask(task)}>×</button></article>)}
            {visibleTasks.length===0&&<div className="empty-state"><div className="empty-icon">{query?'⌕':'✳'}</div><h3>{query?'No matches found':filter==='completed'?'Nothing completed yet':'A fresh start.'}</h3><p>{query?'Try another search, or clear your search to see all your tasks.':filter==='completed'?'Complete a task and it will find its way here.':'Add your first task above and give your day a little direction.'}</p></div>}</div>
          <div className="list-footer"><span>Showing {visibleTasks.length} of {tasks.length} tasks</span><span><i/> {backendReady?'Saved to your workspace':'Saved in this browser'}</span></div></section>
        <footer className="footer"><span>Made for a more intentional day.</span><span>daymark <b>✳</b></span></footer></div>
    </section>
    {profileOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setProfileOpen(false) }}><section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title"><button className="modal-close" aria-label="Close profile" onClick={() => setProfileOpen(false)}>×</button><span className="modal-avatar">{initials(profileDraft || login)}</span><p className="eyebrow">YOUR ACCOUNT</p><h2 id="profile-title">Edit your profile</h2><p className="modal-copy">Choose the name shown on your workspace.</p><form onSubmit={saveProfile}><label className="profile-field">Display name<input autoFocus maxLength={60} value={profileDraft} onChange={event => setProfileDraft(event.target.value)} placeholder="Your name" /></label><div className="modal-actions"><button className="cancel-button" type="button" onClick={() => setProfileOpen(false)}>Cancel</button><button className="add-button" disabled={!profileDraft.trim() || profileSaving}>{profileSaving ? 'Saving…' : 'Save name'}</button></div></form>{backendReady && <button className="signout-button" onClick={signOut}>Sign out of this account</button>}</section></div>}
  </main>
}

function App(){
  if (!backendReady) return <Workspace/>
  return <CloudApp/>
}
function CloudApp(){
  const [components,setComponents]=useState(null)
  useEffect(()=>{Promise.all([import('@aws-amplify/ui-react'),import('@aws-amplify/ui-react/styles.css')]).then(([ui])=>setComponents(ui))},[])
  if(!components) return <div className="loading-screen">Loading your workspace…</div>
  const {Authenticator}=components
  return <Authenticator hideSignUp={false}><Workspace/></Authenticator>
}
export default App
