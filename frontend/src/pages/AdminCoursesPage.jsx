import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import CourseThumbnail from '../components/CourseThumbnail.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import Loading from '../components/Loading.jsx';
import Modal from '../components/Modal.jsx';
import Notice from '../components/Notice.jsx';

const blankCourse = { title: '', description: '', category: '', published: true };

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [publication, setPublication] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(blankCourse);
  const [saving, setSaving] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/courses', {
        params: {
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(category ? { category } : {}),
          ...(publication !== 'all' ? { published: publication } : {})
        }
      });
      setCourses(data.courses);
      setCategories(data.categories);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [search, category, publication]);

  useEffect(() => {
    const timer = window.setTimeout(loadCourses, 180);
    return () => window.clearTimeout(timer);
  }, [loadCourses]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingId('');
      setForm(blankCourse);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  function startCreate() {
    setEditingId('');
    setForm(blankCourse);
    setError('');
    setModalOpen(true);
  }

  function startEdit(course) {
    setEditingId(course._id);
    setError('');
    setForm({ title: course.title, description: course.description, category: course.category, published: course.published });
    setModalOpen(true);
  }

  function requestDeleteCourse(course) {
    setNotice('');
    setDeleteError('');
    setCourseToDelete(course);
  }

  async function saveCourse(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await api.put(`/courses/${editingId}`, form);
        setNotice('Course details updated.');
      } else {
        await api.post('/courses', form);
        setNotice('Course created. Add lessons and quizzes from Manage content.');
      }
      setModalOpen(false);
      await loadCourses();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteCourse() {
    if (!courseToDelete || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/courses/${courseToDelete._id}`);
      setCourseToDelete(null);
      setNotice('Course deleted successfully.');
      window.dispatchEvent(new Event('learnwell:course-data-changed'));
      await loadCourses();
    } catch (requestError) {
      setDeleteError(getErrorMessage(requestError));
    } finally {
      setDeleting(false);
    }
  }

  return <section className="page-stack">
    <div className="page-title-row">
      <div><span className="eyebrow">INSTRUCTOR SPACE</span><h1>Course management</h1><p className="page-subtitle">Create, organize, and publish courses for your learners.</p></div>
      <button className="button button-primary" onClick={startCreate}><Icon name="plus" /> Create course</button>
    </div>
    <Notice message={error} />
    <Notice message={notice} type="success" />
    <section className="panel course-management-panel">
      <div className="filter-toolbar">
        <label className="search-field"><Icon name="search" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search courses…" aria-label="Search courses" /></label>
        <label className="filter-select"><span className="sr-only">Filter by category</span><select value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{categories.map(item => <option value={item} key={item}>{item}</option>)}</select></label>
        <label className="filter-select"><span className="sr-only">Filter by publication status</span><select value={publication} onChange={event => setPublication(event.target.value)}><option value="all">All statuses</option><option value="true">Published</option><option value="false">Drafts</option></select></label>
        <span className="result-count">{courses.length} {courses.length === 1 ? 'course' : 'courses'}</span>
      </div>
      {loading ? <Loading label="Loading courses…" /> : courses.length ? <div className="admin-course-grid">{courses.map(course => <AdminCourseCard key={course._id} course={course} onEdit={startEdit} onDelete={requestDeleteCourse} />)}</div> : <EmptyState title={search || category || publication !== 'all' ? 'No matching courses' : 'Your course library is ready'} description={search || category || publication !== 'all' ? 'Try adjusting the search or filters.' : 'Create your first course and start shaping a great learning experience.'} action={<button className="button button-primary" onClick={startCreate}><Icon name="plus" /> Create your first course</button>} />}
    </section>
    {modalOpen && <Modal title={editingId ? 'Edit course' : 'Create a course'} description="Course details can be changed later." onClose={() => setModalOpen(false)} busy={saving}>
      <form className="form-stack modal-form" onSubmit={saveCourse}>
        <Notice message={error} />
        <label>Course title <em>*</em><input autoFocus required maxLength={160} value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="e.g. Introduction to Data Analytics" /></label>
        <label>Category <em>*</em><input required maxLength={80} value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} placeholder="e.g. Data & Technology" /></label>
        <label>Description <em>*</em><textarea required maxLength={3000} rows={5} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="What will learners be able to do after completing this course?" /></label>
        <label className="toggle-row"><input type="checkbox" checked={form.published} onChange={event => setForm({ ...form, published: event.target.checked })} /><span><strong>Published</strong><small>Visible in the student course catalog</small></span></label>
        <div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create course'}</button></div>
      </form>
    </Modal>}
    {courseToDelete && <Modal
      title="Delete course?"
      description={`Are you sure you want to delete '${courseToDelete.title}'? This will permanently remove the course and all associated lessons, quizzes, enrollments, quiz attempts, learner progress, and certificates. This action cannot be undone.`}
      onClose={() => { setCourseToDelete(null); setDeleteError(''); }}
      busy={deleting}
      tone="danger"
    >
      <div className="delete-modal-content">
        <div className="delete-warning-icon"><Icon name="warning" size={22} /></div>
        <Notice message={deleteError} />
        <div className="modal-actions">
          <button type="button" className="button button-secondary" disabled={deleting} data-autofocus onClick={() => { setCourseToDelete(null); setDeleteError(''); }}>Cancel</button>
          <button type="button" className="button destructive-button" disabled={deleting} onClick={confirmDeleteCourse}><Icon name="close" size={16} />{deleting ? 'Deleting...' : 'Delete course'}</button>
        </div>
      </div>
    </Modal>}
  </section>;
}

function AdminCourseCard({ course, onEdit, onDelete }) {
  return <article className="admin-course-card">
    <CourseThumbnail course={course} className="admin-course-thumbnail" />
    <div className="course-card-topline"><span className="category-tag">{course.category}</span><span className={`status-badge ${course.published ? 'published' : 'draft'}`}>{course.published ? 'Published' : 'Draft'}</span></div>
    <h3>{course.title}</h3>
    <p>{course.description}</p>
    <div className="course-facts">
      <span><Icon name="book" size={15} />{course.lessonCount} lessons</span>
      <span><Icon name="check" size={15} />{course.quizCount} quizzes</span>
      <span><Icon name="users" size={15} />{course.enrollmentCount} learners</span>
    </div>
    <div className="course-actions">
      <Link className="button button-primary small" to={`/courses/${course._id}/learning`}>Manage content</Link>
      {course.published && <Link className="icon-button" to={`/courses/${course._id}`} title="View course"><Icon name="arrow" /></Link>}
      <button className="icon-button" onClick={() => onEdit(course)} title="Edit course"><Icon name="settings" /></button>
      <button className="icon-button danger-hover" onClick={() => onDelete(course)} title="Delete course" aria-label={`Delete ${course.title}`}><Icon name="close" /></button>
    </div>
  </article>;
}
