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
        home: '#FFF8F0',
        reasons: '#FFF8F0',
        'open-when': '#F7D6DF',
        coupons: '#FFF8F0',
        music: '#FFF8F0',
        kiss: '#FDEEF3',
        newspaper: '#F1E4D8',
        meet: '#FDEEF3',
        owner: '#FFF8F0',
        itinerary: '#FFF8F0',
        hug: '#F7D6DF',
        game: '#FFF8F0',
        snake: '#FFF8F0',
        quiet: '#FFF8F0',
    };
    $('app').style.background = bgMap[id] || '#FFF8F0';
}
