import { $ } from '../utils.js';
import { dailyNotes } from '../data/content.js';
import { istParts, openSheet, el } from '../lib/ui.js';

function noteForToday() {
    const { date } = istParts();
    let hash = 0;
    for (const char of date) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return dailyNotes[hash % dailyNotes.length] || 'i am thinking about you today ♡';
}

export function setupDailyNote() {
    const note = noteForToday();
    const preview = $('daily-note-preview');
    if (preview) preview.textContent = note;

    $('btn-daily-note')?.addEventListener('click', () => {
        const paper = el('div', 'paper-note');
        paper.appendChild(el('p', 'hand-note', note));
        paper.appendChild(el('p', 'note-signoff', '— written for you, today ♡'));
        openSheet({ title: 'today\'s note', node: paper });
    });
}
