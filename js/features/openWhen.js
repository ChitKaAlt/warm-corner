import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { openWhen } from '../data/content.js';
import { getStore, setStore } from '../lib/storage.js';
import { el, openSheet, vibrate } from '../lib/ui.js';

function openLetter(letter) {
    const wrap = el('div', 'letter-paper paper-note');
    wrap.appendChild(el('div', 'wax-seal', '♡'));
    wrap.appendChild(el('h3', 'letter-title handwritten', letter.title));
    letter.body.forEach(line => wrap.appendChild(el('p', 'letter-line', line)));
    if (letter.song) {
        const link = el('a', 'letter-song', `♫ ${letter.song.title}`);
        link.href = letter.song.url;
        link.target = '_blank';
        link.rel = 'noopener';
        wrap.appendChild(link);
    }
    wrap.appendChild(el('p', 'note-signoff', '— always yours ♡'));
    openSheet({ title: letter.label, node: wrap, className: 'letter-sheet' });

    const opened = getStore('openedLetters', []);
    if (!opened.includes(letter.id)) setStore('openedLetters', [...opened, letter.id]);
    vibrate(12);
}

export function setupOpenWhen() {
    $('btn-open-when')?.addEventListener('click', () => showScreen('open-when'));
    $('open-when-back-btn')?.addEventListener('click', () => showScreen('home'));

    const grid = $('letter-grid');
    if (!grid) return;
    const opened = getStore('openedLetters', []);

    openWhen.forEach((letter) => {
        const button = el('button', `envelope${opened.includes(letter.id) ? ' opened' : ''}`);
        button.type = 'button';
        button.appendChild(el('span', 'envelope-emoji', letter.emoji));
        button.appendChild(el('span', 'envelope-label', letter.label));
        if (opened.includes(letter.id)) button.appendChild(el('span', 'envelope-opened', 'read ♡'));
        button.addEventListener('click', () => openLetter(letter));
        grid.appendChild(button);
    });
}
