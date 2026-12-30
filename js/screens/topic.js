// The rules of one grammar topic, and a button to practise it.
import { el } from '../core/dom.js';
import { TOPICS } from '../grammar/topics.js';
import { setView, setTopics } from '../state.js';
import { rules } from './info.js';
import { show, screenTop } from './parts.js';

// goTo(address) changes the screen at once.
export function topicScreen(id, goTo) {
  const { label, lesson, example: [, english], rules: list } = TOPICS[id];
  const practise = () => {
    setView('topics');
    setTopics([id]);
    goTo('#/practice');
  };
  show('topic-screen',
    screenTop({ back: 'Topics', title: label, text: `${english.replace(/([^.?!])$/, '$1.')} From lesson ${lesson}.`, topic: id }),
    rules(list),
    el('button', { class: 'primary', type: 'button', onclick: practise }, 'Practise this'));
}
