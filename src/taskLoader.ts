import type { Topic } from './types';

const modules = import.meta.glob('./content/topics/*.json', { eager: true });

export function loadTopics(): Topic[] {
  const topics = Object.values(modules)
    .map((module) => (module as { default: Topic }).default)
    .filter((topic) => topic && Array.isArray(topic.tasks));

  return topics.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
}
