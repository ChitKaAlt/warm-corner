import { state } from './state.js';
import { $ } from './utils.js';
import { stopHugHearts } from './features/hug.js';
import { stopFlappy } from './games/flappy.js';
import { stopSnake } from './games/snake.js';

export function showScreen(id) {
    // Stop whatever was running before we leave it
    if (state.currentScreen === 'hug' && id !== 'hug') stopHugHearts();
    if (state.currentScreen === 'game' && id !== 'game') stopFlappy();
    if (state.currentScreen === 'snake' && id !== 'snake') stopSnake();

    const screens = {
        home: $('screen-home'),
        reasons: $('screen-reasons'),
        'open-when': $('screen-open-when'),
        coupons: $('screen-coupons'),
        music: $('screen-music'),
        kiss: $('screen-kiss'),
        newspaper: $('screen-newspaper'),
        meet: $('screen-meet'),
        softday: $('screen-softday'),
        cycle: $('screen-cycle'),
        owner: $('screen-owner'),
        itinerary: $('screen-itinerary'),
        hug: $('screen-hug'),
        game: $('screen-game'),
        snake: $('screen-snake'),
        quiet: $('screen-quiet'),
    };

    Object.keys(screens).forEach(key => {
        const el = screens[key];
        if (el) {
            if (key === id) {
                el.classList.add('active');
                el.classList.remove('exit');
            } else {
                el.classList.remove('active');
                el.classList.add('exit');
            }
        }
    });

    state.currentScreen = id;

    const bgMap = {
        home: 'var(--cream)',
        reasons: 'var(--cream)',
        'open-when': 'var(--screen-open-when)',
        coupons: 'var(--cream)',
        music: 'var(--cream)',
        kiss: 'var(--screen-kiss)',
        newspaper: 'var(--screen-newspaper)',
        meet: 'var(--screen-meet)',
        softday: 'var(--screen-softday)',
        cycle: 'var(--screen-cycle)',
        owner: 'var(--cream)',
        itinerary: 'var(--cream)',
        hug: 'var(--screen-hug)',
        game: 'var(--cream)',
        snake: 'var(--cream)',
        quiet: 'var(--cream)',
    };
    $('app').style.background = bgMap[id] || 'var(--cream)';
}
