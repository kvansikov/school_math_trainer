import './styles.css';
import { App } from './app';

const root = document.querySelector<HTMLDivElement>('#app');

if (!root) {
  throw new Error('Не найден контейнер #app');
}

const app = new App(root);
app.render();
