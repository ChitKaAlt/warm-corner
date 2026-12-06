import { $ } from '../utils.js';
import { config } from '../data/config.js';
import { istParts } from '../lib/ui.js';

function daysUntilMeet() {
    const today = istParts().date;
    const a = Date.parse(`${today}T00:00:00Z`);
    const b = Date.parse(`${config.meetDate}T00:00:00Z`);
    return Math.round((b - a) / 86400000);
}

export function setupCounter() {
    const node = $('counter-main');
    if (!node) return;

    const render = () => {
        const days = daysUntilMeet();
        if (days > 0) node.textContent = `${days} ${days === 1 ? 'day' : 'days'} until I see you ♡`;
        else if (days === 0) node.textContent = "today's the day ♡";
        else node.textContent = `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} since I saw you ♡`;
    };

    render();
    setInterval(render, 60 * 60 * 1000);
}
