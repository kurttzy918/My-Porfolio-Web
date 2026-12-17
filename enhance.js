/* Scroll reveal: adds .ca-visible to .reveal elements as they enter the viewport */
(function () {
  var io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('ca-visible', 'show');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  }

  function watch(node) {
    if (node.classList.contains('ca-visible')) return;
    if (!io) { node.classList.add('ca-visible', 'show'); return; }
    io.observe(node);
  }

  function scan(root) {
    var found = [];
    if (root.matches && root.matches('.reveal')) found.push(root);
    if (root.querySelectorAll) {
      Array.prototype.forEach.call(root.querySelectorAll('.reveal'), function (n) { found.push(n); });
    }
    found.forEach(watch);
  }

  scan(document);

  /* Pick up elements added later (e.g. YouTube videos loaded by script) */
  new MutationObserver(function (mutations) {
    mutations.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) {
        if (n.nodeType === 1) scan(n);
      });
    });
  }).observe(document.body, { childList: true, subtree: true });
})();