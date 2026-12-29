import { formatLinks, parseLinks } from '../core/links.js';
import { THEMES } from '../core/themes.js';

// onChange(patch, final): final is false while a slider is still moving.
export function createSettingsPanel({ getSettings, onChange, onReset }) {
  const dialog = document.getElementById('settings');
  const form = dialog.querySelector('form');
  const { elements } = form;
  elements.theme.append(...Object.keys(THEMES).map((name) => {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name[0].toUpperCase() + name.slice(1);
    return option;
  }));

  const fill = () => {
    for (const [key, value] of Object.entries(getSettings())) {
      const field = elements[key];
      if (!field) continue;
      if (field.type === 'checkbox') field.checked = value;
      else if (key === 'links') field.value = formatLinks(value);
      else if (key === 'phrases') field.value = value.join('\n');
      else field.value = value;
    }
  };

  const read = (field) => {
    if (field.type === 'checkbox') return field.checked;
    if (field.type === 'range') return Number(field.value);
    if (field.name === 'links') return parseLinks(field.value);
    if (field.name === 'phrases') return field.value.split('\n');
    return field.value;
  };

  form.addEventListener('input', ({ target }) => {
    if (target.type === 'range') onChange({ [target.name]: read(target) }, false);
  });
  form.addEventListener('change', ({ target }) => {
    onChange({ [target.name]: read(target) }, true);
    fill();
  });
  document.getElementById('reset').addEventListener('click', () => {
    onReset();
    fill();
  });

  const open = () => {
    if (dialog.open) return;
    fill();
    dialog.showModal();
  };
  document.getElementById('open-settings').addEventListener('click', open);
  return { open };
}
