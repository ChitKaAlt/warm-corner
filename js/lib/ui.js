// Small shared UI helpers.

export function el(tag, className = '', html = '') {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (html) node.innerHTML = html;
    return node;
}

export function istParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(date);
    const get = (type) => parts.find(p => p.type === type)?.value || '';
    return {
        date: `${get('year')}-${get('month')}-${get('day')}`,
        hour: Number(get('hour')),
        minute: Number(get('minute')),
    };
}

export function randomPick(list, storeKey, { getStore, setStore } = {}) {
    if (!list.length) return null;
    let index = Math.floor(Math.random() * list.length);
    if (list.length > 1 && getStore && setStore) {
        const last = getStore(storeKey, -1);
        if (index === last) index = (index + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
        setStore(storeKey, index);
    }
    return { item: list[index], index };
}

let activeSheet = null;

export function openSheet({ title = '', node, className = '' }) {
    if (activeSheet) activeSheet.close();

    const backdrop = el('div', 'sheet-backdrop');
    const sheet = el('div', `sheet ${className}`.trim());
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    if (title) sheet.setAttribute('aria-label', title);

    const head = el('div', 'sheet-head');
    if (title) head.appendChild(el('h2', 'sheet-title handwritten', title));
    const close = el('button', 'sheet-close', '✕');
    close.setAttribute('aria-label', 'close');
    head.appendChild(close);

    const body = el('div', 'sheet-body scrollable');
    if (node) body.appendChild(node);

    sheet.append(head, body);
    backdrop.appendChild(sheet);
    document.body.appendChild(backdrop);
    document.body.classList.add('sheet-open');

    const finish = () => {
        if (activeSheet !== controller) return;
        document.removeEventListener('keydown', onKey);
        backdrop.remove();
        document.body.classList.remove('sheet-open');
        activeSheet = null;
    };
    const onKey = (e) => { if (e.key === 'Escape') finish(); };

    const controller = {
        root: sheet,
        body,
        close: finish,
    };
    activeSheet = controller;

    close.addEventListener('click', finish);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) finish(); });
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => close.focus());
    return controller;
}

export function toast(message) {
    const node = el('div', 'toast', message);
    document.body.appendChild(node);
    requestAnimationFrame(() => node.classList.add('show'));
    setTimeout(() => {
        node.classList.remove('show');
        setTimeout(() => node.remove(), 300);
    }, 2400);
}

export function vibrate(pattern = 8) {
    try {
        if (navigator.vibrate) navigator.vibrate(pattern);
    } catch {
        // haptics are a nice-to-have
    }
}

export function youtubeId(value = '') {
    const text = String(value).trim();
    const direct = text.match(/^[\w-]{11}$/);
    if (direct) return direct[0];
    try {
        const url = new URL(text.includes('://') ? text : `https://${text}`);
        if (url.hostname.includes('youtu.be')) return url.pathname.slice(1, 12);
        const v = url.searchParams.get('v') || url.searchParams.get('list');
        if (v && /^[\w-]{11}$/.test(v)) return v;
        const parts = url.pathname.split('/').filter(Boolean);
        const idx = parts.findIndex(p => ['embed', 'shorts', 'v', 'watch'].includes(p));
        if (idx >= 0 && parts[idx + 1] && /^[\w-]{11}$/.test(parts[idx + 1])) return parts[idx + 1];
    } catch {
        return null;
    }
    return null;
}
