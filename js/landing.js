// Burger menu toggle for the public landing pages.
// Sets aria-expanded so screen readers know whether the menu is open.
(function () {
  var burger = document.getElementById('burger');
  var menu = document.getElementById('mobileNav');
  if (!burger || !menu) return;
  burger.addEventListener('click', function () {
    var open = burger.getAttribute('aria-expanded') === 'true';
    burger.setAttribute('aria-expanded', open ? 'false' : 'true');
    burger.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
    menu.hidden = open;
  });
})();