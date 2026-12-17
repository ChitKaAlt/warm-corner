import { state } from '../state.js';
import { $ } from '../utils.js';
import { vibrate } from '../lib/ui.js';

export function setupItinerary() {
    const dealCheck = $('deal-check');
    const dealBox = $('deal-box');
    const dealDone = $('deal-done');

    dealCheck.addEventListener('click', function(e) {
        e.preventDefault();
        if (state.dealChecked) return;
        
        state.dealChecked = true;
        dealBox.textContent = '☑';
        dealBox.classList.add('checked');
        dealDone.style.display = 'block';
        
        vibrate(10);
    });
}