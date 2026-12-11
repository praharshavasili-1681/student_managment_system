import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

const EMPTY = { code: '', name: '', credits: 3, instructor: '' };

export default function Courses({ notify }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('courses').select('*').order('code');
    if (error) notify(error.message, 'error'); else setRows(data);
    setLoading(false);
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    const payload = {
      code: form.code.trim().toUpperCase(), name: form.name.trim(),
      credits: Number(form.credits), instructor: form.instructor || null,
    };
    const { error } = form.id
      ? await supabase.from('courses').update(payload).eq('id', form.id)
      : await supabase.from('courses').insert(payload);
    if (error) return notify(error.code === '23505' ? 'Course code already exists' : error.message, 'error');
    notify(form.id ? 'Course updated' : 'Course added');
    setForm(null);
    load();
  }

  async function remove(r) {
    if (!window.confirm(`Delete course ${r.code}? Its enrollments will be removed too.`)) return;
    const { error } = await supabase.from('courses').delete().eq('id', r.id);
    if (error) return notify(error.message, 'error');
    notify('Course deleted');
    load();
  }

  return (
    <section>
      <div className="bar">
        <h2>Courses</h2>
        <button onClick={() => setForm({ ...EMPTY })}>+ Add course</button>
      </div>
      {form && (
        <form className="panel" onSubmit={save}>
          <div className="grid">
            <label>Code<input required value={form.code} onChange={set('code')} /></label>
            <label>Name<input required value={form.name} onChange={set('name')} /></label>
            <label>Credits<input type="number" min="1" required value={form.credits} onChange={set('credits')} /></label>
            <label>Instructor<input value={form.instructor ?? ''} onChange={set('instructor')} /></label>
          </div>
          <div className="actions"><button>Save</button><button type="button" className="ghost" onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Code</th><th>Name</th><th>Credits</th><th>Instructor</th><th></th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan="5" className="muted">Loading…</td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan="5" className="muted">No courses yet</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.code}</td><td>{r.name}</td><td>{r.credits}</td><td>{r.instructor ?? '—'}</td>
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
