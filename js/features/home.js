import { $ } from '../utils.js';
import { roughDayLine } from '../data/content.js';
import { istParts } from '../lib/ui.js';

function updateGreeting() {
    const { hour } = istParts();
    let greeting = 'good to see you';
    if (hour >= 5 && hour < 12) greeting = 'good morning ♡';
    else if (hour < 17) greeting = 'good afternoon ♡';
    else if (hour < 22) greeting = 'good evening ♡';
    else greeting = "you're up late again ♡";

    const node = $('home-greeting');
    if (node) node.textContent = greeting;
}

export function setupHome() {
    const text = $('rough-day-text');
    if (text) text.textContent = roughDayLine;
    updateGreeting();
    setInterval(updateGreeting, 5 * 60 * 1000);
}
