import { getCourseThumbnail } from '../utils/courseThumbnail.js';

export default function CourseThumbnail({ course, className = '' }) {
  const { src, technology } = getCourseThumbnail(course);
  const classNames = ['course-thumbnail', className].filter(Boolean).join(' ');

  return <img
    className={classNames}
    src={src}
    alt={`${course.title || 'Course'} thumbnail featuring ${technology}`}
    loading="lazy"
    decoding="async"
  />;
}
