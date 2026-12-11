import { useEffect, useState } from 'react';
import { supabase } from './supabase';

const count = (table, filter) => {
  let q = supabase.from(table).select('*', { count: 'exact', head: true });
  if (filter) q = q.eq(filter[0], filter[1]);
  return q;
};

export default function Dashboard({ notify }) {
  const [s, setS] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      count('students'), count('students', ['status', 'active']),
      count('courses'), count('enrollments'),
    ]).then((r) => {
      if (!alive) return;
      const err = r.find((x) => x.error);
      if (err) return notify(err.error.message, 'error');
      setS({ total: r[0].count, active: r[1].count, courses: r[2].count, enrollments: r[3].count });
    });
    return () => { alive = false; };
  }, [notify]);

  const items = s && [
    ['Total students', s.total], ['Active students', s.active],
    ['Courses', s.courses], ['Enrollments', s.enrollments],
  ];
  return (
    <section>
      <h2>Dashboard</h2>
      {!s ? <p className="muted">Loading…</p> : (
        <div className="stats">
          {items.map(([label, n]) => (
            <div className="stat" key={label}><strong>{n ?? 0}</strong><span>{label}</span></div>
          ))}
        </div>
      )}
    </section>
  );
}
