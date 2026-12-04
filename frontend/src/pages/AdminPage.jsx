import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import Loading from '../components/Loading.jsx';
import Notice from '../components/Notice.jsx';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    async function loadDashboard() {
      try {
        const { data } = await api.get('/dashboard/admin');
        setStats(data);
        setError('');
      } catch (requestError) {
        setError(getErrorMessage(requestError));
      }
    }
    loadDashboard();
    window.addEventListener('learnwell:course-data-changed', loadDashboard);
    return () => window.removeEventListener('learnwell:course-data-changed', loadDashboard);
  }, []);

  if (!stats && !error) return <Loading label="Loading your instructor overview…" />;
  return <section className="page-stack">
    <div className="welcome-panel admin-welcome">
      <div><span className="eyebrow light">INSTRUCTOR OVERVIEW</span><h1>Build learning that moves people forward.</h1><p>Your courses, learners, and content at a glance.</p></div>
      <Link to="/admin/courses?new=1" className="button button-white"><Icon name="plus" /> Create a course</Link>
      <div className="welcome-orbit orbit-one" /><div className="welcome-orbit orbit-two" />
    </div>
    <Notice message={error} />
    {stats && <>
      <div className="section-heading"><Link className="text-link" to="/admin/courses">Manage all courses <Icon name="arrow" size={16} /></Link></div>
      <div className="metric-grid">
        <Metric label="Total courses" value={stats.courseCount} icon="book" tone="sage" />
        <Metric label="Total students" value={stats.studentCount} icon="users" tone="blue" />
        <Metric label="Enrollments" value={stats.enrollmentCount} icon="chart" tone="amber" />
        <Metric label="Lessons" value={stats.lessonCount} icon="bookOpen" tone="lavender" />
        <Metric label="Quizzes" value={stats.quizCount} icon="check" tone="rose" />
      </div>
      <section className="panel recent-panel">
        <div className="section-heading compact"><div><span className="eyebrow">LATEST UPDATES</span><h2>Recent course activity</h2></div><Link className="text-link" to="/admin/courses">View all <Icon name="arrow" size={16} /></Link></div>
        {stats.recentCourses.length ? <div className="activity-list">{stats.recentCourses.map(course => <article key={course._id} className="activity-row">
          <div className="activity-icon"><Icon name="bookOpen" /></div>
          <div className="activity-copy"><strong>{course.title}</strong><span>{course.category} · Updated {new Date(course.updatedAt).toLocaleDateString()}</span></div>
          <span className={`status-badge ${course.published ? 'published' : 'draft'}`}>{course.published ? 'Published' : 'Draft'}</span>
          <Link className="icon-link" to={`/courses/${course._id}/learning`} aria-label={`Manage content for ${course.title}`}><Icon name="arrow" /></Link>
        </article>)}</div> : <EmptyState title="No course activity yet" description="Create your first course to start building your learning catalog." action={<Link className="button button-primary small" to="/admin/courses?new=1">Create a course</Link>} />}
      </section>
    </>}
  </section>;
}

function Metric({ label, value, icon, tone }) {
  return <article className="metric-card"><span className={`metric-icon ${tone}`}><Icon name={icon} size={19} /></span><span className="metric-label">{label}</span><strong>{value ?? 0}</strong><span className="metric-caption">Across your learning space</span></article>;
}
