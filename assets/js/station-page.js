(function () {
  'use strict';

  var menuBtn = document.querySelector('.mgi-menu-btn');
  var mobileDrawer = document.getElementById('mgi-mobile-nav');
  if (menuBtn && mobileDrawer && !menuBtn.dataset.menuBound) {
    menuBtn.dataset.menuBound = '1';
    menuBtn.addEventListener('click', function () {
      var isOpen = mobileDrawer.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  var filterChips = Array.prototype.slice.call(document.querySelectorAll('.st-route-bar .mgi-tab[data-filter]'));
  var routeCards = Array.prototype.slice.call(document.querySelectorAll('#popular-routes-grid .pr-card'));
  var searchInput = document.getElementById('popular-route-filter-input');
  var emptyNote = document.getElementById('popular-routes-empty');
  var activeCorridor = 'all';

  function applyRouteFilters() {
    if (!routeCards.length) return;
    var query = (searchInput ? searchInput.value : '').toLowerCase().trim();
    var visibleCount = 0;

    routeCards.forEach(function (card) {
      var corridor = card.getAttribute('data-corridor') || '';
      var text = card.textContent.toLowerCase();
      var matchesCorridor = activeCorridor === 'all' || corridor.split(' ').indexOf(activeCorridor) !== -1;
      var matchesSearch = !query || text.indexOf(query) !== -1;
      var show = matchesCorridor && matchesSearch;
      card.hidden = !show;
      if (show) visibleCount += 1;
    });

    if (emptyNote) {
      emptyNote.hidden = visibleCount > 0;
    }
  }

  filterChips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      filterChips.forEach(function (c) {
        c.classList.remove('is-active');
        c.setAttribute('aria-selected', 'false');
      });
      this.classList.add('is-active');
      this.setAttribute('aria-selected', 'true');
      activeCorridor = this.getAttribute('data-filter') || 'all';
      applyRouteFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', applyRouteFilters);
  }
})();
