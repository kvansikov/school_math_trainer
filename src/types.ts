export type AnswerType = 'number' | 'fraction' | 'text';

export type Task = {
  id: string;
  question: string;
  answerType: AnswerType;
  answer: string;
  acceptedAnswers?: string[];
};

export type Topic = {
  id: string;
  title: string;
  gradeRange: string;
  tasks: Task[];
};

export type EvalResult = {
  status: 'correct' | 'incorrect' | 'empty' | 'invalid';
  message: string;
  isCorrect: boolean;
};

export type LogEntry = {
  ts: string;
  topicId: string;
  topicTitle: string;
  taskId: string;
  question: string;
  userAnswer: string;
  isCorrect: boolean;
  correctAnswer: string;
};
