import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase';

const EMPTY = { first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', grade_level: '', status: 'active' };

export default function Students({ notify }) {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('students').select('*').order('created_at', { ascending: false });
    if (error) notify(error.message, 'error'); else setRows(data);
    setLoading(false);
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return rows;
    return rows.filter((r) => `${r.first_name} ${r.last_name} ${r.email} ${r.grade_level ?? ''}`.toLowerCase().includes(t));
  }, [rows, q]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    const payload = {
      first_name: form.first_name.trim(), last_name: form.last_name.trim(),
      email: form.email.trim().toLowerCase(), phone: form.phone || null,
      date_of_birth: form.date_of_birth || null, grade_level: form.grade_level || null, status: form.status,
    };
    const { error } = form.id
      ? await supabase.from('students').update(payload).eq('id', form.id)
      : await supabase.from('students').insert(payload);
    if (error) return notify(error.code === '23505' ? 'A student with this email already exists' : error.message, 'error');
    notify(form.id ? 'Student updated' : 'Student added');
    setForm(null);
    load();
  }

  async function remove(r) {
    if (!window.confirm(`Delete ${r.first_name} ${r.last_name}? Their enrollments will be removed too.`)) return;
    const { error } = await supabase.from('students').delete().eq('id', r.id);
    if (error) return notify(error.message, 'error');
    notify('Student deleted');
    load();
  }

  return (
    <section>
      <div className="bar">
        <h2>Students</h2>
        <input placeholder="Search name, email, grade…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={() => setForm({ ...EMPTY })}>+ Add student</button>
      </div>

      {form && (
        <form className="panel" onSubmit={save}>
          <div className="grid">
            <label>First name<input required value={form.first_name} onChange={set('first_name')} /></label>
            <label>Last name<input required value={form.last_name} onChange={set('last_name')} /></label>
            <label>Email<input type="email" required value={form.email} onChange={set('email')} /></label>
            <label>Phone<input value={form.phone ?? ''} onChange={set('phone')} /></label>
            <label>Date of birth<input type="date" value={form.date_of_birth ?? ''} onChange={set('date_of_birth')} /></label>
            <label>Grade<input value={form.grade_level ?? ''} onChange={set('grade_level')} /></label>
            <label>Status
              <select value={form.status} onChange={set('status')}>
                <option value="active">Active</option><option value="inactive">Inactive</option><option value="graduated">Graduated</option>
              </select>
            </label>
          </div>
          <div className="actions"><button>Save</button><button type="button" className="ghost" onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Grade</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan="6" className="muted">Loading…</td></tr>}
            {!loading && filtered.length === 0 && <tr><td colSpan="6" className="muted">No students found</td></tr>}
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>{r.first_name} {r.last_name}</td><td>{r.email}</td><td>{r.phone ?? '—'}</td>
                <td>{r.grade_level ?? '—'}</td><td><span className={`badge ${r.status}`}>{r.status}</span></td>
                <td className="row-actions">
                  <button className="ghost" onClick={() => setForm({ ...r })}>Edit</button>
                  <button className="danger" onClick={() => remove(r)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
