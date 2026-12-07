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
        home: '#FFF9FE',
        reasons: '#FFF9FE',
        'open-when': '#F8CFDF',
        coupons: '#FFF9FE',
        music: '#FFF9FE',
        kiss: '#FCEAF2',
        newspaper: '#EDE3FA',
        meet: '#FCEAF2',
        owner: '#FFF9FE',
        itinerary: '#FFF9FE',
        hug: '#F8CFDF',
        game: '#FFF9FE',
        snake: '#FFF9FE',
        quiet: '#FFF9FE',
    };
    $('app').style.background = bgMap[id] || '#FFF9FE';
}
