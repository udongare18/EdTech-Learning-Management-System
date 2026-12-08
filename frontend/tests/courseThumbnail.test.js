import assert from 'node:assert/strict';
import test from 'node:test';
import { getCourseThumbnail } from '../src/utils/courseThumbnail.js';

const cases = [
  ['Node.js and Express.js Development', 'Backend', 'Node.js and Express'],
  ['Python Programming for Beginners', 'Programming', 'Python programming'],
  ['GraphQL', 'API Development', 'GraphQL APIs'],
  ['Java and Spring Boot', 'Backend', 'Java and Spring Boot'],
  ['SQL and PostgreSQL', 'Database', 'SQL and PostgreSQL'],
  ['React.js', 'Frontend', 'React frontend development'],
  ['JavaScript', 'Programming', 'JavaScript programming'],
];

for (const [title, category, expectedTechnology] of cases) {
  test(`selects the ${expectedTechnology} thumbnail for ${title}`, () => {
    assert.equal(getCourseThumbnail({ title, category }).technology, expectedTechnology);
  });
}

test('selects a technology thumbnail from the category when the title does not match', () => {
  assert.equal(getCourseThumbnail({ title: 'Build APIs', category: 'GraphQL' }).technology, 'GraphQL APIs');
});

test('uses the default technology thumbnail for unmatched courses', () => {
  assert.equal(getCourseThumbnail({ title: 'Creative problem solving', category: 'Professional skills' }).technology, 'technology skills');
});
