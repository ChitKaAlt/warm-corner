import { $ } from '../utils.js';
import { el, openSheet, toast, vibrate } from '../lib/ui.js';
import { is3DView, set3DView } from '../lib/viewMode.js';
import { nextReminder } from './reminder.js';
import { GAMES, openGame } from '../games/launch.js';

function openGames() {
    const wrap = el('div', 'room-choice');
    wrap.appendChild(el('p', 'hand-note', 'pick your distraction ♡'));

    const grid = el('div', 'room-choice-grid');
    GAMES.forEach((game) => {
        const button = el('button', 'btn btn-soft btn-small room-game-btn', `<span class="room-game-emoji">${game.emoji}</span><span>${game.label}</span>`);
        button.type = 'button';
        button.addEventListener('click', () => {
            document.querySelector('.sheet-close')?.click();
            openGame(game.id);
        });
        grid.appendChild(button);
    });

    wrap.appendChild(grid);
    openSheet({ title: 'a little distraction', node: wrap });
}

function setupRoom3DToggle() {
    const scene = $('room-scene');
    const button = $('room-view-toggle');
    const label = $('room-view-toggle-label');
    if (!scene || !button || !label) return;

    let api = null;
    let model = null;
    let on = false;
    let loading = false;

    function renderLabel() {
        button.setAttribute('aria-pressed', String(on));
        button.setAttribute('aria-label', on ? 'switch the site back to 2d' : 'switch the site to 3d');
        button.title = on ? 'switches the room and rose days back to 2d' : 'turns the room and rose days into 3d';
        label.textContent = on ? '3d' : '2d';
        button.disabled = loading;
    }

    function loadModel() {
        if (!model) {
            model = import('./room3d.js')
                .then((mod) => mod.initRoom3D())
                .catch(() => null);
        }
        return model;
    }

    async function setOn(next) {
        if (!next) {
            on = false;
            loading = false;
            api?.setActive(false);
            scene.classList.remove('room-3d-ready');
            renderLabel();
            set3DView(false);
            return;
        }

        on = true;
        loading = true;
        renderLabel();
        scene.classList.remove('room-3d-ready');

        const instance = await loadModel();
        loading = false;
        if (!on) {
            renderLabel();
            return;
        }
        if (!instance) {
            on = false;
            set3DView(false);
            renderLabel();
            toast('3d needs webgl here — staying cozy in 2d ♡');
            return;
        }
        api = instance;
        api.setActive(true);
        requestAnimationFrame(() => scene.classList.add('room-3d-ready'));
        renderLabel();
        set3DView(true);
    }

    button.addEventListener('click', () => {
        vibrate(6);
        setOn(!on);
    });

    renderLabel();
    if (is3DView()) {
        setOn(true);
    }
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
    setupRoom3DToggle();
}
