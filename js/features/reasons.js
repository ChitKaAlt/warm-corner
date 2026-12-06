import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { reasons } from '../data/content.js';
import { getStore, setStore } from '../lib/storage.js';
import { randomPick, vibrate } from '../lib/ui.js';

function pickReason() {
    const picked = randomPick(reasons, 'lastReason', { getStore, setStore });
    if (!picked) return;

    const card = $('reason-card');
    const text = $('reason-text');
    if (text) text.textContent = picked.item;
    if (card) {
        card.hidden = false;
        card.classList.remove('pop');
        void card.offsetWidth;
        card.classList.add('pop');
    }
    vibrate(10);
}

export function setupReasons() {
    $('btn-reasons')?.addEventListener('click', () => {
        showScreen('reasons');
        pickReason();
    });

    const jar = $('jar-wrap');
    jar?.addEventListener('click', pickReason);
    jar?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickReason(); }
    });

    $('reason-again')?.addEventListener('click', pickReason);
    $('reasons-back-btn')?.addEventListener('click', () => showScreen('home'));
}
