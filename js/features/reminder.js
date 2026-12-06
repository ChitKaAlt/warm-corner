import { $ } from '../utils.js';
import { reminders } from '../data/content.js';
import { getStore, setStore } from '../lib/storage.js';
import { randomPick } from '../lib/ui.js';

export function setupReminder() {
    const node = $('reminder-main');
    if (!node) return;

    const render = () => {
        const picked = randomPick(reminders, 'lastReminder', { getStore, setStore });
        if (picked) node.textContent = picked.item;
    };

    render();
}
