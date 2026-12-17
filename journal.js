'use strict';
const get = id => document.getElementById(id);
const form = get('entry'), day = get('day'), done = get('done'), thoughts = get('thoughts'), result = get('result'), exportButton = get('export');
const prefix = 'chandu-diary.journal.v1.';
const now = new Date();
let selected = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
let saved = {done:'', thoughts:''};
let dirty = false;
const fields = () => ({done:done.value, thoughts:thoughts.value});
function updateButtons() {
  exportButton.disabled = !saved.done && !saved.thoughts;
}
function load() {
  saved = {done:'', thoughts:''};
  result.textContent = '';
  try {
    const raw = localStorage.getItem(prefix + selected);
    if (raw) {
      const entry = JSON.parse(raw);
      if (typeof entry?.done !== 'string' || typeof entry?.thoughts !== 'string') throw Error('Invalid entry');
      saved = entry;
    }
  } catch { result.textContent = 'Could not read saved entries in this browser.'; }
  done.value = saved.done;
  thoughts.value = saved.thoughts;
  dirty = false;
  updateButtons();
}
day.value = selected;
load();
form.hidden = false;
form.addEventListener('input', e => {
  if (e.target !== done && e.target !== thoughts) return;
  const current = fields();
  dirty = current.done !== saved.done || current.thoughts !== saved.thoughts;
  result.textContent = dirty ? 'Unsaved changes' : '';
});
day.addEventListener('change', () => {
  if (!day.value || !day.validity.valid || (dirty && !confirm('Switch dates and discard unsaved changes?'))) {
    day.value = selected;
    return;
  }
  selected = day.value;
  load();
});
form.addEventListener('submit', e => {
  e.preventDefault();
  const current = fields();
  try {
    if (current.done || current.thoughts) localStorage.setItem(prefix + selected, JSON.stringify(current));
    else if ((saved.done || saved.thoughts) && confirm('Remove the saved entry for this date?')) localStorage.removeItem(prefix + selected);
    else { result.textContent = 'No changes saved.'; return; }
    saved = current;
    dirty = false;
    updateButtons();
    result.textContent = current.done || current.thoughts ? 'Saved in this browser.' : 'Entry removed.';
  } catch { result.textContent = 'Could not save here. Copy your text before closing this page.'; }
});
exportButton.addEventListener('click', () => {
  const file = new Blob([`Chandu Diary · ${selected}\n\nCompleted today\n${saved.done}\n\nMy thoughts\n${saved.thoughts}\n`], {type:'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `chandu-journal-${selected}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
window.addEventListener('beforeunload', e => {
  if (dirty) { e.preventDefault(); e.returnValue = ''; }
});
