# Тренажёр по математике (6–8 классы)

Локальное браузерное приложение на TypeScript для тренировки задач по темам. Темы загружаются автоматически из JSON-файлов, ответы проверяются в браузере, а каждая попытка записывается в localStorage в формате JSONL.

## Запуск

```bash
npm i
npm run dev
```

## Сборка

```bash
npm run build
npm run preview
```

## Добавление новых тем

1. Создайте JSON-файл в `src/content/topics`.
2. Следуйте формату:

```json
{
  "id": "topic_id",
  "title": "Название темы",
  "gradeRange": "6-8",
  "tasks": [
    {
      "id": "t-001",
      "question": "Текст задания",
      "answerType": "number",
      "answer": "42",
      "acceptedAnswers": ["42.0"]
    }
  ]
}
```

Файлы подхватываются автоматически через `import.meta.glob('./content/topics/*.json')`.
