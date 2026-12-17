// One list of every mini game + a helper that opens it.
import { showScreen } from '../navigation.js';
import { vibrate } from '../lib/ui.js';
import { startFlappy } from './flappy.js';
import { startSnake } from './snake.js';
import { startTictactoe } from './tictactoe.js';
import { startLove2048 } from './love2048.js';
import { startCatcher } from './catcher.js';
import { startBubble } from './bubble.js';
import { startSlime } from './slime.js';
import { startChimes } from './chimes.js';
import { startKitty } from './kitty.js';
import { startGarden } from './garden.js';

export const GAMES = [
    { id: 'game', label: 'flappy heart', emoji: '🎮', start: startFlappy },
    { id: 'snake', label: 'love snake', emoji: '🐍', start: startSnake },
    { id: 'tictactoe', label: 'hugs & kisses', emoji: '💋', start: startTictactoe },
    { id: 'love2048', label: 'love 2048', emoji: '💞', start: startLove2048 },
    { id: 'catcher', label: 'catch my hearts', emoji: '💝', start: startCatcher },
    { id: 'bubble', label: 'bubble wrap', emoji: '💭', start: startBubble },
    { id: 'slime', label: 'squishy slime', emoji: '🍮', start: startSlime },
    { id: 'chimes', label: 'little chimes', emoji: '🎐', start: startChimes },
    { id: 'kitty', label: 'kitty cuddles', emoji: '🐱', start: startKitty },
    { id: 'garden', label: 'tiny garden', emoji: '🌷', start: startGarden },
];

export function openGame(id) {
    const game = GAMES.find((item) => item.id === id);
    if (!game) return;
    vibrate(8);
    showScreen(id);
    setTimeout(() => {
        if (document.querySelector('.screen.active')?.id === 'screen-' + id) game.start();
    }, 100);
}
