(function () {
  if (typeof window === 'undefined' || window.__orbitPwaCapture) {
    return;
  }

  function findManifestLink() {
    try {
      var el = document.querySelector('link[rel~="manifest"]');
      if (!el) return null;
      return {
        rel: el.rel,
        attrHref: el.getAttribute('href'),
        href: el.href,
      };
    } catch {
      return null;
    }
  }

  var state = {
    promptEvent: null,
    capturedAtMs: null,
    appInstalled: false,
    installedAtMs: null,
    listenerAttachedAtMs: Math.round(performance.now()),
    baseURIAtHead: document.baseURI,
    manifestBeforeAngular: findManifestLink(),
    headMutations: [],
    onPrompt: null,
    onInstalled: null,
  };
  window.__orbitPwaCapture = state;

  try {
    if (typeof MutationObserver !== 'undefined' && document.head) {
      var obs = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          var m = mutations[i];
          if (state.headMutations.length >= 20) break;
          if (m.type === 'childList' && m.removedNodes.length > 0) {
            for (var j = 0; j < m.removedNodes.length; j++) {
              var n = m.removedNodes[j];
              if (n.nodeName === 'LINK') {
                state.headMutations.push({
                  atMs: Math.round(performance.now()),
                  type: 'link-removed',
                  rel: n.rel || '',
                  href: n.getAttribute ? n.getAttribute('href') : null,
                });
              }
            }
          }
        }
      });
      obs.observe(document.head, { childList: true, subtree: true, attributes: true });
    }
  } catch {
    // Non-blocking observer
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    state.promptEvent = event;
    state.capturedAtMs = Math.round(performance.now());
    if (typeof state.onPrompt === 'function') {
      state.onPrompt(event);
    }
  });

  window.addEventListener('appinstalled', function () {
    state.promptEvent = null;
    state.appInstalled = true;
    state.installedAtMs = Math.round(performance.now());
    if (typeof state.onInstalled === 'function') {
      state.onInstalled();
    }
  });
})();
