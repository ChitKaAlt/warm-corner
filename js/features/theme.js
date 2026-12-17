import { $ } from '../utils.js';
import { vibrate } from '../lib/ui.js';

const KEY = 'theme';
const root = document.documentElement;

function apply(theme) {
    root.dataset.theme = theme;

    const button = $('theme-toggle');
    if (button) {
        const dark = theme === 'dark';
        button.textContent = dark ? '☀' : '☾';
        button.setAttribute('aria-pressed', String(dark));
        button.setAttribute('aria-label', dark ? 'switch to light mode' : 'switch to dark mode');
    }

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#1B1725' : '#FFF9FE';

    const room = document.querySelector('.room-art');
    if (room) room.src = theme === 'dark' ? 'assets/room-dark.svg' : 'assets/room.svg';

    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

export function setupTheme() {
    let saved = 'light';
    try {
        saved = localStorage.getItem('warmcorner:theme') || 'light';
    } catch {
        saved = 'light';
    }
    apply(saved);

    $('theme-toggle')?.addEventListener('click', () => {
        vibrate(6);
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try {
            localStorage.setItem('warmcorner:theme', next);
        } catch {
            // storage can be disabled; the toggle still works for this session
        }
        apply(next);
    });
}
