import { $, initPolyfills } from './utils.js';
import { vibrate } from './lib/ui.js';
import { state } from './state.js';
import { showScreen } from './navigation.js';
import { setupHome } from './features/home.js';
import { setupTheme } from './features/theme.js';
import { setupFireflies } from './features/fireflies.js';
import { setupRoom } from './features/room.js';
import { setupDailyNote } from './features/dailyNote.js';
import { setupReasons } from './features/reasons.js';
import { setupOpenWhen } from './features/openWhen.js';
import { setupCoupons } from './features/coupons.js';
import { setupMood } from './features/mood.js';
import { setupReminder } from './features/reminder.js';
import { setupMusic } from './features/music.js';
import { setupKiss } from './features/kiss.js';
import { setupNewspaper } from './features/newspaper.js';
import { setupMeet } from './features/meet.js';
import { setupSoftDay } from './features/softday.js';
import { setupCycle } from './features/cycle.js';
import { setupOwner } from './features/owner.js';
import { setupAtmosphere } from './features/ambience.js';
import { setupItinerary } from './features/itinerary.js';
import { startHugHearts, stopHugHearts } from './features/hug.js';
import { setupFlappy, resizeFlappy } from './games/flappy.js';
import { setupSnake, resizeSnake } from './games/snake.js';
import { setupTictactoe, resizeTictactoe } from './games/tictactoe.js';
import { setupLove2048, resizeLove2048 } from './games/love2048.js';
import { setupCatcher, resizeCatcher } from './games/catcher.js';
import { setupBubble, resizeBubble } from './games/bubble.js';
import { setupSlime, resizeSlime } from './games/slime.js';
import { setupChimes, resizeChimes } from './games/chimes.js';
import { setupKitty, resizeKitty } from './games/kitty.js';
import { setupGarden, resizeGarden } from './games/garden.js';
import { openGame } from './games/launch.js';

// 1. Initialize
initPolyfills();
setupTheme();
setupFireflies();
setupHome();
setupRoom();
setupDailyNote();
setupReasons();
setupOpenWhen();
setupCoupons();
setupMood();
setupReminder();
setupMusic();
setupKiss();
setupNewspaper();
setupMeet();
setupSoftDay();
setupCycle();
setupOwner();
setupAtmosphere();
setupItinerary();
setupFlappy();
setupSnake();
setupTictactoe();
setupLove2048();
setupCatcher();
setupBubble();
setupSlime();
setupChimes();
setupKitty();
setupGarden();

// 2. Global listeners

// Resize the active game canvas
let resizeTimeout;
window.addEventListener('resize', function() {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        if (state.currentScreen === 'game') resizeFlappy();
        if (state.currentScreen === 'snake') resizeSnake();
        if (state.currentScreen === 'catcher') resizeCatcher();
        if (state.currentScreen === 'slime') resizeSlime();
        if (state.currentScreen === 'chimes') resizeChimes();
        if (state.currentScreen === 'kitty') resizeKitty();
        if (state.currentScreen === 'garden') resizeGarden();
    }, 200);
});

// Prevent rubber-band scrolling on mobile, but allow every scrollable area
// (screens, sheets/modals, form fields and the game canvases).
document.addEventListener('touchmove', function(e) {
    const target = e.target;
    if (target && target.closest && target.closest('.scrollable, .sheet, .sheet-body, textarea, input, select, .game-screen')) return;
    e.preventDefault();
}, { passive: false });

// Little heart burst wherever you tap (from the original site)
document.addEventListener('click', function(e) {
    if (e.target.closest('button, canvas, .game-overlay')) return;

    const heart = document.createElement('div');
    heart.className = 'tap-heart';
    heart.textContent = '♡';
    heart.style.left = (e.clientX - 10) + 'px';
    heart.style.top = (e.clientY - 15) + 'px';
    document.body.appendChild(heart);

    requestAnimationFrame(() => heart.classList.add('go'));
    setTimeout(() => heart.remove(), 1000);
});

// gentle tick on every back button
document.addEventListener('click', function(e) {
    if (e.target.closest && e.target.closest('.back-btn')) vibrate(5);
});

// Keyboard support for the deal checkbox
$('deal-check').addEventListener('keydown', function(e) {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.click();
    }
});

// 3. Navigation bindings

// Home
$('btn-open-itinerary').addEventListener('click', () => {
    showScreen('itinerary');
    vibrate(8);
});

// Virtual hug
$('btn-hug').addEventListener('click', () => {
    showScreen('hug');
    $('hug-message').innerHTML = 'okay you can leave the hug now<br />: )';
    $('hug-ok-btn').textContent = 'okay okay ♡';
    startHugHearts();
    vibrate(12);
});
$('hug-back-btn').addEventListener('click', () => { stopHugHearts(); showScreen('home'); });
$('hug-ok-btn').addEventListener('click', () => { stopHugHearts(); showScreen('home'); });

// Checklist back
$('itinerary-back-btn').addEventListener('click', () => showScreen('home'));

// Games
[
    ['btn-game', 'game'],
    ['btn-snake', 'snake'],
    ['btn-tictactoe', 'tictactoe'],
    ['btn-love2048', 'love2048'],
    ['btn-catcher', 'catcher'],
    ['btn-bubble', 'bubble'],
    ['btn-slime', 'slime'],
    ['btn-chimes', 'chimes'],
    ['btn-kitty', 'kitty'],
    ['btn-garden', 'garden'],
].forEach(([buttonId, gameId]) => {
    $(buttonId)?.addEventListener('click', () => openGame(gameId));
});

// Quiet room
$('btn-quiet').addEventListener('click', () => { vibrate(8); showScreen('quiet'); });
$('quiet-ok-btn').addEventListener('click', () => { vibrate(6); showScreen('home'); });
$('quiet-back-btn').addEventListener('click', () => showScreen('home'));

// 4. Start the app
const startScreen = new URLSearchParams(location.search).get('owner') === '1' ? 'owner' : 'home';
showScreen(startScreen);
console.log('♡ warm corner — made with love for Khushi');

setTimeout(() => {
    resizeFlappy();
    resizeSnake();
    resizeCatcher();
    resizeTictactoe();
    resizeLove2048();
    resizeBubble();
    resizeSlime();
    resizeChimes();
    resizeKitty();
    resizeGarden();
}, 50);

// No service worker anymore: clear any old registration/cache so updates are
// never trapped behind a stale worker.
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations()
        .then((registrations) => registrations.forEach((registration) => registration.unregister()))
        .catch(() => {});
}
if ('caches' in window) {
    caches.keys()
        .then((keys) => keys.forEach((key) => caches.delete(key)))
        .catch(() => {});
}
