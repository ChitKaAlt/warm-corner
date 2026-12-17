import { $ } from '../utils.js';
import { dailyNotes, weatherLines } from '../data/content.js';
import { istParts, openSheet, el, vibrate } from '../lib/ui.js';

function todayIndex(length) {
    const { date } = istParts();
    let hash = 0;
    for (const char of date) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return hash % length;
}

function noteForToday() {
    return dailyNotes[todayIndex(dailyNotes.length)] || 'i am thinking about you today ♡';
}

function weatherForToday() {
    return weatherLines[todayIndex(weatherLines.length)] || 'today: warm, with a 100% chance of being loved.';
}

export function setupDailyNote() {
    const note = noteForToday();
    const preview = $('daily-note-preview');
    if (preview) preview.textContent = note;

    $('btn-daily-note')?.addEventListener('click', () => {
        vibrate(8);
        const paper = el('div', 'paper-note');
        paper.appendChild(el('p', 'hand-note', note));
        paper.appendChild(el('p', 'window-weather', weatherForToday()));
        paper.appendChild(el('p', 'note-signoff', '— written for you, today ♡'));
        openSheet({ title: 'today\'s note', node: paper });
    });
}
