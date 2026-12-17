import { state } from './state.js';
import { $ } from './utils.js';
import { stopHugHearts } from './features/hug.js';
import { stopFlappy } from './games/flappy.js';
import { stopSnake } from './games/snake.js';
import { stopTictactoe } from './games/tictactoe.js';
import { stopLove2048 } from './games/love2048.js';
import { stopCatcher } from './games/catcher.js';
import { stopBubble } from './games/bubble.js';
import { stopSlime } from './games/slime.js';
import { stopChimes } from './games/chimes.js';
import { stopKitty } from './games/kitty.js';
import { stopGarden } from './games/garden.js';

export function showScreen(id) {
    // Stop whatever was running before we leave it
    if (state.currentScreen === 'hug' && id !== 'hug') stopHugHearts();
    if (state.currentScreen === 'game' && id !== 'game') stopFlappy();
    if (state.currentScreen === 'snake' && id !== 'snake') stopSnake();
    if (state.currentScreen === 'tictactoe' && id !== 'tictactoe') stopTictactoe();
    if (state.currentScreen === 'love2048' && id !== 'love2048') stopLove2048();
    if (state.currentScreen === 'catcher' && id !== 'catcher') stopCatcher();
    if (state.currentScreen === 'bubble' && id !== 'bubble') stopBubble();
    if (state.currentScreen === 'slime' && id !== 'slime') stopSlime();
    if (state.currentScreen === 'chimes' && id !== 'chimes') stopChimes();
    if (state.currentScreen === 'kitty' && id !== 'kitty') stopKitty();
    if (state.currentScreen === 'garden' && id !== 'garden') stopGarden();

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
        tictactoe: $('screen-tictactoe'),
        love2048: $('screen-love2048'),
        catcher: $('screen-catcher'),
        bubble: $('screen-bubble'),
        slime: $('screen-slime'),
        chimes: $('screen-chimes'),
        kitty: $('screen-kitty'),
        garden: $('screen-garden'),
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
        tictactoe: 'var(--cream)',
        love2048: 'var(--cream)',
        catcher: 'var(--cream)',
        bubble: 'var(--cream)',
        slime: 'var(--cream)',
        chimes: 'var(--cream)',
        kitty: 'var(--cream)',
        garden: 'var(--cream)',
        quiet: 'var(--cream)',
    };
    $('app').style.background = bgMap[id] || 'var(--cream)';
}
