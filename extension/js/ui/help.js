import { COMMANDS } from '../core/commands.js';

export function createHelp() {
  const dialog = document.getElementById('help');
  const cell = (tag, text) => {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  };
  dialog.querySelector('dl').append(...COMMANDS.flatMap(({ usage, about }) => [cell('dt', usage), cell('dd', about)]));
  return { open: () => dialog.open || dialog.showModal() };
}
