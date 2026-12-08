const thumbnails = [
  { pattern: /node(?:\.js)?|express/, src: new URL('../assets/course-thumbnails/node-express.svg', import.meta.url).href, technology: 'Node.js and Express' },
  { pattern: /python/, src: new URL('../assets/course-thumbnails/python.svg', import.meta.url).href, technology: 'Python programming' },
  { pattern: /graphql/, src: new URL('../assets/course-thumbnails/graphql.svg', import.meta.url).href, technology: 'GraphQL APIs' },
  { pattern: /react(?:\.js)?/, src: new URL('../assets/course-thumbnails/react.svg', import.meta.url).href, technology: 'React frontend development' },
  { pattern: /javascript|ecmascript|\bjs\b/, src: new URL('../assets/course-thumbnails/javascript.svg', import.meta.url).href, technology: 'JavaScript programming' },
  { pattern: /java|spring\s*boot/, src: new URL('../assets/course-thumbnails/java-spring.svg', import.meta.url).href, technology: 'Java and Spring Boot' },
  { pattern: /\bsql\b|postgres|postgre\s*sql|database/, src: new URL('../assets/course-thumbnails/postgresql.svg', import.meta.url).href, technology: 'SQL and PostgreSQL' },
];

const defaultThumbnail = new URL('../assets/course-thumbnails/default-technology.svg', import.meta.url).href;

export function getCourseThumbnail(course = {}) {
  const courseDetails = `${course.title || ''} ${course.category || ''}`.toLowerCase();
  return thumbnails.find(({ pattern }) => pattern.test(courseDetails)) || {
    src: defaultThumbnail,
    technology: 'technology skills',
  };
}
