/* Paths to the Crown - jeu d'icônes dessinées (style médiéval), pour remplacer les émojis.
   FOF.ic('nom', taille) renvoie un SVG inline qui prend la couleur du texte (currentColor). */
(function (FOF) {
  'use strict';
  var P = {
    // déplacement : empreinte de botte
    move: '<path d="M9 3.5c2.2 0 3.4 1.2 3.4 3.2 0 1.7-.6 3-.6 4.3 0 1 .5 1.6.5 2.6 0 1.4-1.2 2.3-3.1 2.3S6 15 6 13.5c0-1.2.5-1.8.5-2.8C6.5 9.4 5.8 8.2 5.8 6.6 5.8 4.7 6.9 3.5 9 3.5Z"/><path d="M6.6 17.2c1.7.7 3.4.7 5.1 0 .5.7.8 1.4.8 2.1 0 1.4-1.3 2.2-3.3 2.2S5.8 20.7 5.8 19.3c0-.7.3-1.4.8-2.1Z"/><path d="M16.5 8.2c1.3 0 2 .8 2 2 0 .9-.4 1.6-.4 2.3 0 .6.3.9.3 1.5 0 .9-.7 1.4-1.9 1.4s-1.9-.5-1.9-1.4c0-.6.3-.9.3-1.5 0-.7-.4-1.4-.4-2.3 0-1.2.7-2 2-2Z"/><path d="M15 16.7c1 .4 2 .4 3 0 .3.4.5.9.5 1.3 0 .9-.8 1.4-2 1.4s-2-.5-2-1.4c0-.4.2-.9.5-1.3Z"/>',
    // conquête : bannière plantée
    banner: '<path d="M6 2.2v19.6" stroke="currentColor" stroke-width="1.9" fill="none" stroke-linecap="round"/><path d="M7.4 3.4c3-1.5 5.4.9 8.3-.4l1.6-.7v8.9l-1.9.8c-2.7 1.1-5-1-7.6.3-.2.1-.4.1-.4.1Z"/><path d="M4.2 21.6h4.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none"/>',
    // attaque : épées croisées
    swords: '<path d="m3.2 3.1 2.4-.1 9.2 9.4-2.3 2.3L3.2 5.5Z"/><path d="m20.8 3.1-2.4-.1-9.2 9.4 2.3 2.3 9.3-9.2Z"/><path d="M4.4 16.1 7 13.5l3.1 3-2.6 2.6a1.2 1.2 0 0 1-1.7 0l-1.4-1.4a1.2 1.2 0 0 1 0-1.6Z"/><path d="m19.6 16.1-2.6-2.6-3.1 3 2.6 2.6c.5.5 1.2.5 1.7 0l1.4-1.4c.5-.4.5-1.1 0-1.6Z"/>',
    // fermer : croix
    close: '<path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
    shield: '<path d="M12 2.4 20.4 5v6.4c0 4.6-3.3 8.4-8.4 10.2C6.9 19.8 3.6 16 3.6 11.4V5Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 6.2 17 8v3.4c0 2.9-2 5.3-5 6.6-3-1.3-5-3.7-5-6.6V8Z"/>',
    crown: '<path d="M3 17.6h18l1.1-11-5.2 3.9L12 3.2 7.1 10.5 1.9 6.6Z"/><path d="M3.4 19.6h17.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
    castle: '<path d="M2.6 21.4V8.2h2.8V5.4h2.8v2.8h2.4V5.4h2.8v2.8h2.4V5.4h2.8v2.8h2.8v13.2Z"/><path d="M9.6 21.4v-5.2a2.4 2.4 0 0 1 4.8 0v5.2Z" fill="#1c1b1f"/>',
    hammer: '<path d="m13.6 7.4 3-3 1.2 1.2 2.6-2.6-4-4-2.6 2.6 1.2 1.2-3 3Z" transform="translate(0 2)"/><path d="m11.2 10.6 2.2 2.2-7.6 7.6a1.6 1.6 0 0 1-2.2-2.2Z"/><path d="M9.6 6.6 15 12l-2 2-5.4-5.4Z"/>',
    scroll: '<path d="M5.4 3.2h11.2c1.1 0 2 .9 2 2v13.6c0 1.1-.9 2-2 2H5.4c-1.1 0-2-.9-2-2V5.2c0-1.1.9-2 2-2Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 7.4h8M7 11h8M7 14.6h5.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/><path d="M18.6 6.4h2a1.8 1.8 0 0 1 0 3.6h-2Z"/>',
    book: '<path d="M3.4 4.2c2.6-1.4 5.4-1.4 8.6.6v15c-3.2-2-6-2-8.6-.6Z"/><path d="M20.6 4.2c-2.6-1.4-5.4-1.4-8.6.6v15c3.2-2 6-2 8.6-.6Z" opacity=".75"/>',
    cards: '<rect x="3" y="6.2" width="11" height="14.4" rx="1.6" transform="rotate(-9 8.5 13.4)"/><rect x="10.4" y="4.4" width="11" height="14.4" rx="1.6" transform="rotate(9 15.9 11.6)" opacity=".8"/>',
    coins: '<ellipse cx="12" cy="6.4" rx="8" ry="3.4"/><path d="M4 9.6c0 1.9 3.6 3.4 8 3.4s8-1.5 8-3.4v3.2c0 1.9-3.6 3.4-8 3.4s-8-1.5-8-3.4Z"/><path d="M4 15.4c0 1.9 3.6 3.4 8 3.4s8-1.5 8-3.4v2.8c0 1.9-3.6 3.4-8 3.4s-8-1.5-8-3.4Z" opacity=".8"/>',
    // diplomatie : deux mains qui se serrent
    branch: '<path fill-rule="evenodd" d="M0.4 16.6C0.4 12.9 0.4 12.9 1 13C1.5 13.2 1.5 13.2 2.1 12.6C3.4 11.1 5.6 11.3 6.3 13C6.4 13.1 6.6 13.4 6.9 13.5C7.1 13.6 7.4 13.9 7.7 14.3C7.9 14.6 8.1 14.9 8.1 14.9C8.4 14.9 9.1 15.7 9.4 16.1C9.5 16.4 9.7 16.6 9.7 16.6C10.3 16.6 11.1 17.8 11.1 18.6C11 19.6 12.3 20.3 12.9 19.7C13.4 19.1 13.3 18.8 12.4 17.8C11.7 16.9 11.5 16.6 11.7 16.6C11.8 16.6 12.3 17.1 12.9 17.6C14 18.8 14.5 18.9 15 18.4C15.5 17.8 15.4 17.4 14.4 16.4C13.5 15.4 13.3 15.1 13.6 15.1C13.6 15.1 14.2 15.6 14.8 16.2C16 17.3 16.3 17.5 16.8 17.1C17.6 16.6 17.5 16.2 16.3 15C15.5 14.1 15.2 13.5 15.7 13.8C15.8 13.9 16 14 16.2 14.2C17.6 15.8 19 16 19 14.6C19 14.2 14.4 9.4 13.7 9.2C13.3 9.1 13.2 9.1 11.3 9.9C8.8 11 7.3 10.5 7.1 8.5C6.9 7.2 7.5 6.5 9.9 5.2C11.2 4.5 11.2 4.4 10.4 4C9.3 3.5 8.1 3.8 5.6 5.2C3.7 6.3 0.4 5.7 0.4 4.3C0.4 3.7 0.4 3.7 7.6 3.7C14.8 3.7 14.8 3.7 13.8 4.2C8.2 7.2 7.3 8 8.5 9.1C9.1 9.7 9.5 9.6 11.6 8.5C14.4 7 14 6.9 17.8 10.6C19.7 12.5 20.2 13 20.6 13C21 13.1 23.2 12.8 23.5 12.7C23.6 12.6 23.6 14.3 23.6 16.5C23.6 20.3 23.6 20.3 16 20.3C8.5 20.3 8.5 20.3 9 20.1C10.3 19.4 10.1 17.6 8.7 17.6C8.3 17.6 8.3 17.5 8.3 17.1C8.3 16.5 7.9 16 7.5 16C7 16 6.8 15.9 6.8 15.5C6.8 14.9 6.2 14.3 5.5 14.3C5.3 14.3 5.2 14.2 5.2 13.8C5.1 12.9 4.2 12.5 3.4 13C2.1 13.9 2.2 15.7 3.6 15.5C4.1 15.4 4.1 15.4 4.1 16C4 16.8 4.3 17.1 5.1 17C5.7 16.9 5.7 17 5.7 17.2C5.3 18.2 5.7 18.7 6.7 18.6C7.3 18.5 7.3 18.5 7.2 18.7C6.9 19.5 7.1 20 7.6 20.2C7.7 20.3 6.4 20.3 4.1 20.3C0.4 20.3 0.4 20.3 0.4 16.6ZM17.9 5.4C17.2 4.8 16.5 4.2 16.2 4C15.7 3.7 15.7 3.7 19.7 3.7C23.6 3.7 23.6 3.7 23.6 4.7C23.6 5.3 23.6 5.7 23.6 5.7C23.6 5.7 22.8 5.9 21.9 6.1C19.4 6.6 19.4 6.6 17.9 5.4Z"/>',
    // pacte rompu : bouclier fendu
    broken: '<path d="M12 2.4 20.4 5v6.4c0 4.6-3.3 8.4-8.4 10.2C6.9 19.8 3.6 16 3.6 11.4V5Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m12 4.6-1.6 5.2 2.6 1.6-2.4 5.6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    flame: '<path d="M12 2.2c3.6 3.6 6.8 6 6.8 10.4A6.8 6.8 0 0 1 12 21.8a6.8 6.8 0 0 1-6.8-9.2c.7 1.2 1.6 2 2.8 2.2-.4-4 2-6.6 4-12.6Z"/>',
    skull: '<path d="M12 2.4c5 0 8.4 3.3 8.4 7.9 0 2.8-1.2 4.4-2.6 5.5-.7.6-.9 1-.9 2v1.4c0 1.4-1 2.4-2.5 2.4h-4.8c-1.5 0-2.5-1-2.5-2.4v-1.4c0-1-.2-1.4-.9-2-1.4-1.1-2.6-2.7-2.6-5.5 0-4.6 3.4-7.9 8.4-7.9Z"/><circle cx="8.8" cy="11" r="2.1" fill="#16151a"/><circle cx="15.2" cy="11" r="2.1" fill="#16151a"/>',
    warn: '<path d="M12 2.8 22.4 21H1.6Z"/><path d="M12 9.2v5.6M12 17.4v1.4" stroke="#16151a" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    star: '<path d="m12 2.4 2.7 6.3 6.8.6-5.2 4.5 1.6 6.6L12 16.9 6.1 20.4l1.6-6.6-5.2-4.5 6.8-.6Z"/>',
    dice: '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="3.4" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="8.2" cy="8.2" r="1.8"/><circle cx="15.8" cy="8.2" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="8.2" cy="15.8" r="1.8"/><circle cx="15.8" cy="15.8" r="1.8"/>',
    market: '<path d="M2.6 6.4h3l2.2 9.4h9.8l2-7H6.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19.4" r="1.8"/><circle cx="16.6" cy="19.4" r="1.8"/>',
    chat: '<path d="M4 3.4h16a2 2 0 0 1 2 2v9.2a2 2 0 0 1-2 2H9.4l-5 4.2v-4.2H4a2 2 0 0 1-2-2V5.4a2 2 0 0 1 2-2Z"/>',
    bug: '<path d="M12 5.2a4.4 4.4 0 0 1 4.4 4.4v3.6a4.4 4.4 0 0 1-8.8 0V9.6A4.4 4.4 0 0 1 12 5.2Z"/><path d="M9 5.4 7.4 3.2M15 5.4l1.6-2.2M7.6 9.6H3.4M16.4 9.6h4.2M7.6 13.4H3.8M16.4 13.4h3.8M8.4 17l-2.8 2.6M15.6 17l2.8 2.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
    spark: '<path d="m12 2.6 1.9 5.9 5.9 1.9-5.9 1.9L12 18.2l-1.9-5.9-5.9-1.9 5.9-1.9Z"/><path d="m19 15.4.9 2.5 2.5.9-2.5.9-.9 2.5-.9-2.5-2.5-.9 2.5-.9Z" opacity=".8"/>',
    note: '<path d="M9 17.4V5.6l10-2.2v11.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><ellipse cx="6.4" cy="17.8" rx="3.4" ry="2.8"/><ellipse cx="16.4" cy="15.2" rx="3.4" ry="2.8"/>',
    mute: '<path d="M4 9h3.6L12 5v14l-4.4-4H4Z"/><path d="m15.4 9.4 5.2 5.2M20.6 9.4l-5.2 5.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
    bell: '<path d="M12 2.6c3.4 0 5.6 2.4 5.6 5.8 0 4.4 1.2 5.6 2.4 7.2H4c1.2-1.6 2.4-2.8 2.4-7.2 0-3.4 2.2-5.8 5.6-5.8Z"/><path d="M9.6 18.2h4.8a2.4 2.4 0 0 1-4.8 0Z"/>',
    bellOff: '<path d="M12 2.6c3.4 0 5.6 2.4 5.6 5.8 0 4.4 1.2 5.6 2.4 7.2H4c1.2-1.6 2.4-2.8 2.4-7.2 0-3.4 2.2-5.8 5.6-5.8Z" opacity=".45"/><path d="M9.6 18.2h4.8a2.4 2.4 0 0 1-4.8 0Z" opacity=".45"/><path d="M3.4 3.4 20.6 20.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    // chausse-trape (mini-jeu) : quatre pointes de fer vues de dessus
    trap: '<path d="M12 1.8 13.6 9.6 12 11.2 10.4 9.6Z"/><path d="M22.2 12 14.4 13.6 12.8 12 14.4 10.4Z"/><path d="M12 22.2 10.4 14.4 12 12.8 13.6 14.4Z"/><path d="M1.8 12 9.6 10.4 11.2 12 9.6 13.6Z"/><circle cx="12" cy="12" r="2.6"/>',
    // habillage : écu mi-parti
    theme: '<path d="M12 2.4 20 5v6.4c0 5-3.4 8.7-8 10.2-4.6-1.5-8-5.2-8-10.2V5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 2.4V21.6c-4.6-1.5-8-5.2-8-10.2V5Z"/>',
    // mini-jeux : onglets et enseignes des cartes (couleurs latines : coupes, deniers, épées, bâtons)
    moulin: '<g fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="18" height="18"/><rect x="7" y="7" width="10" height="10"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/></g><circle cx="3" cy="3" r="2"/><circle cx="12" cy="7" r="2"/><circle cx="21" cy="21" r="2"/>',
    blason: '<path d="M4 3.2h16v8.2c0 5-3.6 8.4-8 10.2-4.4-1.8-8-5.2-8-10.2Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M8 7h3v3H8zM13 10h3v3h-3zM8 13h3v3H8z"/>',
    taquin: '<rect x="3" y="3" width="8" height="8" rx="1.3"/><rect x="13" y="3" width="8" height="8" rx="1.3"/><rect x="3" y="13" width="8" height="8" rx="1.3"/><rect x="13.8" y="13.8" width="6.4" height="6.4" rx="1.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 1.6"/>',
    reussite: '<rect x="3" y="5" width="11" height="15" rx="1.8" transform="rotate(-12 8.5 12.5)" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="9.5" y="4" width="11" height="15" rx="1.8" transform="rotate(8 15 11.5)"/>',
    coupe: '<path d="M5.5 3.5h13c0 5-2.4 8.2-5.2 9.1V17h3.2v3.5H7.5V17h3.2v-4.4C7.9 11.7 5.5 8.5 5.5 3.5Z"/>',
    denier: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4.4"/>',
    epee: '<path d="M12 1.5 14 5v11h-4V5Z"/><path d="M6.5 15.6h11v2.2h-11z"/><path d="M11 17.8h2v3.2h-2z"/><circle cx="12" cy="22" r="1.4"/>',
    baton: '<path d="M9.6 2.6c1.7-.5 3.4.4 3.9 2.1l4.7 15.2c.3 1-.3 2-1.3 2.3s-2-.3-2.3-1.3L9.9 5.8c-.5-1.2-1.4-1.4-.3-3.2Z"/><circle cx="8.4" cy="8.6" r="1.6"/><circle cx="16.3" cy="9.4" r="1.4"/>',
    // pause : deux barres
    pause: '<rect x="5.6" y="4.2" width="4.4" height="15.6" rx="1.2"/><rect x="14" y="4.2" width="4.4" height="15.6" rx="1.2"/>',
    // reprise : triangle
    play: '<path d="M7 4.4v15.2c0 .8.9 1.3 1.6.9l11.6-7.6c.6-.4.6-1.3 0-1.7L8.6 3.5C7.9 3.1 7 3.6 7 4.4Z"/>',
    skip: '<path d="M4.4 4.6 14 12l-9.6 7.4Z"/><path d="M15.6 4.6h3.8v14.8h-3.8Z"/>',
    // humain / ordinateur
    person: '<circle cx="12" cy="7.4" r="4"/><path d="M3.6 21.4c0-4.4 3.8-7.2 8.4-7.2s8.4 2.8 8.4 7.2Z"/>',
    helm: '<path d="M12 2.6c4.6 0 7.6 3 7.6 7.6v3.4c0 4.4-3 7.8-7.6 7.8s-7.6-3.4-7.6-7.8V10.2C4.4 5.6 7.4 2.6 12 2.6Z"/><path d="M4.6 10.8h14.8M11 10.8v9.6" stroke="#16151a" stroke-width="1.9" fill="none"/><path d="M13.2 10.8v9.6" stroke="#16151a" stroke-width="1.9" fill="none"/>',
    // aménagements / autres
    tent: '<path d="M12 3 22 20.4H2Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 8.6 16.6 20.4H7.4Z"/>',
    gear: '<path d="M12 8.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Zm9.2 5.2-2.1-.4a7.4 7.4 0 0 0-.7-1.7l1.2-1.8-2.3-2.3-1.8 1.2c-.5-.3-1.1-.6-1.7-.7l-.4-2.1h-3.2l-.4 2.1c-.6.1-1.2.4-1.7.7L6.3 7.4 4 9.7l1.2 1.8c-.3.5-.6 1.1-.7 1.7l-2.1.4v3.2l2.1.4c.1.6.4 1.2.7 1.7L4 20.7l2.3 2.3 1.8-1.2c.5.3 1.1.6 1.7.7l.4 2.1h3.2l.4-2.1c.6-.1 1.2-.4 1.7-.7l1.8 1.2 2.3-2.3-1.2-1.8c.3-.5.6-1.1.7-1.7l2.1-.4Z" transform="translate(0 -2.4) scale(1)"/>',
    lock: '<path d="M4.6 10.6h14.8v10.6H4.6Z"/><path d="M7.8 10.6V7.4a4.2 4.2 0 0 1 8.4 0v3.2" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    eye: '<path d="M12 4.6c5.2 0 9.2 3.4 10.6 7.4-1.4 4-5.4 7.4-10.6 7.4S2.8 16 1.4 12C2.8 8 6.8 4.6 12 4.6Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3.4"/>',
    check: '<path d="m4.6 12.6 4.8 4.8 10-11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    // v1.9.28 : menu de l'en-tête sur téléphone
    menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    help: '<circle cx="12" cy="12" r="9.4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M9.3 9.2c.2-1.6 1.3-2.6 2.9-2.6 1.7 0 2.9 1 2.9 2.5 0 1.3-.7 1.9-1.8 2.6-.9.6-1.2 1-1.2 2v.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="17.4" r="1.3"/>',
    flag: '<path d="M5.2 2.4v19.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M6.6 3.6c3.2-1.6 5.8 1 8.8-.4l2-.9v9.4l-2.2.9c-2.8 1.2-5.2-1.2-8.2.2-.2.1-.4.1-.4.1Z" fill="#f4f1e6" stroke="currentColor" stroke-width="1.2"/>',
    hourglass: '<path d="M6.4 2.6h11.2M6.4 21.4h11.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M7.4 2.6c0 4.2 4.6 5.6 4.6 9.4 0 3.8-4.6 5.2-4.6 9.4M16.6 2.6c0 4.2-4.6 5.6-4.6 9.4 0 3.8 4.6 5.2 4.6 9.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9.2 18.6c.6-2 2-2.6 2.8-2.6s2.2.6 2.8 2.6Z"/>',
    restart: '<path d="M12 4.4a7.6 7.6 0 1 0 7.3 5.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M12 1.4v6.2l5-3.1Z"/>',
    arrow: '<path d="M3.6 12h15.2M13 6.2 19.4 12 13 17.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  // Icônes au pinceau (icones-peintes.js). Chaque dessin n'est écrit qu'une fois dans la page, puis réutilisé.
  // Sous 34 px : version simplifiée ; au-dessus : grande version aux bords effilochés.
  var Q = FOF.PEINTES, planche = null, faits = {};
  function symbole(d, g) {
    var id = 'ip-' + d + (g ? '-g' : ''); if (faits[id]) return id;
    if (!planche) { planche = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); planche.setAttribute('aria-hidden', 'true'); planche.setAttribute('class', 'ic-planche'); (document.body || document.documentElement).appendChild(planche); }
    var t = Q.dessins[d][g ? 1 : 0], y = document.createElementNS('http://www.w3.org/2000/svg', 'symbol'); y.id = id; y.setAttribute('viewBox', '0 0 100 100');
    t.forEach(function (l, k) { l.forEach(function (c) { var e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', c); e.setAttribute('fill-rule', 'evenodd'); if (k) e.setAttribute('class', 'ic-accent'); y.appendChild(e); }); });
    planche.appendChild(y); return faits[id] = id;
  }
  FOF.ic = function (name, size, cls, titre) {
    var s = size || 18, d = Q && Q.noms[name];
    if (d) return '<svg class="ic peinte' + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" width="' + s + '" height="' + s + '"' + (titre ? ' role="img" aria-label="' + titre + '"' : ' aria-hidden="true"') + ' focusable="false" fill="currentColor"><use href="#' + symbole(d, s >= 34 && Q.dessins[d].length > 1) + '"/></svg>';
    d = P[name]; if (!d) return '';
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true" focusable="false" fill="currentColor">' + d + '</svg>';
  };
  FOF.hasIcon = function (n) { return !!P[n]; };
})(window.FOF = window.FOF || {});
/* remplit les <span data-ic="nom"> et boutons [data-ic] du HTML statique */
(function (FOF) {
  function fill(root) {
    (root || document).querySelectorAll('[data-ic]').forEach(function (el) {
      var n = el.dataset.ic; if (!n || el.dataset.icDone === '1') return;
      el.insertAdjacentHTML('afterbegin', FOF.ic(n, +(el.dataset.icSize || 17)));
      el.dataset.icDone = '1';
    });
  }
  FOF.fillIcons = fill;
  document.addEventListener('DOMContentLoaded', function () { fill(document); });
})(window.FOF = window.FOF || {});
