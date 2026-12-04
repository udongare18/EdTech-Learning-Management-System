import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CourseCard } from './CoursePages.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Icon from '../components/Icon.jsx';
import Loading from '../components/Loading.jsx';
import Modal from '../components/Modal.jsx';
import Notice from '../components/Notice.jsx';
import { downloadCertificatePdf } from '../services/certificatePdf.js';
import { formatRemainingTime, remainingSeconds, serverClockOffset } from '../services/quizTimer.js';

const blankQuestion = () => ({ prompt: '', options: ['', ''], correctAnswer: 0 });
const blankQuizForm = () => ({ title: '', questions: [blankQuestion()], durationMinutes: null, passingPercentage: 60 });

export function StudentDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [certificateData, setCertificateData] = useState({ certificates: [], eligibility: [] });
  const [certificateError, setCertificateError] = useState('');
  const [viewCertificate, setViewCertificate] = useState(null);
  function downloadCertificate(certificate) {
    downloadCertificatePdf(certificate).catch(() => setCertificateError('Could not generate the certificate PDF. Please try again.'));
  }
  useEffect(() => {
    api.get('/dashboard/student').then(response => setData(response.data)).catch(requestError => setError(getErrorMessage(requestError)));
    api.get('/certificates/me').then(response => setCertificateData(response.data)).catch(requestError => setCertificateError(getErrorMessage(requestError)));
  }, []);
  if (!data && !error) return <Loading label="Loading your learning overview…" />;
  if (!data) return <Notice message={error} />;

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'learner';
  return <section className="page-stack">
    <div className="welcome-panel student-welcome">
      <div><span className="eyebrow light">YOUR LEARNING SPACE</span><h1>Welcome back, {firstName}.</h1><p>You’re building something great. Pick up where you left off.</p></div>
      <Link to="/courses" className="button button-white"><Icon name="explore" /> Explore courses</Link>
      <div className="welcome-orbit orbit-one" /><div className="welcome-orbit orbit-two" />
    </div>
    <Notice message={error} />
    <Notice message={certificateError} />
    <div className="metric-grid student-metrics">
      <Metric label="Enrolled courses" value={data.courses.length} icon="book" tone="sage" />
      <Metric label="In progress" value={data.inProgressCourses} icon="clock" tone="blue" />
      <Metric label="Completed" value={data.completedCourses} icon="check" tone="amber" />
      <div className="overall-progress-card"><span>Overall progress</span><strong>{data.overallProgress}%</strong><div className="progress-track"><span style={{ width: `${data.overallProgress}%` }} /></div><small>Average across your courses</small></div>
    </div>
    <CertificateSection
      certificates={certificateData.certificates}
      eligibility={certificateData.eligibility}
      onView={setViewCertificate}
      onDownload={downloadCertificate}
    />
    <section>
      <div className="section-heading"><div><span className="eyebrow">KEEP YOUR MOMENTUM</span><h2>Continue learning</h2></div><Link className="text-link" to="/my-courses">See all courses <Icon name="arrow" size={16} /></Link></div>
      {data.courses.length ? <div className="student-course-grid">{data.courses.slice(0, 4).map(item => <article className="continue-card" key={item.course._id}>
        <div className={`continue-art art-${Math.abs(String(item.course._id).charCodeAt(0) || 0) % 4}`}><span>{item.course.category?.slice(0, 1).toUpperCase()}</span></div>
        <div className="continue-copy"><span className="card-kicker">{item.course.category}</span><h3>{item.course.title}</h3>{certificateData.certificates.some(certificate => String(certificate.course) === String(item.course._id)) && <span className="certificate-earned-badge">Certificate earned</span>}
          <div className="continue-progress-label"><span>{item.completedLessons} of {item.totalLessons} lessons</span><strong>{item.progress}%</strong></div>
          <div className="progress-track"><span style={{ width: `${item.progress}%` }} /></div>
          <Link className="button button-primary small" to={`/courses/${item.course._id}/learning`}>{item.progress ? 'Continue learning' : 'Start learning'} <Icon name="arrow" size={15} /></Link>
        </div>
      </article>)}</div> : <EmptyState title="Your learning journey starts here" description="Browse the catalog and enroll in a course that inspires you." action={<Link className="button button-primary" to="/courses">Explore courses</Link>} />}
    </section>
    <div className="dashboard-lower-grid">
      <section className="panel score-panel"><div className="section-heading compact"><div><span className="eyebrow">ASSESSMENTS</span><h2>Recent quiz scores</h2></div></div>
        {data.quizScores.length ? <div className="score-list">{data.quizScores.map(attempt => <Link className="score-row" key={attempt.id} to={`/quizzes/${attempt.quizId}/result`}><span><strong>{attempt.title}</strong><small>{new Date(attempt.attemptedAt).toLocaleDateString()}</small></span><strong className="score-value">{attempt.score}/{attempt.total}<small>{attempt.percentage}%</small></strong></Link>)}</div>
          : <p className="muted small-copy">Quiz results will appear here after you complete an assessment.</p>}
      </section>
      <section className="recommendations"><div className="section-heading compact"><div><span className="eyebrow">PICK UP A NEW SKILL</span><h2>Recommended for you</h2></div><Link className="text-link" to="/courses">Browse <Icon name="arrow" size={16} /></Link></div>
        {data.recommendations.length ? <div className="recommendation-list">{data.recommendations.slice(0, 2).map(course => <CourseCard key={course._id} course={course} />)}</div>
          : <div className="recommendation-empty">You’ve explored every available course. Check back soon for more.</div>}
      </section>
    </div>
    {viewCertificate && <CertificatePreview certificate={viewCertificate} onClose={() => setViewCertificate(null)} onDownload={downloadCertificate} />}
  </section>;
}

export function MyCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [certificateData, setCertificateData] = useState({ certificates: [], eligibility: [] });
  function downloadCertificate(certificate) {
    downloadCertificatePdf(certificate).catch(() => setError('Could not generate the certificate PDF. Please try again.'));
  }
  useEffect(() => {
    api.get('/dashboard/student').then(({ data }) => setCourses(data.courses)).catch(requestError => setError(getErrorMessage(requestError))).finally(() => setLoading(false));
    api.get('/certificates/me').then(({ data }) => setCertificateData(data)).catch(requestError => setError(getErrorMessage(requestError)));
  }, []);
  const filtered = courses.filter(item => filter === 'all' || (filter === 'completed' ? item.progress === 100 : item.progress < 100));
  return <section className="page-stack">
    <div className="page-title-row"><div><span className="eyebrow">YOUR COURSES</span><h1>My learning</h1><p className="page-subtitle">A home for everything you’re learning right now.</p></div><Link to="/courses" className="button button-primary"><Icon name="plus" /> Find a course</Link></div>
    <div className="tab-row" role="tablist" aria-label="Filter my courses">{[['all', 'All courses'], ['progress', 'In progress'], ['completed', 'Completed']].map(([value, label]) => <button key={value} role="tab" aria-selected={filter === value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{label}</button>)}</div>
    <Notice message={error} />
    {loading ? <Loading label="Loading your courses…" /> : filtered.length ? <div className="student-course-grid">{filtered.map(item => <article className="continue-card" key={item.course._id}>
      <div className={`continue-art art-${Math.abs(String(item.course._id).charCodeAt(0) || 0) % 4}`}><span>{item.course.category?.slice(0, 1).toUpperCase()}</span></div>
      <div className="continue-copy"><span className="card-kicker">{item.course.category}</span><h3>{item.course.title}</h3>{certificateData.certificates.some(certificate => String(certificate.course) === String(item.course._id)) && <span className="certificate-earned-badge">Certificate earned</span>}<div className="continue-progress-label"><span>{item.completedLessons} of {item.totalLessons} lessons completed</span><strong>{item.progress}%</strong></div><div className="progress-track"><span style={{ width: `${item.progress}%` }} /></div><Link className="button button-primary small" to={`/courses/${item.course._id}/learning`}>{item.progress === 100 ? 'Review course' : item.progress ? 'Continue learning' : 'Start learning'} <Icon name="arrow" size={15} /></Link></div>
    </article>)}</div> : <EmptyState title={filter === 'all' ? 'No enrolled courses yet' : `No ${filter === 'completed' ? 'completed' : 'in-progress'} courses`} description="Explore the catalog to find your next course." action={<Link className="button button-primary" to="/courses">Explore courses</Link>} />}
  </section>;
}

export function LearningPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [answers, setAnswers] = useState({});
  const [quizSessions, setQuizSessions] = useState({});
  const [remainingByQuiz, setRemainingByQuiz] = useState({});
  const [submittingTimed, setSubmittingTimed] = useState({});
  const [lessonForm, setLessonForm] = useState({ title: '', content: '', videoUrl: '', order: 1 });
  const [editingLessonId, setEditingLessonId] = useState('');
  const [quizForm, setQuizForm] = useState(blankQuizForm);
  const [editingQuizId, setEditingQuizId] = useState('');
  const answerSaveQueues = useRef(new Map());
  const timedSubmitLocks = useRef(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const requests = [
        api.get(isAdmin ? `/admin/courses/${courseId}` : `/courses/${courseId}`),
        api.get(`/courses/${courseId}/lessons`),
        api.get(`/courses/${courseId}/quizzes`)
      ];
      if (!isAdmin) requests.push(api.get(`/progress/${courseId}`));
      const responses = await Promise.all(requests);
      setCourse(responses[0].data.course);
      setLessons(responses[1].data.lessons);
      setQuizzes(responses[2].data.quizzes);
      if (!isAdmin) setCompletedIds(new Set(responses[3].data.completedLessonIds || []));
      if (!isAdmin) {
        const currentAttempts = await Promise.all(responses[2].data.quizzes.map(quiz =>
          api.get(`/quizzes/${quiz._id}/attempts/current`)
        ));
        const sessions = {};
        const savedAnswers = {};
        for (let index = 0; index < currentAttempts.length; index += 1) {
          const current = currentAttempts[index].data;
          if (current.autoSubmitted && current.attempt?.attemptStatus === 'SUBMITTED') {
            navigate(`/quizzes/${current.attempt.quizId}/result`, { replace: true });
            return;
          }
          if (current.attempt?.attemptStatus === 'IN_PROGRESS') {
            const quizId = responses[2].data.quizzes[index]._id;
            const session = {
              attemptId: current.attempt.id,
              answers: current.attempt.answers,
              durationMinutes: current.attempt.durationMinutes,
              expiresAt: current.attempt.expiresAt,
              serverOffsetMs: serverClockOffset(current.serverNow)
            };
            sessions[quizId] = session;
            savedAnswers[quizId] = current.attempt.answers;
          }
        }
        setQuizSessions(sessions);
        setAnswers(current => ({ ...current, ...savedAnswers }));
        setRemainingByQuiz(Object.fromEntries(Object.entries(sessions).map(([quizId, session]) => [
          quizId,
          remainingSeconds(session.expiresAt, session.serverOffsetMs)
        ])));
      }
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [courseId, isAdmin, navigate]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      for (const [quizId, session] of Object.entries(quizSessions)) {
        const remaining = remainingSeconds(session.expiresAt, session.serverOffsetMs);
        setRemainingByQuiz(current => current[quizId] === remaining
          ? current
          : { ...current, [quizId]: remaining });
        if (remaining === 0 && !timedSubmitLocks.current.has(session.attemptId)) {
          submitTimedQuiz(quizId, session, true);
        }
      }
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [quizSessions]);

  async function startTimedQuiz(quiz) {
    setBusyId(quiz._id);
    setError('');
    try {
      const { data: started } = await api.post(`/quizzes/${quiz._id}/attempts/start`);
      if (started.autoSubmitted) {
        navigate(`/quizzes/${quiz._id}/result`, { replace: true });
        return;
      }
      const session = {
        attemptId: started.attempt.id,
        answers: started.attempt.answers,
        durationMinutes: started.attempt.durationMinutes,
        expiresAt: started.attempt.expiresAt,
        serverOffsetMs: serverClockOffset(started.serverNow)
      };
      setQuizSessions(current => ({ ...current, [quiz._id]: session }));
      setAnswers(current => ({ ...current, [quiz._id]: started.attempt.answers }));
      setRemainingByQuiz(current => ({
        ...current,
        [quiz._id]: remainingSeconds(session.expiresAt, session.serverOffsetMs)
      }));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  async function submitTimedQuiz(quizId, session, automatic = false) {
    if (timedSubmitLocks.current.has(session.attemptId)) return;
    timedSubmitLocks.current.add(session.attemptId);
    setSubmittingTimed(current => ({ ...current, [quizId]: true }));
    setError('');
    try {
      if (!automatic) {
        const queuedSave = answerSaveQueues.current.get(quizId);
        if (queuedSave) await queuedSave.catch(() => {});
        await api.patch(`/quizzes/${quizId}/attempts/${session.attemptId}/answers`, {
          answers: answers[quizId] || session.answers
        });
      }
      await api.post(`/quizzes/${quizId}/attempts/${session.attemptId}/submit`, { automatic });
      navigate(`/quizzes/${quizId}/result`, { replace: true });
    } catch (requestError) {
      if (automatic && requestError.response?.status === 409) {
        window.setTimeout(() => {
          timedSubmitLocks.current.delete(session.attemptId);
          submitTimedQuiz(quizId, session, true);
        }, 700);
        return;
      }
      if (automatic && !requestError.response) {
        setError('The timed quiz could not reach the server. Retrying submission…');
        window.setTimeout(() => {
          timedSubmitLocks.current.delete(session.attemptId);
          submitTimedQuiz(quizId, session, true);
        }, 1500);
        return;
      }
      setError(getErrorMessage(requestError));
    } finally {
      if (timedSubmitLocks.current.has(session.attemptId)) {
        timedSubmitLocks.current.delete(session.attemptId);
        setSubmittingTimed(current => ({ ...current, [quizId]: false }));
      }
    }
  }

  function chooseTimedAnswer(quiz, questionIndex, optionIndex) {
    const session = quizSessions[quiz._id];
    if (!session || remainingByQuiz[quiz._id] === 0 || submittingTimed[quiz._id]) return;
    const updatedAnswers = (answers[quiz._id] || session.answers).map((answer, index) =>
      index === questionIndex ? optionIndex : answer
    );
    setAnswers(current => ({ ...current, [quiz._id]: updatedAnswers }));
    const previousSave = answerSaveQueues.current.get(quiz._id) || Promise.resolve();
    const nextSave = previousSave.catch(() => {}).then(() =>
      api.patch(`/quizzes/${quiz._id}/attempts/${session.attemptId}/answers`, { answers: updatedAnswers })
    ).then(() => setError('')).catch(requestError => {
      setError(getErrorMessage(requestError));
      throw requestError;
    });
    answerSaveQueues.current.set(quiz._id, nextSave);
    nextSave.catch(() => {});
  }

  async function completeLesson(lessonId) {
    setBusyId(lessonId); setError(''); setNotice('');
    try {
      await api.patch(`/lessons/${lessonId}/complete`);
      setCompletedIds(previous => new Set([...previous, lessonId]));
      setNotice('Lesson marked complete. Your course progress has been updated.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  async function saveLesson(event) {
    event.preventDefault(); setBusyId('lesson'); setError(''); setNotice('');
    try {
      if (editingLessonId) await api.put(`/courses/${courseId}/lessons/${editingLessonId}`, lessonForm);
      else await api.post(`/courses/${courseId}/lessons`, lessonForm);
      const wasEditing = Boolean(editingLessonId);
      setLessonForm({ title: '', content: '', videoUrl: '', order: lessons.length + 1 });
      setEditingLessonId('');
      await load();
      setNotice(wasEditing ? 'Lesson updated.' : 'Lesson added.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  async function removeLesson(lesson) {
    if (!window.confirm(`Delete “${lesson.title}”? This will remove it from student progress.`)) return;
    try {
      await api.delete(`/courses/${courseId}/lessons/${lesson._id}`);
      setNotice('Lesson deleted.');
      await load();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  function updateQuestion(questionIndex, update) {
    setQuizForm(current => ({
      ...current,
      questions: current.questions.map((question, index) => index === questionIndex ? { ...question, ...update } : question)
    }));
  }

  async function saveQuiz(event) {
    event.preventDefault(); setBusyId('quiz'); setError(''); setNotice('');
    const payload = {
      title: quizForm.title,
      questions: quizForm.questions.map(question => ({ ...question, correctAnswer: Number(question.correctAnswer) })),
      durationMinutes: quizForm.durationMinutes === null ? null : Number(quizForm.durationMinutes),
      passingPercentage: Number(quizForm.passingPercentage)
    };
    try {
      if (editingQuizId) await api.put(`/courses/${courseId}/quizzes/${editingQuizId}`, payload);
      else await api.post(`/courses/${courseId}/quizzes`, payload);
      const wasEditing = Boolean(editingQuizId);
      setQuizForm(blankQuizForm());
      setEditingQuizId('');
      await load();
      setNotice(wasEditing ? 'Quiz updated.' : 'Quiz created.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  function editQuiz(quiz) {
    setEditingQuizId(quiz._id);
    setQuizForm({
      title: quiz.title,
      durationMinutes: quiz.durationMinutes ?? null,
      passingPercentage: quiz.passingPercentage ?? 60,
      questions: quiz.questions.map(question => ({
        prompt: question.prompt,
        options: [...question.options],
        correctAnswer: question.correctAnswer
      }))
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function removeQuiz(quiz) {
    if (!window.confirm(`Delete “${quiz.title}” and its saved student attempts?`)) return;
    try {
      await api.delete(`/courses/${courseId}/quizzes/${quiz._id}`);
      setNotice('Quiz deleted.');
      await load();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function submitQuiz(quiz) {
    const timedSession = quizSessions[quiz._id];
    if (timedSession) {
      await submitTimedQuiz(quiz._id, timedSession);
      return;
    }
    const selected = answers[quiz._id] || [];
    setBusyId(quiz._id); setError('');
    try {
      await api.post(`/quizzes/${quiz._id}/attempts`, { answers: selected });
      navigate(`/quizzes/${quiz._id}/result`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusyId('');
    }
  }

  if (loading) return <Loading label="Opening course workspace…" />;
  if (!course) return <Notice message={error || 'Course not found.'} />;
  const completeCount = completedIds.size;
  const progressPercent = lessons.length ? Math.round(completeCount / lessons.length * 100) : 0;

  return <section className="page-stack">
    <div className="workspace-course-header">
      <div><Link className="back-link" to={isAdmin ? '/admin/courses' : '/my-courses'}>← {isAdmin ? 'Course management' : 'My courses'}</Link><span className="eyebrow">{course.category}</span><h1>{course.title}</h1><p>{course.description}</p></div>
      {!isAdmin && <div className="workspace-progress"><span>COURSE PROGRESS</span><strong>{progressPercent}%</strong><div className="progress-track"><span style={{ width: `${progressPercent}%` }} /></div><small>{completeCount} of {lessons.length} lessons complete</small></div>}
    </div>
    <Notice message={error} />
    <Notice message={notice} type="success" />
    {isAdmin && <div className="content-builder-grid">
      <form className="panel form-stack builder-form" onSubmit={saveLesson}>
        <div><span className="eyebrow">COURSE CONTENT</span><h2>{editingLessonId ? 'Edit lesson' : 'Add a lesson'}</h2></div>
        <label>Lesson title <em>*</em><input required value={lessonForm.title} onChange={event => setLessonForm({ ...lessonForm, title: event.target.value })} placeholder="e.g. Getting started" /></label>
        <label>Lesson content <em>*</em><textarea required rows={4} value={lessonForm.content} onChange={event => setLessonForm({ ...lessonForm, content: event.target.value })} placeholder="Add lesson notes or learning materials…" /></label>
        <div className="form-row"><label>Video URL<input type="url" value={lessonForm.videoUrl} onChange={event => setLessonForm({ ...lessonForm, videoUrl: event.target.value })} placeholder="https://" /></label><label>Sequence<input type="number" min="1" value={lessonForm.order} onChange={event => setLessonForm({ ...lessonForm, order: Number(event.target.value) })} /></label></div>
        <button className="button button-primary" disabled={busyId === 'lesson'}>{busyId === 'lesson' ? 'Saving…' : editingLessonId ? 'Save lesson' : 'Add lesson'}</button>
        {editingLessonId && <button type="button" className="button button-secondary" onClick={() => { setEditingLessonId(''); setLessonForm({ title: '', content: '', videoUrl: '', order: lessons.length + 1 }); }}>Cancel editing</button>}
      </form>
      <form className="panel form-stack builder-form" onSubmit={saveQuiz}>
        <div><span className="eyebrow">KNOWLEDGE CHECK</span><h2>{editingQuizId ? 'Edit quiz' : 'Build an MCQ quiz'}</h2></div>
        <label>Quiz title <em>*</em><input required value={quizForm.title} onChange={event => setQuizForm({ ...quizForm, title: event.target.value })} placeholder="e.g. Module 1 knowledge check" /></label>
        <label className="toggle-row"><input type="checkbox" checked={quizForm.durationMinutes !== null} onChange={event => setQuizForm({ ...quizForm, durationMinutes: event.target.checked ? 30 : null })} /><span><strong>Enable quiz timer</strong><small>Students must submit before time expires</small></span></label>
        {quizForm.durationMinutes !== null && <label>Duration in minutes <em>*</em><input required type="number" min="1" max="180" step="1" value={quizForm.durationMinutes} onChange={event => setQuizForm({ ...quizForm, durationMinutes: event.target.value })} /><small className="form-hint">Choose a whole number from 1 to 180 minutes.</small></label>}
        <label>Passing percentage (%) <em>*</em><input required type="number" min="1" max="100" step="1" value={quizForm.passingPercentage} onChange={event => setQuizForm({ ...quizForm, passingPercentage: event.target.value })} /></label>
        <div className="question-builder">{quizForm.questions.map((question, questionIndex) => <QuestionEditor key={questionIndex} question={question} index={questionIndex} onChange={update => updateQuestion(questionIndex, update)} onRemove={() => setQuizForm(current => ({ ...current, questions: current.questions.filter((_, index) => index !== questionIndex) }))} canRemove={quizForm.questions.length > 1} />)}</div>
        <button type="button" className="button button-secondary" onClick={() => setQuizForm(current => ({ ...current, questions: [...current.questions, blankQuestion()] }))}><Icon name="plus" /> Add a question</button>
        <button className="button button-primary" disabled={busyId === 'quiz'}>{busyId === 'quiz' ? 'Saving…' : editingQuizId ? 'Save quiz' : 'Create quiz'}</button>
        {editingQuizId && <button type="button" className="button button-secondary" onClick={() => { setEditingQuizId(''); setQuizForm(blankQuizForm()); }}>Cancel editing</button>}
      </form>
    </div>}
    <div className="learning-layout">
      <section className="learning-section"><div className="section-heading"><div><span className="eyebrow">COURSE MATERIAL</span><h2>Lessons <span className="heading-count">{lessons.length}</span></h2></div></div>
        {lessons.length ? <div className="lesson-list">{lessons.map((lesson, index) => <article className={`lesson-card${completedIds.has(lesson._id) ? ' completed' : ''}`} key={lesson._id}>
          <span className="lesson-index">{completedIds.has(lesson._id) ? <Icon name="check" size={17} /> : String(index + 1).padStart(2, '0')}</span>
          <div className="lesson-copy"><div className="lesson-heading"><h3>{lesson.title}</h3>{completedIds.has(lesson._id) && <span className="completed-tag">Completed</span>}</div><p>{lesson.content}</p>{lesson.videoUrl && <a className="text-link" href={lesson.videoUrl} target="_blank" rel="noreferrer">Open lesson video <Icon name="arrow" size={15} /></a>}</div>
          {isAdmin ? <div className="course-actions"><button className="icon-button" onClick={() => { setEditingLessonId(lesson._id); setLessonForm({ title: lesson.title, content: lesson.content, videoUrl: lesson.videoUrl || '', order: lesson.order }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} title="Edit lesson"><Icon name="settings" /></button><button className="icon-button danger-hover" onClick={() => removeLesson(lesson)} title="Delete lesson"><Icon name="close" /></button></div>
            : <button className={`button small ${completedIds.has(lesson._id) ? 'button-completed' : 'button-secondary'}`} disabled={completedIds.has(lesson._id) || busyId === lesson._id} onClick={() => completeLesson(lesson._id)}>{completedIds.has(lesson._id) ? <><Icon name="check" size={15} /> Done</> : busyId === lesson._id ? 'Saving…' : 'Mark complete'}</button>}
        </article>)}</div> : <EmptyState title="No lessons added yet" description={isAdmin ? 'Use the lesson builder above to add the first lesson.' : 'Your instructor is preparing course materials.'} />}
      </section>
      <section className="learning-section"><div className="section-heading"><div><span className="eyebrow">TEST YOUR KNOWLEDGE</span><h2>Quizzes <span className="heading-count">{quizzes.length}</span></h2></div></div>
        {quizzes.length ? <div className="quiz-list">{quizzes.map(quiz => {
          const timedSession = quizSessions[quiz._id];
          const secondsLeft = remainingByQuiz[quiz._id];
          const timed = Boolean(quiz.durationMinutes || timedSession);
          const durationMinutes = timedSession?.durationMinutes || quiz.durationMinutes;
          const displayQuestions = timedSession?.questionSnapshot || quiz.questions;
          return <article className="quiz-card" key={quiz._id}><div className="quiz-card-heading"><div><span className="card-kicker">{displayQuestions.length} questions · {timed ? `${durationMinutes} min` : 'Untimed'} · Pass {quiz.passingPercentage ?? 60}%</span><h3>{quiz.title}</h3></div>{isAdmin && <div className="course-actions"><button className="icon-button" onClick={() => editQuiz(quiz)} title="Edit quiz"><Icon name="settings" /></button><button className="icon-button danger-hover" onClick={() => removeQuiz(quiz)} title="Delete quiz"><Icon name="close" /></button></div>}</div>
            {!isAdmin && timed && !timedSession && <div className="quiz-preflight"><strong>Before you begin</strong><p>{quiz.questions.length} questions · {durationMinutes} minutes. Your quiz will be submitted automatically when the time expires.</p><button className="button button-primary" disabled={busyId === quiz._id} onClick={() => startTimedQuiz(quiz)}>{busyId === quiz._id ? 'Starting…' : 'Start quiz'} <Icon name="arrow" size={16} /></button></div>}
            {!isAdmin && timedSession && <div className={`quiz-countdown${secondsLeft <= 60 ? ' danger' : secondsLeft <= 300 ? ' warning' : ''}`} role="timer" aria-live="polite"><span>Time remaining</span><strong>{formatRemainingTime(secondsLeft ?? 0)}</strong>{secondsLeft <= 300 && secondsLeft > 60 && <small>Five minutes remain. Your answers are saved automatically.</small>}{secondsLeft <= 60 && <small>One minute remains. Your quiz will submit automatically.</small>}</div>}
            {(!timed || isAdmin || timedSession) && displayQuestions.map((question, questionIndex) => <fieldset className="quiz-question" key={question._id || `${question.prompt}-${questionIndex}`} disabled={!isAdmin && timedSession && (secondsLeft === 0 || submittingTimed[quiz._id])}><legend><span>{String(questionIndex + 1).padStart(2, '0')}</span>{question.prompt}</legend>
              {question.options.map((option, optionIndex) => <label className="quiz-option" key={optionIndex}><input type="radio" name={`${quiz._id}-${questionIndex}`} checked={answers[quiz._id]?.[questionIndex] === optionIndex} onChange={() => timedSession
                ? chooseTimedAnswer(quiz, questionIndex, optionIndex)
                : setAnswers(current => ({ ...current, [quiz._id]: quiz.questions.map((_, index) => index === questionIndex ? optionIndex : (current[quiz._id]?.[index] ?? -1)) }))} />{option}</label>)}
            </fieldset>)}
            {!isAdmin && (!timed || timedSession) && <button className="button button-primary" disabled={busyId === quiz._id || submittingTimed[quiz._id] || (timedSession && secondsLeft === 0)} onClick={() => submitQuiz(quiz)}>{submittingTimed[quiz._id] || busyId === quiz._id ? 'Submitting…' : 'Submit answers'} <Icon name="arrow" size={16} /></button>}
          </article>;
        })}</div> : <EmptyState title="No quizzes available" description={isAdmin ? 'Add a quiz using the builder above.' : 'Your instructor has not added an assessment yet.'} />}
      </section>
    </div>
  </section>;
}

export function QuizResultPage() {
  const { quizId } = useParams();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get(`/quizzes/${quizId}/attempts/me`).then(({ data }) => setResult(data.attempt)).catch(requestError => setError(getErrorMessage(requestError)));
  }, [quizId]);
  if (!result && !error) return <Loading label="Loading assessment result…" />;
  if (!result) return <section className="result-page"><Notice message={error} /><Link className="button button-primary" to="/my-courses">Return to my courses</Link></section>;
  return <section className="result-page page-stack">
    <Link className="back-link" to={`/courses/${result.courseId || ''}/learning`}>← Back to course</Link>
    <Notice message={result.autoSubmitted ? 'Time is up! Your quiz has been submitted automatically.' : ''} type="success" />
    <div className="result-hero"><span className="result-check"><Icon name="check" size={26} /></span><span className="eyebrow light">ASSESSMENT COMPLETE</span><h1>{result.passed ? 'Nicely done!' : 'Keep practicing.'}</h1><p>{result.title} · {new Date(result.attemptedAt).toLocaleString()}</p><div className="result-score"><strong>{result.percentage}%</strong><span>{result.score} of {result.total} correct · {result.passed ? 'Passed' : `Pass mark: ${result.passingPercentage}%`}</span></div></div>
    <section className="panel result-review"><div className="section-heading"><div><span className="eyebrow">LEARNING REVIEW</span><h2>Review your answers</h2></div></div>
      {result.questions.map((question, index) => <article className="review-question" key={`${index}-${question.prompt}`}><h3><span>{String(index + 1).padStart(2, '0')}</span>{question.prompt}</h3><div className="review-options">{question.options.map((option, optionIndex) => {
        const answer = result.feedback[index];
        const state = optionIndex === answer.correctAnswer ? 'correct' : optionIndex === answer.selectedAnswer ? 'incorrect' : '';
        return <div key={optionIndex} className={`review-option ${state}`}><span className="review-radio">{state === 'correct' ? <Icon name="check" size={14} /> : state === 'incorrect' ? '×' : ''}</span>{option}{optionIndex === answer.correctAnswer && <small>Correct answer</small>}</div>;
      })}</div></article>)}
    </section>
    <div className="result-actions"><Link className="button button-secondary" to="/dashboard">Go to dashboard</Link><Link className="button button-primary" to="/courses">Explore more courses <Icon name="arrow" size={16} /></Link></div>
  </section>;
}

function CertificateSection({ certificates, eligibility, onView, onDownload }) {
  const certificateCourses = new Set(certificates.map(certificate => String(certificate.course)));
  const incompleteRequirements = eligibility.filter(item => !certificateCourses.has(String(item.courseId)));
  return <section className="panel certificate-section">
    <div className="section-heading"><div><span className="eyebrow">YOUR ACHIEVEMENTS</span><h2>My certificates</h2></div></div>
    {certificates.length ? <div className="certificate-grid">{certificates.map(certificate => <article className="certificate-card" key={certificate.certificateId}>
      <div className="certificate-card-mark">L</div>
      <div className="certificate-card-copy"><span className="card-kicker">CERTIFICATE OF COMPLETION</span><h3>{certificate.courseName}</h3><p>Issued {new Date(certificate.issuedAt).toLocaleDateString()}</p><small>ID: {certificate.certificateId}</small></div>
      <div className="certificate-card-actions"><button className="button button-secondary small" onClick={() => onView(certificate)}>View certificate</button><button className="button button-primary small" onClick={() => onDownload(certificate)}>Download PDF</button></div>
    </article>)}</div> : <EmptyState title="Your certificates will appear here" description="Complete every lesson and pass each required quiz to earn a Learnwell certificate." />}
    
  </section>;
}

function CertificatePreview({ certificate, onClose, onDownload }) {
  return <Modal title="Certificate of Completion" description="Your original certificate record and issue date are preserved." onClose={onClose} wide>
    <div className="certificate-preview-wrap"><article className="certificate-preview">
      <div className="certificate-preview-logo"><span className="brand-mark">L</span><strong>learnwell<span className="brand-dot">.</span></strong></div>
      <span className="eyebrow">LEARNWELL LMS</span>
      <h2>Certificate of Completion</h2>
      <p>This is to certify that</p>
      <h3>{certificate.studentName}</h3>
      <p>has successfully completed <strong>{certificate.courseName}</strong> and fulfilled the required learning and assessment criteria.</p>
      <p className="certificate-preview-date">Completed on {new Date(certificate.completedAt).toLocaleDateString()}</p>
      {certificate.instructorName && <small>Instructor: {certificate.instructorName}</small>}
      <span className="certificate-seal">COMPLETED</span>
      <small>Certificate ID: {certificate.certificateId}</small>
    </article></div>
    <div className="modal-actions"><button className="button button-secondary" onClick={onClose}>Close</button><button className="button button-primary" onClick={() => onDownload(certificate)}>Download PDF</button></div>
  </Modal>;
}

function QuestionEditor({ question, index, onChange, onRemove, canRemove }) {
  return <fieldset className="question-editor">
    <div className="question-editor-heading"><legend>Question {index + 1} <em>*</em></legend>{canRemove && <button type="button" className="text-button danger-text" onClick={onRemove}>Remove</button>}</div>
    <input required value={question.prompt} onChange={event => onChange({ prompt: event.target.value })} placeholder="Enter your question…" />
    <div className="option-editor-list">{question.options.map((option, optionIndex) => <label className="option-editor" key={optionIndex}><input type="radio" name={`correct-${index}`} checked={question.correctAnswer === optionIndex} onChange={() => onChange({ correctAnswer: optionIndex })} aria-label={`Set option ${optionIndex + 1} as correct`} /><input required value={option} onChange={event => onChange({ options: question.options.map((item, index) => index === optionIndex ? event.target.value : item) })} placeholder={`Answer option ${optionIndex + 1}`} />{question.options.length > 2 && <button type="button" className="icon-button tiny" onClick={() => onChange({ options: question.options.filter((_, index) => index !== optionIndex), correctAnswer: question.correctAnswer === optionIndex ? 0 : question.correctAnswer > optionIndex ? question.correctAnswer - 1 : question.correctAnswer })} aria-label={`Remove option ${optionIndex + 1}`}><Icon name="close" size={15} /></button>}</label>)}</div>
    {question.options.length < 6 && <button type="button" className="text-button" onClick={() => onChange({ options: [...question.options, ''] })}><Icon name="plus" size={15} /> Add answer option</button>}
  </fieldset>;
}

function Metric({ label, value, icon, tone }) {
  return <article className="metric-card"><span className={`metric-icon ${tone}`}><Icon name={icon} size={19} /></span><span className="metric-label">{label}</span><strong>{value ?? 0}</strong><span className="metric-caption">In your learning space</span></article>;
}
