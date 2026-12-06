import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { moods } from '../data/content.js';
import { config } from '../data/config.js';
import { el, openSheet, vibrate } from '../lib/ui.js';
import { startFlappy } from '../games/flappy.js';

export function setupMood() {
    const row = $('mood-row');
    if (!row) return;

    Object.entries(moods).forEach(([id, mood]) => {
        const pill = el('button', 'pill mood-pill', `<span>${mood.emoji}</span><span>${mood.label}</span>`);
        pill.type = 'button';
        pill.dataset.mood = id;
        pill.addEventListener('click', () => {
            const sheet = openSheet({ title: 'okay, i hear you', node: buildResponse(mood) });
            document.querySelectorAll('.mood-pill').forEach(p => p.classList.toggle('active', p.dataset.mood === id));
            vibrate(10);
            sheet.body.addEventListener('click', (e) => {
                const actionBtn = e.target.closest('[data-action-screen], [data-action-feature]');
                if (!actionBtn) return;
                sheet.close();
                document.querySelectorAll('.mood-pill').forEach(p => p.classList.remove('active'));
                if (actionBtn.dataset.actionScreen) showScreen(actionBtn.dataset.actionScreen);
                if (actionBtn.dataset.actionFeature === 'daily-note') $('btn-daily-note')?.click();
                if (actionBtn.dataset.actionFeature === 'flappy') {
                    showScreen('game');
                    setTimeout(startFlappy, 100);
                }
            });
        });
        row.appendChild(pill);
    });
}

function buildResponse(mood) {
    const wrap = el('div', 'mood-response');
    wrap.appendChild(el('div', 'mood-emoji', mood.emoji));
    wrap.appendChild(el('p', 'hand-note', mood.message));

    const actions = el('div', 'mood-actions');
    mood.actions.forEach((action) => {
        if (action.contact) {
            const link = el('a', 'btn btn-soft btn-small', action.label);
            link.href = config.contact.instagramUrl;
            link.target = '_blank';
            link.rel = 'noopener';
            actions.appendChild(link);
            return;
        }
        const btn = el('button', 'btn btn-soft btn-small', action.label);
        if (action.screen) btn.dataset.actionScreen = action.screen;
        if (action.feature) btn.dataset.actionFeature = action.feature;
        actions.appendChild(btn);
    });
    wrap.appendChild(actions);
    return wrap;
}
