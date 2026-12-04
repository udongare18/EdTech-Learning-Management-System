import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import Loading from '../components/Loading.jsx';
import Notice from '../components/Notice.jsx';

export function CourseListPage() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [enrolledIds, setEnrolledIds] = useState(new Set());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await api.get('/courses', { params: { ...(search.trim() ? { search: search.trim() } : {}), ...(category ? { category } : {}) } });
        if (active) {
          setCourses(data.courses);
          setCategories(data.categories);
          setError('');
        }
      } catch (requestError) {
        if (active) setError(getErrorMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    }, search ? 220 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [search, category]);

  useEffect(() => {
    if (user?.role !== 'STUDENT') {
      setEnrolledIds(new Set());
      return;
    }
    api.get('/enrollments/me').then(({ data }) => setEnrolledIds(new Set(data.courses.map(course => course._id))))
      .catch(requestError => setError(getErrorMessage(requestError)));
  }, [user]);

  return <section className="page-stack">
    <div className="catalog-hero"><div><span className="eyebrow light">LEARN SOMETHING NEW</span><h1>Find your next skill.</h1><p>Focused courses. Expert instructors. Progress you can see.</p></div><div className="catalog-hero-icon"><Icon name="bookOpen" size={40} /></div></div>
    <div className="page-title-row catalog-title-row"><div><span className="eyebrow">COURSE CATALOG</span><h2>Explore all courses</h2></div><span className="result-count">{courses.length} courses</span></div>
    <div className="catalog-toolbar">
      <label className="search-field"><Icon name="search" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by topic or course…" aria-label="Search courses" /></label>
      <label className="filter-select"><span className="sr-only">Filter by category</span><select value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{categories.map(item => <option value={item} key={item}>{item}</option>)}</select></label>
    </div>
    <Notice message={error} />
    {loading ? <Loading label="Finding courses…" /> : courses.length ? <div className="catalog-grid">{courses.map(course => <CourseCard key={course._id} course={course} enrolled={enrolledIds.has(course._id)} />)}</div>
      : <EmptyState title="No courses found" description="Try another search or category. New courses are added regularly." action={<button className="button button-secondary" onClick={() => { setSearch(''); setCategory(''); }}>Clear filters</button>} />}
  </section>;
}

export function CourseDetailsPage() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [enrolled, setEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/courses/${courseId}`).then(({ data }) => { if (active) setCourse(data.course); })
      .catch(requestError => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    if (user?.role === 'STUDENT') {
      api.get('/enrollments/me').then(({ data }) => { if (active) setEnrolled(data.courses.some(item => item._id === courseId)); })
        .catch(requestError => { if (active) setError(getErrorMessage(requestError)); });
    }
    return () => { active = false; };
  }, [courseId, user]);

  async function enroll() {
    setError(''); setSuccess(''); setBusy(true);
    try {
      await api.post(`/enrollments/${courseId}`);
      setEnrolled(true);
      setSuccess('You’re enrolled. Your learning materials are now available.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading label="Loading course details…" />;
  if (!course) return <EmptyState title="Course unavailable" description={error || 'This course may have been unpublished or removed.'} action={<Link className="button button-primary" to="/courses">Browse courses</Link>} />;
  return <section className="page-stack">
    <Link className="back-link" to="/courses">← Back to course catalog</Link>
    <div className="course-detail-layout">
      <article className="course-detail-main">
        <div className="course-detail-art"><span>{course.category?.slice(0, 1).toUpperCase()}</span></div>
        <div className="course-detail-copy"><span className="category-tag">{course.category}</span><h1>{course.title}</h1><p>{course.description}</p>
          <div className="course-detail-meta"><span><Icon name="users" /> {course.instructor?.name || 'Learnwell instructor'}</span><span><Icon name="book" /> {course.lessonCount ?? 0} lessons</span><span><Icon name="check" /> {course.quizCount ?? 0} quizzes</span></div>
        </div>
      </article>
      <aside className="enroll-panel"><span className="eyebrow">YOUR NEXT STEP</span><h2>Ready to get started?</h2><p>Join learners building practical skills. Your progress is saved as you go.</p>
        <Notice message={error} /><Notice message={success} type="success" />
        {user?.role === 'STUDENT' ? enrolled
          ? <Link className="button button-primary full-button" to={`/courses/${courseId}/learning`}>Continue learning <Icon name="arrow" /></Link>
          : <button className="button button-primary full-button" disabled={busy} onClick={enroll}>{busy ? 'Enrolling…' : 'Enroll for free'} <Icon name="arrow" /></button>
          : !user ? <Link className="button button-primary full-button" to="/login">Sign in to enroll <Icon name="arrow" /></Link>
            : <Link className="button button-secondary full-button" to={`/courses/${courseId}/learning`}>Manage course content</Link>}
        <span className="enroll-note"><Icon name="check" size={15} /> Free enrollment · Learn at your pace</span>
      </aside>
    </div>
  </section>;
}

export function CourseCard({ course, enrolled = false }) {
  return <article className="catalog-card">
    <Link to={`/courses/${course._id}`} className={`catalog-card-art art-${Math.abs(String(course._id).charCodeAt(0) || 0) % 4}`} aria-label={`View ${course.title}`}>
      <span>{course.category?.slice(0, 1).toUpperCase()}</span>
      {enrolled && <span className="enrolled-chip"><Icon name="check" size={13} /> Enrolled</span>}
    </Link>
    <div className="catalog-card-body"><div className="card-kicker">{course.category}</div><h3><Link to={`/courses/${course._id}`}>{course.title}</Link></h3><p>{course.description}</p>
      <div className="catalog-card-meta"><span><Icon name="book" size={14} />{course.lessonCount ?? 0} lessons</span><span><Icon name="clock" size={14} />{course.quizCount ?? 0} quizzes</span></div>
      <div className="catalog-card-footer"><span>{course.instructor?.name || 'Learnwell instructor'}</span><Link to={enrolled ? `/courses/${course._id}/learning` : `/courses/${course._id}`} aria-label={enrolled ? 'Continue learning' : 'View course'}><Icon name="arrow" /></Link></div>
    </div>
  </article>;
}
