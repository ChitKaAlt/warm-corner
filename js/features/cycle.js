import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { getStore, setStore } from '../lib/storage.js';
import { el, istParts, toast, vibrate, openSheet } from '../lib/ui.js';

const KEY = 'cycle';
const DAY = 86400000;
const DEFAULTS = { starts: [], cycleLength: 28, periodLength: 5, logs: {} };
let state = loadState();
let viewYear = 0;
let viewMonth = 0;
let clearArmed = false;
let clearTimer = null;

function pad(value) {
    return String(value).padStart(2, '0');
}

function toDate(value) {
    return new Date(`${value}T12:00:00Z`);
}

function toDateString(date) {
    return date.toISOString().slice(0, 10);
}

function addDays(value, days) {
    const date = toDate(value);
    date.setUTCDate(date.getUTCDate() + days);
    return toDateString(date);
}

function daysBetween(a, b) {
    return Math.round((toDate(b) - toDate(a)) / DAY);
}

function formatDate(value, options = {}) {
    return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
        ...options,
    }).format(toDate(value));
}

function sanitizeLog(log) {
    if (!log || typeof log !== 'object') return null;
    const clean = {
        flow: ['', 'light', 'medium', 'heavy'].includes(log.flow) ? log.flow : '',
        cramps: ['', 'none', 'mild', 'medium', 'bad'].includes(log.cramps) ? log.cramps : '',
        mood: ['', 'okay', 'calm', 'low', 'irritable', 'soft'].includes(log.mood) ? log.mood : '',
        energy: ['', 'low', 'ok', 'high'].includes(log.energy) ? log.energy : '',
        sleep: ['', 'bad', 'ok', 'good'].includes(log.sleep) ? log.sleep : '',
        note: typeof log.note === 'string' ? log.note.slice(0, 240) : '',
    };
    return Object.values(clean).some(Boolean) ? clean : null;
}

function sanitizeState(data) {
    if (!data || typeof data !== 'object') return { ...DEFAULTS, logs: {} };

    const starts = Array.isArray(data.starts)
        ? data.starts.filter((value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value))
        : [];
    const cycleLength = Number(data.cycleLength);
    const periodLength = Number(data.periodLength);
    const logs = {};

    if (data.logs && typeof data.logs === 'object') {
        Object.entries(data.logs).forEach(([date, log]) => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
            const clean = sanitizeLog(log);
            if (clean) logs[date] = clean;
        });
    }

    return {
        starts: [...new Set(starts)].sort(),
        cycleLength: Number.isFinite(cycleLength) ? Math.min(45, Math.max(21, Math.round(cycleLength))) : 28,
        periodLength: Number.isFinite(periodLength) ? Math.min(10, Math.max(2, Math.round(periodLength))) : 5,
        logs,
    };
}

function loadState() {
    return sanitizeState(getStore(KEY, null));
}

function saveState() {
    state.starts = [...new Set(state.starts)].sort();
    setStore(KEY, state);
}

function todayString() {
    return istParts().date;
}

function cycleStats() {
    const sorted = [...state.starts].sort();
    const gaps = [];
    for (let i = 1; i < sorted.length; i += 1) {
        const gap = daysBetween(sorted[i - 1], sorted[i]);
        if (gap >= 15 && gap <= 60) gaps.push(gap);
    }
    const recent = gaps.slice(-3);
    const average = recent.length
        ? Math.round(recent.reduce((sum, gap) => sum + gap, 0) / recent.length)
        : state.cycleLength;
    return {
        average,
        min: gaps.length ? Math.min(...gaps) : null,
        max: gaps.length ? Math.max(...gaps) : null,
        count: gaps.length,
    };
}

function predictedStart() {
    if (!state.starts.length) return null;
    const sorted = [...state.starts].sort();
    return addDays(sorted[sorted.length - 1], cycleStats().average);
}

function periodDays() {
    const logged = new Set();
    for (const start of state.starts) {
        for (let i = 0; i < state.periodLength; i += 1) logged.add(addDays(start, i));
    }
    return logged;
}

function predictedDays(next) {
    const days = new Set();
    if (!next) return days;
    for (let i = 0; i < state.periodLength; i += 1) days.add(addDays(next, i));
    return days;
}

function phaseForDate(value) {
    if (!state.starts.length) return null;
    const sorted = [...state.starts].sort();
    let start = null;
    for (const candidate of sorted) {
        if (candidate <= value) start = candidate;
    }

    const next = predictedStart();
    if (next && value >= next) {
        const fromNext = daysBetween(next, value) + 1;
        if (fromNext <= cycleStats().average) {
            start = next;
        }
    }

    if (!start) return null;
    const cycleDay = daysBetween(start, value) + 1;
    if (cycleDay < 1 || cycleDay > cycleStats().average + 7) return null;

    const ovulationDay = Math.max(state.periodLength + 2, cycleStats().average - 14);
    if (cycleDay <= state.periodLength) return 'menstrual';
    if (cycleDay < ovulationDay - 1) return 'follicular';
    if (cycleDay <= ovulationDay + 1) return 'ovulation';
    return 'luteal';
}

function renderNext() {
    const nextNode = $('cycle-next');
    const windowNode = $('cycle-window');
    if (!nextNode || !windowNode) return;

    const next = predictedStart();
    if (!next) {
        nextNode.textContent = 'log a start when you want to.';
        windowNode.textContent = 'no pressure. it is just here if you want it.';
        return;
    }

    nextNode.textContent = `around ${formatDate(next)}`;
    windowNode.textContent = 'give or take a couple of days. bodies are not clocks.';
}

function renderInsights() {
    const node = $('cycle-insights');
    if (!node) return;
    const stats = cycleStats();

    if (!state.starts.length) {
        node.textContent = 'log a start to begin. no pressure.';
        return;
    }
    if (stats.count < 1) {
        node.textContent = 'one start logged. log another to see your rhythm.';
        return;
    }

    const range = stats.min === stats.max ? `${stats.min} days` : `${stats.min}–${stats.max} days`;
    node.textContent = `${state.starts.length} starts logged · recent cycles ${range} · average ${stats.average} days`;
}

function renderCalendar() {
    const grid = $('cycle-grid');
    const label = $('cycle-month');
    if (!grid || !label) return;

    const first = new Date(Date.UTC(viewYear, viewMonth, 1, 12));
    const startDay = first.getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0, 12)).getUTCDate();
    const today = todayString();
    const logged = periodDays();
    const predicted = predictedDays(predictedStart());

    label.textContent = new Intl.DateTimeFormat('en-GB', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(first);

    grid.innerHTML = '';
    for (let i = 0; i < startDay; i += 1) {
        grid.appendChild(el('span', 'cycle-day blank'));
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
        const value = `${viewYear}-${pad(viewMonth + 1)}-${pad(day)}`;
        const node = el('button', 'cycle-day', String(day));
        node.type = 'button';
        node.setAttribute('aria-label', `log ${formatDate(value)}`);

        const phase = phaseForDate(value);
        if (phase) node.classList.add(`phase-${phase}`);
        if (logged.has(value)) node.classList.add('logged');
        else if (predicted.has(value)) node.classList.add('predicted');
        if (value === today) node.classList.add('today');
        if (state.logs[value]) {
            node.classList.add('has-log');
            node.appendChild(el('span', 'cycle-log-dot'));
        }

        node.addEventListener('click', () => openLogSheet(value));
        grid.appendChild(node);
    }
}

function renderHistory() {
    const list = $('cycle-history');
    if (!list) return;
    list.innerHTML = '';

    const recent = [...state.starts].sort().reverse().slice(0, 8);
    if (!recent.length) {
        list.appendChild(el('li', 'cycle-empty', 'no starts logged yet ♡'));
        return;
    }

    recent.forEach((start) => {
        const item = el('li', 'cycle-history-item');
        item.appendChild(el('span', 'cycle-history-date', formatDate(start)));
        const remove = el('button', 'cycle-remove', 'remove');
        remove.type = 'button';
        remove.addEventListener('click', () => {
            state.starts = state.starts.filter((value) => value !== start);
            saveState();
            renderAll();
            toast('removed ♡');
        });
        item.appendChild(remove);
        list.appendChild(item);
    });
}

function renderSettings() {
    const cycle = $('cycle-length');
    const period = $('cycle-period-length');
    if (cycle) cycle.value = state.cycleLength;
    if (period) period.value = state.periodLength;
}

function renderAll() {
    renderNext();
    renderInsights();
    renderCalendar();
    renderHistory();
    const clear = $('cycle-clear');
    if (clear) clear.hidden = state.starts.length === 0;
}

function makeSelect(options, selected) {
    const select = document.createElement('select');
    select.className = 'cycle-input';
    options.forEach(([value, label]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        if (value === selected) option.selected = true;
        select.appendChild(option);
    });
    return select;
}

function openLogSheet(value) {
    const existing = state.logs[value] || {};
    const form = el('div', 'cycle-log-form');

    const addField = (label, control) => {
        const field = el('label', 'cycle-field');
        field.appendChild(el('span', 'cycle-field-label', label));
        field.appendChild(control);
        form.appendChild(field);
    };

    const flow = makeSelect([['', '—'], ['light', 'light'], ['medium', 'medium'], ['heavy', 'heavy']], existing.flow || '');
    const cramps = makeSelect([['', '—'], ['none', 'none'], ['mild', 'mild'], ['medium', 'medium'], ['bad', 'bad']], existing.cramps || '');
    const mood = makeSelect([['', '—'], ['okay', 'okay'], ['calm', 'calm'], ['low', 'low'], ['irritable', 'irritable'], ['soft', 'soft']], existing.mood || '');
    const energy = makeSelect([['', '—'], ['low', 'low'], ['ok', 'ok'], ['high', 'high']], existing.energy || '');
    const sleep = makeSelect([['', '—'], ['bad', 'bad'], ['ok', 'ok'], ['good', 'good']], existing.sleep || '');
    const note = document.createElement('textarea');
    note.className = 'cycle-input cycle-note-input';
    note.maxLength = 240;
    note.rows = 3;
    note.placeholder = 'anything you want to remember';
    note.value = existing.note || '';

    addField('flow', flow);
    addField('cramps', cramps);
    addField('mood', mood);
    addField('energy', energy);
    addField('sleep', sleep);
    addField('note', note);

    const actions = el('div', 'cycle-log-actions');
    const save = el('button', 'btn btn-primary btn-small', 'save day ♡');
    save.type = 'button';
    save.addEventListener('click', () => {
        const log = sanitizeLog({
            flow: flow.value,
            cramps: cramps.value,
            mood: mood.value,
            energy: energy.value,
            sleep: sleep.value,
            note: note.value.trim(),
        });
        if (log) state.logs[value] = log;
        else delete state.logs[value];
        saveState();
        renderAll();
        document.querySelector('.sheet-close')?.click();
        toast(log ? 'logged ♡' : 'day cleared ♡');
        vibrate(6);
    });
    actions.appendChild(save);

    if (existing && Object.values(existing).some(Boolean)) {
        const remove = el('button', 'btn btn-tiny', 'remove log');
        remove.type = 'button';
        remove.addEventListener('click', () => {
            delete state.logs[value];
            saveState();
            renderAll();
            document.querySelector('.sheet-close')?.click();
            toast('log removed ♡');
            vibrate(10);
        });
        actions.appendChild(remove);
    }

    form.appendChild(actions);
    openSheet({ title: formatDate(value), node: form, className: 'cycle-log-sheet' });
}

function addStart(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        toast('pick a date first ♡');
        return;
    }
    if (value > todayString()) {
        toast('that date is in the future ♡');
        return;
    }
    if (state.starts.includes(value)) {
        toast('already logged ♡');
        return;
    }
    state.starts.push(value);
    saveState();
    renderAll();
    toast('logged ♡');
    vibrate(8);
}

function setupClear() {
    const button = $('cycle-clear');
    if (!button) return;

    const reset = () => {
        clearArmed = false;
        if (clearTimer) clearTimeout(clearTimer);
        clearTimer = null;
        button.textContent = 'clear history';
    };

    button.addEventListener('click', () => {
        if (!clearArmed) {
            clearArmed = true;
            button.textContent = 'tap again to clear';
            clearTimer = setTimeout(reset, 3200);
            return;
        }
        state.starts = [];
        state.logs = {};
        saveState();
        renderAll();
        reset();
        toast('history cleared ♡');
    });
}

function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'period-tracker.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('exported ♡');
}

function importData(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const parsed = JSON.parse(String(reader.result));
            if (!parsed || !Array.isArray(parsed.starts)) throw new Error('bad file');
            state = sanitizeState(parsed);
            saveState();
            renderSettings();
            renderAll();
            toast('imported ♡');
        } catch {
            toast('that file did not work ♡');
        }
    };
    reader.readAsText(file);
}

export function setupCycle() {
    state = loadState();
    const now = toDate(todayString());
    viewYear = now.getUTCFullYear();
    viewMonth = now.getUTCMonth();

    renderSettings();
    renderAll();
    setupClear();

    const dateInput = $('cycle-date');
    if (dateInput) dateInput.max = todayString();

    const open = () => {
        vibrate(8);
        showScreen('cycle');
        renderSettings();
        renderAll();
    };

    $('btn-cycle')?.addEventListener('click', open);
    $('open-cycle')?.addEventListener('click', open);
    $('room-soft-calendar')?.addEventListener('click', open);
    $('cycle-back-btn')?.addEventListener('click', () => showScreen('home'));

    $('cycle-today')?.addEventListener('click', () => addStart(todayString()));
    $('cycle-add')?.addEventListener('click', () => {
        const value = $('cycle-date')?.value;
        addStart(value);
        if (dateInput) dateInput.value = '';
    });

    $('cycle-prev')?.addEventListener('click', () => {
        viewMonth -= 1;
        if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
        renderCalendar();
    });
    $('cycle-next-month')?.addEventListener('click', () => {
        viewMonth += 1;
        if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
        renderCalendar();
    });

    $('cycle-save')?.addEventListener('click', () => {
        const cycleValue = Number($('cycle-length')?.value);
        const periodValue = Number($('cycle-period-length')?.value);
        state.cycleLength = Math.min(45, Math.max(21, Math.round(cycleValue || 28)));
        state.periodLength = Math.min(10, Math.max(2, Math.round(periodValue || 5)));
        saveState();
        renderSettings();
        renderAll();
        toast('saved ♡');
    });

    $('cycle-export')?.addEventListener('click', exportData);
    $('cycle-import')?.addEventListener('change', (event) => {
        importData(event.target.files?.[0]);
        event.target.value = '';
    });
}
