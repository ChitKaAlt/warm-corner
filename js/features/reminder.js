import { $ } from '../utils.js';
import { reminders } from '../data/content.js';
import { getStore, setStore } from '../lib/storage.js';
import { randomPick } from '../lib/ui.js';

function pickLine() {
    const picked = randomPick(reminders, 'lastReminder', { getStore, setStore });
    return picked ? picked.item : null;
}

export function setupReminder() {
    const node = $('reminder-main');
    if (!node) return;
    const line = pickLine();
    if (line) node.textContent = line;
}

export function nextReminder() {
    const node = $('reminder-main');
    const line = pickLine();
    if (node && line) {
        node.textContent = line;
        node.classList.remove('pop');
        void node.offsetWidth;
        node.classList.add('pop');
    }
    return line;
}
