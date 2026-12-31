// Only the public site identifier from Web Analytics belongs here.
(() => {
  const siteId = "52c3bf8145274c79ad35412d83fc0b8f";
  if (!/^[a-f0-9]{32}$/i.test(siteId)) return;
  const base = "/correntinotrucho/";
  if (location.origin !== "https://brunowsus.github.io" ||
      !["", "en/", "pt/"].some(route => location.pathname === base + route) || location.search ||
      navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;
  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.referrerPolicy = "no-referrer";
  script.dataset.cfBeacon = JSON.stringify({token: siteId, spa: false});
  document.head.append(script);
})();
