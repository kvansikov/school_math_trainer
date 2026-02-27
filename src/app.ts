import { evaluateAnswer } from './evaluator';
import { appendLogEntry, getLogKey, readLogLines } from './storage';
import { loadTopics } from './taskLoader';
import type { EvalResult, Task, Topic } from './types';

type TopicSession = {
  topic: Topic;
  queue: Task[];
  index: number;
  correctCount: number;
  incorrectCount: number;
  lastResult: EvalResult | null;
  showAnswer: boolean;
  completed: boolean;
};

export class App {
  private root: HTMLElement;
  private topics: Topic[];
  private session: TopicSession | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.topics = loadTopics();
  }

  render(): void {
    if (!this.session) {
      this.renderHome();
      return;
    }

    this.renderTrainer();
  }

  private renderHome(): void {
    this.root.innerHTML = '';

    const title = this.el('h1', 'Тренажёр по математике (6–8 классы)');
    const list = this.el('div', '', 'topics-list');

    if (!this.topics.length) {
      list.append(this.el('p', 'Темы не найдены. Добавьте JSON в src/content/topics.'));
    }

    this.topics.forEach((topic) => {
      const card = this.el('button', '', 'topic-card');
      card.type = 'button';
      card.innerHTML = `<strong>${topic.title}</strong><span>Классы: ${topic.gradeRange}</span><span>Задач: ${topic.tasks.length}</span>`;
      card.addEventListener('click', () => this.startTopic(topic));
      list.append(card);
    });

    this.root.append(title, list, this.renderLogSection());
  }

  private startTopic(topic: Topic): void {
    const shuffled = [...topic.tasks];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    this.session = {
      topic,
      queue: shuffled,
      index: 0,
      correctCount: 0,
      incorrectCount: 0,
      lastResult: null,
      showAnswer: false,
      completed: shuffled.length === 0
    };

    this.render();
  }

  private renderTrainer(): void {
    if (!this.session) return;
    const { topic, correctCount, incorrectCount, completed } = this.session;

    this.root.innerHTML = '';

    const title = this.el('h1', topic.title);
    const stats = this.el('p', `Правильных: ${correctCount} | Неправильных: ${incorrectCount}`, 'stats');
    const backButton = this.el('button', 'К списку тем');
    backButton.type = 'button';
    backButton.addEventListener('click', () => {
      this.session = null;
      this.render();
    });

    this.root.append(title, stats, backButton);

    if (completed) {
      const done = this.el('h2', 'Тема пройдена');
      const restart = this.el('button', 'Пройти тему ещё раз');
      restart.type = 'button';
      restart.addEventListener('click', () => this.startTopic(topic));
      this.root.append(done, restart, this.renderLogSection());
      return;
    }

    const task = this.currentTask();
    if (!task) return;

    const question = this.el('p', task.question, 'question');
    const input = document.createElement('input');
    input.className = 'answer-input';
    input.placeholder = 'Введите ответ';

    const checkButton = this.el('button', 'Проверить');
    checkButton.type = 'button';

    const feedback = this.el('p', '', 'feedback');
    if (this.session.lastResult) {
      feedback.textContent = this.session.lastResult.message;
    }

    const check = () => {
      const userAnswer = input.value;
      const result = evaluateAnswer(task, userAnswer);

      if (result.status === 'empty') {
        feedback.textContent = result.message;
        this.session!.lastResult = result;
        this.renderTrainer();
        return;
      }

      if (result.isCorrect) {
        this.session!.correctCount += 1;
      } else {
        this.session!.incorrectCount += 1;
      }

      appendLogEntry({
        ts: new Date().toISOString(),
        topicId: this.session!.topic.id,
        topicTitle: this.session!.topic.title,
        taskId: task.id,
        question: task.question,
        userAnswer,
        isCorrect: result.isCorrect,
        correctAnswer: task.answer
      });

      this.session!.lastResult = result;
      this.session!.showAnswer = false;
      this.renderTrainer();
    };

    checkButton.addEventListener('click', check);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        check();
      }
    });

    const controls = this.el('div', '', 'controls');
    controls.append(input, checkButton);

    const actions = this.renderPostCheckActions(task);

    this.root.append(question, controls, feedback, actions, this.renderLogSection());
  }

  private renderPostCheckActions(task: Task): HTMLElement {
    const wrapper = this.el('div', '', 'post-actions');
    if (!this.session?.lastResult || this.session.lastResult.status === 'empty') {
      return wrapper;
    }

    const nextButton = this.el('button', 'Следующая задача');
    nextButton.type = 'button';
    nextButton.addEventListener('click', () => this.nextTask());

    if (this.session.lastResult.isCorrect) {
      wrapper.append(nextButton);
      return wrapper;
    }

    const retryButton = this.el('button', 'Решить заново');
    retryButton.type = 'button';
    retryButton.addEventListener('click', () => {
      if (!this.session) return;
      this.session.lastResult = null;
      this.session.showAnswer = false;
      this.renderTrainer();
    });

    const showAnswerButton = this.el('button', 'Показать ответ');
    showAnswerButton.type = 'button';
    showAnswerButton.addEventListener('click', () => {
      if (!this.session) return;
      this.session.showAnswer = true;
      this.renderTrainer();
    });

    wrapper.append(retryButton, showAnswerButton, nextButton);

    if (this.session.showAnswer) {
      wrapper.append(this.el('p', `Ответ: ${task.answer}`, 'answer-preview'));
    }

    return wrapper;
  }

  private nextTask(): void {
    if (!this.session) return;
    this.session.index += 1;
    this.session.lastResult = null;
    this.session.showAnswer = false;

    if (this.session.index >= this.session.queue.length) {
      this.session.completed = true;
    }

    this.render();
  }

  private currentTask(): Task | null {
    if (!this.session) return null;
    return this.session.queue[this.session.index] ?? null;
  }

  private renderLogSection(): HTMLElement {
    const details = document.createElement('details');
    details.className = 'log-section';

    const summary = document.createElement('summary');
    summary.textContent = `Журнал (localStorage: ${getLogKey()})`;

    const logLines = readLogLines(200);
    const pre = document.createElement('pre');
    pre.className = 'log-output';
    pre.textContent = logLines.length ? logLines.join('\n') : 'Журнал пуст.';

    details.append(summary, pre);
    return details;
  }

  private el<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className?: string): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (text) {
      node.textContent = text;
    }
    if (className) {
      node.className = className;
    }
    return node;
  }
}
