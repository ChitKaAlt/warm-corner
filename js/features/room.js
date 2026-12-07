import { $ } from '../utils.js';
import { el, openSheet, vibrate } from '../lib/ui.js';
import { nextReminder } from './reminder.js';

function openGames() {
    const wrap = el('div', 'room-choice');
    wrap.appendChild(el('p', 'hand-note', 'pick your distraction ♡'));

    const row = el('div', 'room-choice-row');
    [['flappy heart', 'btn-game', '🎮'], ['love snake', 'btn-snake', '🐍']].forEach(([label, id, emoji]) => {
        const button = el('button', 'btn btn-soft btn-small', `${emoji} ${label}`);
        button.addEventListener('click', () => {
            document.querySelector('.sheet-close')?.click();
            $(id)?.click();
        });
        row.appendChild(button);
    });

    wrap.appendChild(row);
    openSheet({ title: 'a little distraction', node: wrap });
}

export function setupRoom() {
    const direct = {
        'room-door': 'btn-open-when',
        'room-corkboard': 'btn-coupons',
        'room-jar': 'btn-reasons',
        'room-couch': 'btn-hug',
        'room-record': 'btn-music',
        'room-bed': 'btn-quiet',
        'room-mirror': 'btn-kiss',
        'room-clipboard': 'btn-open-itinerary',
    };

    Object.entries(direct).forEach(([roomId, targetId]) => {
        $(roomId)?.addEventListener('click', () => {
            vibrate(6);
            $(targetId)?.click();
        });
    });

    $('room-tv')?.addEventListener('click', () => { vibrate(6); openGames(); });
    $('room-lamp')?.addEventListener('click', () => { nextReminder(); vibrate(6); });
}
