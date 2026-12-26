/* 직접 그린 아이콘 (단추용). GB.icon("sword", 28) → svg. 색은 글자색을 따라가요 */
GB.icon = (function () {
  var P = {
    magic: '<path d="M5 19L15 9M13.5 7.5l3 3"/><path fill="currentColor" d="M18.5 2l.9 2.6L22 5.5l-2.6.9-.9 2.6-.9-2.6L15 5.5l2.6-.9zM7 3l.7 1.8 1.8.7-1.8.7L7 8l-.7-1.8-1.8-.7 1.8-.7zM19 13l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>',
    card: '<rect x="2.500" y="4.500" width="19" height="15" rx="3" fill="currentColor" fill-opacity=".18"/><circle cx="8.500" cy="10" r="2.300"/><path d="M5 16.200c.8-2.600 6.200-2.600 7 0M15 9.500h3.500M15 14h3.500"/>',
    drum: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="1.6"/><g fill="currentColor"><circle cx="12" cy="6.2" r="1.9"/><circle cx="17" cy="9.1" r="1.9"/><circle cx="17" cy="14.9" r="1.9"/><circle cx="12" cy="17.8" r="1.9"/><circle cx="7" cy="14.9" r="1.9"/><circle cx="7" cy="9.1" r="1.9"/></g>',
    left: '<path d="M14.5 5l-7 7 7 7" stroke-width="3.4"/>',
    bag: '<path fill="currentColor" fill-opacity=".22" d="M5 9.500c0-2 1.400-3 3.400-3h7.200c2 0 3.400 1 3.400 3V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M9 6.500V5.200C9 3.900 10.300 3 12 3s3 .9 3 2.200v1.300M5 12.500h14M10 12.500v2.400h4v-2.400"/>',
    mapturn: '<path d="M12 6.4l6 3.8-6 3.8-6-3.8z"/><path d="M3.4 13.2c.6 3.4 4.200 5.600 8.600 5.600 3.400 0 6.300-1.300 7.700-3.400"/><path d="M20.600 19.200v-4.200h-4.200"/>',
    back: '<path d="M10 5l-6 6 6 6M4 11h10a6 6 0 0 1 6 6v2"/>',
    sword: '<path d="M20 3l-9.5 9.5M20 3l-1 5-7 7-3-3 7-7zM8 11l5 5M5.5 13.5l5 5M8 16l-4 4"/>',
    blunt: '<path fill="currentColor" fill-opacity=".25" d="M3 11h13a6.5 6.5 0 0 1-13 0z"/><path d="M16 12l6-3"/><path d="M7 7.5l1.5-3M12 7.5l1.5-3"/>',
    fire: '<path fill="currentColor" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z"/>',
    ice: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2L3.8 16.8M9.5 4L12 6.5 14.5 4M9.5 20l2.5-2.5 2.5 2.5"/>',
    shield: '<path fill="currentColor" fill-opacity=".25" d="M12 3l8 3v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6z"/>',
    guard: '<path fill="currentColor" fill-opacity=".25" d="M14 3.5l7 2.5v5c0 4.5-3 7-7 8.5-4-1.5-7-4-7-8.5V6z"/><path d="M3 9v4c0 3.5 2 6 5 7.5"/>',
    turn: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>',
    hand: '<path fill="currentColor" fill-opacity=".25" d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11V4a1.5 1.5 0 0 1 3 0v7V5.5a1.5 1.5 0 0 1 3 0V14c0 5-2.5 7.5-6 7.5S6.5 19.5 5 17l-2-3.5c-.7-1.6 1.3-2.6 2.3-1.3L8 15"/>',
    tag: '<path fill="currentColor" fill-opacity=".25" d="M3 12V4h8l10 10-7.5 7.5z"/><circle cx="7.5" cy="8" r="1.5"/>',
    door: '<path d="M6 21V4h10v17M3 21h18M13 12v1.5"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
    play: '<path fill="currentColor" d="M7 4.5l12 7.5-12 7.5z"/>',
    eye: '<path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
    look: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M10.5 7.5v6M7.5 10.5h6"/>',
    potion: '<path fill="currentColor" fill-opacity=".25" d="M9 3h6M10 3v5l-5 8.5A3.2 3.2 0 0 0 7.8 21h8.4a3.2 3.2 0 0 0 2.8-4.5L14 8V3"/>',
    pan: '<path fill="currentColor" fill-opacity=".25" d="M3 11h13a6.5 6.5 0 0 1-13 0z"/><path d="M16 11l6-3M7 7c0-1.5 1-1.5 1-3M11 7c0-1.5 1-1.5 1-3"/>',
    ship: '<path fill="currentColor" fill-opacity=".25" d="M3 14c2-5 8-9 18-11-1 10-6 16-11 18l-2-5z"/><circle cx="14" cy="10" r="2"/><path d="M5 17l-2 4 4-2"/>',
    horn: '<path fill="currentColor" fill-opacity=".25" d="M3 10v4h4l9 5V5l-9 5z"/><path d="M19 9.5a4 4 0 0 1 0 5M7 14l1.5 6h2.5"/>',
    heart: '<path fill="currentColor" fill-opacity=".25" d="M12 20C4 14.5 3 11 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5c0 2.5-1 6-9 11.5z"/>',
    star: '<path fill="currentColor" fill-opacity=".25" d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z"/>',
    rock: '<path fill="currentColor" fill-opacity=".25" d="M3 19l3-10 6-4 6 3 3 11z"/><path d="M12 5l-1 7 4 2"/>',
    leaf: '<path fill="currentColor" fill-opacity=".25" d="M5 19C4 9 10 4 20 4c0 10-5 16-15 15z"/><path d="M4 21C7 15 10 12 14 10"/>',
    flag: '<path d="M5 22V3M5 4h13l-3 4.5 3 4.5H5"/>',
    foot: '<path d="M4 12h14M12 5l7 7-7 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" stroke-width="3"/>',
    exit: '<path d="M10 4H4v16h6M9 12h11M16 8l4 4-4 4"/>',
    auto: '<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z" fill="currentColor"/>',
    market: '<path fill="currentColor" fill-opacity=".25" d="M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 12.5V20h14v-7.5"/>',
    gear: '<path fill="currentColor" stroke="none" d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Zm8.4 4.6.02-1.2-.02-1.2 2-1.6a.5.5 0 0 0 .12-.62l-1.9-3.3a.5.5 0 0 0-.6-.22l-2.4.96a7.7 7.7 0 0 0-2.06-1.2L15.2 2.4a.5.5 0 0 0-.5-.4h-3.8a.5.5 0 0 0-.5.4l-.36 2.52c-.74.3-1.43.7-2.06 1.2l-2.4-.96a.5.5 0 0 0-.6.22l-1.9 3.3a.5.5 0 0 0 .12.62l2 1.6L5.2 12l.02 1.2-2 1.6a.5.5 0 0 0-.12.62l1.9 3.3c.12.22.38.3.6.22l2.4-.96c.63.5 1.32.9 2.06 1.2l.36 2.52c.04.24.25.4.5.4h3.8c.25 0 .46-.16.5-.4l.36-2.52c.74-.3 1.43-.7 2.06-1.2l2.4.96c.22.08.48 0 .6-.22l1.9-3.3a.5.5 0 0 0-.12-.62l-2-1.6Z"/>',
  };
  return function (name, size) {
    var s = document.createElement("span"); s.className = "ic";
    s.innerHTML = '<svg viewBox="0 0 24 24" style="' + (size ? "width:calc(" + size + "px * var(--u));height:calc(" + size + "px * var(--u))" : "") + '" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' + (P[name] || P.star) + "</svg>";
    return s;
  };
})();
