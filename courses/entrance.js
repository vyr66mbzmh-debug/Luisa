'use strict';

let stopLogo;
let logoComplete = false;

function releaseLogo() {
  stopLogo?.();
  stopLogo = null;
}

function mountEntrance() {
  main.replaceChildren(document.getElementById('entrance-template').content.cloneNode(true));
  const aLevel = main.querySelector('.quadrants a[href="teaching-chapters.html"]');
  if (aLevel && window.LUISA_RESUME?.aLevelUrl) {
    const destination = window.LUISA_RESUME.aLevelUrl();
    if (destination) aLevel.href = destination; else aLevel.hidden = true;
  }
  const footer = mountFooterTracers(main);
  const stopFormation = mountLogo(main.querySelector('.banner-frame'),
    logoComplete, () => { logoComplete = true; }, footer.paint);
  stopLogo = () => { stopFormation(); footer.stop(); };
}
