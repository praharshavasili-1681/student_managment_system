import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

export default function Enrollments({ notify }) {
  const [rows, setRows] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [e, s, c] = await Promise.all([
      supabase.from('enrollments')
        .select('id, grade, enrolled_at, students(first_name, last_name), courses(code, name)')
        .order('enrolled_at', { ascending: false }),
      supabase.from('students').select('id, first_name, last_name').order('first_name'),
      supabase.from('courses').select('id, code, name').order('code'),
    ]);
    const err = e.error || s.error || c.error;
    if (err) notify(err.message, 'error');
    else { setRows(e.data); setStudents(s.data); setCourses(c.data); }
    setLoading(false);
  }, [notify]);

  useEffect(() => { load(); }, [load]);

  async function enroll(ev) {
    ev.preventDefault();
    const { error } = await supabase.from('enrollments').insert({ student_id: studentId, course_id: courseId });
    if (error) return notify(error.code === '23505' ? 'Student is already enrolled in this course' : error.message, 'error');
    notify('Enrolled');
    setStudentId(''); setCourseId('');
    load();
  }

  async function setGrade(id, grade) {
    const { error } = await supabase.from('enrollments').update({ grade: grade || null }).eq('id', id);
    if (error) notify(error.message, 'error'); else notify('Grade saved');
  }

  async function remove(id) {
    if (!window.confirm('Remove this enrollment?')) return;
    const { error } = await supabase.from('enrollments').delete().eq('id', id);
    if (error) return notify(error.message, 'error');
    notify('Enrollment removed');
    load();
  }

  return (
    <section>
      <h2>Enrollments</h2>
      <form className="panel inline" onSubmit={enroll}>
        <select required value={studentId} onChange={(e) => setStudentId(e.target.value)}>
          <option value="">Select student…</option>
          {students.map((s) => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
        </select>
        <select required value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          <option value="">Select course…</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.code} – {c.name}</option>)}
        </select>
        <button>Enroll</button>
      </form>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Student</th><th>Course</th><th>Grade</th><th></th></tr></thead>
          <tbody>
            {loading && <tr><td colSpan="4" className="muted">Loading…</td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan="4" className="muted">No enrollments yet</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.students ? `${r.students.first_name} ${r.students.last_name}` : '—'}</td>
                <td>{r.courses ? `${r.courses.code} – ${r.courses.name}` : '—'}</td>
                <td><input className="grade" defaultValue={r.grade ?? ''} maxLength={3} placeholder="A+"
                  onBlur={(e) => e.target.value !== (r.grade ?? '') && setGrade(r.id, e.target.value.trim())} /></td>
                <td className="row-actions"><button className="danger" onClick={() => remove(r.id)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
