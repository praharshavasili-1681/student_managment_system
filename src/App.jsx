import { useCallback, useEffect, useState } from 'react';
import { supabase, configured } from './supabase';
import Auth from './Auth.jsx';
import Dashboard from './Dashboard.jsx';
import Students from './Students.jsx';
import Courses from './Courses.jsx';
import Enrollments from './Enrollments.jsx';

const TABS = ['Dashboard', 'Students', 'Courses', 'Enrollments'];

export default function App() {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState('Dashboard');
  const [toast, setToast] = useState(null);

  const notify = useCallback((msg, type = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    if (!configured) { setReady(true); return; }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!configured) {
    return (
      <div className="center">
        <div className="card">
          <h2>Supabase not configured</h2>
          <p>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to a <code>.env</code> file
            (local) or GitHub repository secrets (live). See README.</p>
        </div>
      </div>
    );
  }
  if (!ready) return <div className="center">Loading…</div>;
  if (!session) return <Auth notify={notify} toast={toast} />;

  return (
    <div className="app">
      <header>
        <h1>🎓 Student Management</h1>
        <nav>
          {TABS.map((t) => (
            <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>
          ))}
        </nav>
        <div className="user">
          <span>{session.user.email}</span>
          <button className="ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </header>
      <main>
        {tab === 'Dashboard' && <Dashboard notify={notify} />}
        {tab === 'Students' && <Students notify={notify} />}
        {tab === 'Courses' && <Courses notify={notify} />}
        {tab === 'Enrollments' && <Enrollments notify={notify} />}
      </main>
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
