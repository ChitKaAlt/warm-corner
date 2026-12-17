import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { config } from '../data/config.js';
import { meet } from '../data/meet.js';
import { getStore, setStore } from '../lib/storage.js';
import { el, istParts, vibrate } from '../lib/ui.js';

const CHECKLIST_KEY = 'meetChecklist';

export function meetPhase(date) {
    if (date < config.meetDate) return 'before';
    if (date === config.meetDate) return 'today';
    return 'after';
}

export function meetCopy(date) {
    const phase = meetPhase(date);
    return {
        phase,
        title: phase === 'before' ? meet.beforeTitle : phase === 'today' ? meet.todayTitle : meet.afterTitle,
        stamp: phase === 'before' ? '' : phase === 'today' ? 'TODAY' : 'WE MADE IT',
        date: meet.dateLabel,
    };
}

function updateFooter() {
    const checked = getStore(CHECKLIST_KEY, {});
    const allDone = meet.items.every((item) => checked[item.id]);
    const footer = $('meet-footer');
    if (footer) footer.textContent = allDone ? meet.doneFooter : meet.footer;
}

function renderChecklist() {
    const list = $('meet-list');
    if (!list) return;
    list.innerHTML = '';
    const checked = getStore(CHECKLIST_KEY, {});

    meet.items.forEach((item) => {
        const row = el('li', 'meet-item');
        row.classList.toggle('done', Boolean(checked[item.id]));

        const input = document.createElement('input');
        input.type = 'checkbox';
        input.className = 'meet-check';
        input.id = `meet-${item.id}`;
        input.checked = Boolean(checked[item.id]);

        const emoji = el('span', 'meet-emoji', item.emoji);
        const label = document.createElement('label');
        label.className = 'meet-label';
        label.htmlFor = input.id;
        label.textContent = item.label;

        input.addEventListener('change', () => {
            const state = getStore(CHECKLIST_KEY, {});
            if (input.checked) state[item.id] = true;
            else delete state[item.id];
            setStore(CHECKLIST_KEY, state);
            row.classList.toggle('done', input.checked);
            updateFooter();
            vibrate(6);
        });

        row.append(input, emoji, label);
        list.appendChild(row);
    });
    updateFooter();
}

function renderMeet() {
    const { date } = istParts();
    const copy = meetCopy(date);
    const card = $('meet-card');
    const stamp = $('meet-stamp');

    $('meet-date').textContent = copy.date;
    $('meet-title').textContent = copy.title;
    $('meet-sub').textContent = meet.subtitle;
    $('meet-note').textContent = meet.note;

    if (card) {
        card.classList.toggle('today', copy.phase === 'today');
        card.classList.toggle('after', copy.phase === 'after');
    }
    if (stamp) {
        stamp.hidden = !copy.stamp;
        stamp.textContent = copy.stamp;
    }

    renderChecklist();
}

function openMeet() {
    vibrate(8);
    showScreen('meet');
    renderMeet();
}

export function setupMeet() {
    const today = istParts().date === config.meetDate;
    $('app')?.classList.toggle('meet-day', today);

    $('room-calendar')?.addEventListener('click', openMeet);
    $('btn-meet')?.addEventListener('click', openMeet);
    $('meet-back-btn')?.addEventListener('click', () => showScreen('home'));
}
