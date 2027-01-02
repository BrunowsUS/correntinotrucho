(() => {
  const root = document.querySelector("#release");
  const { repository, package: file } = root.dataset;
  if (!/^[\w-]+\/[\w.-]+$/.test(repository) || /\/\.{1,2}$/.test(repository) || !/^[\w.-]+\.zip$/.test(file)) return;

  const reviewedPackages = new Map([
    ["v0.1.0-alpha.1", {
      zipHash: "fe21800a2cc341401b8d1035f1315983db65c0bedc317014a896cad07565beb7",
    }],
    ["v0.1.0-alpha.2", {
      zipHash: "bcdb3922c970f87dba810b57b207b2ee58d439fee43f4bd6acf3ce6762113482",
      installer: {
        name: "PYHARE-ALPHA-1.0.0-Setup-x64.exe",
        size: 312961785,
        hash: "18735dc34db6bd3f466552cda5fe8e4256cf7515b8e54914eb3cc404e20dea13",
      },
    }],
    ["v1.0.1", {
      zipHash: "d56d60db5039f383061b9d77f88e11dca3ff2b01804404a15bfc469f442c8052",
      installer: {
        name: "PYHARE-1.0.1-Setup-x64.exe",
        size: 191520286,
        hash: "32ecf3217860ec70949a7f794818d156bd9aff02ad4578aff965ea39367b8fda",
      },
    }],
    ["v1.0.2", {
      zipHash: "0bfa6aa4b4f3f0e181ec1aa080d61ab04b994262c0a08cf8654107efd265b966",
      installer: {
        name: "PYHARE-1.0.2-Setup-x64.exe",
        size: 193052621,
        hash: "c423d78d95bdb00532109bd696da7367f23caf6bd06d2219f3586cb7c64806b4",
      },
    }],
  ]);
  const status = root.querySelector('[role="status"]');
  const history = root.querySelector("#history");
  const releases = `https://github.com/${repository}/releases`;
  const endpoint = `https://api.github.com/repos/${repository}/releases`;
  const approved = document.querySelector("#approved-download");
  const approvedLink = approved?.querySelector(".action")?.href;
  const hasApproved = approvedLink === releases + "/download/" + approved?.dataset.tag + "/" + file;
  if (!hasApproved) approved?.remove();
  const cacheKey = "ct:releases:3:" + repository;
  const messages = {
    "es-AR": {
      download: "Descargar para Windows",
      alpha: "Descargar Alpha",
      portable: "Descargar ZIP portátil",
      setup: "Descargar instalador",
      installer: "Instalador",
      notice: "PYHARE está en desarrollo.",
      notes: "Notas de la versión",
      github: "Leer en GitHub",
      unavailable: "No se pudieron consultar las versiones.",
      noCount: "El contador de descargas no está disponible por el momento.",
      fallback: "Ver versiones en GitHub",
      count: n => n === 1 ? "1 descarga" : n.toLocaleString("es-AR") + " descargas",
      total: "en total para Windows. Una persona puede descargar el juego más de una vez",
    },
    "pt-BR": {
      download: "Baixar para Windows",
      alpha: "Baixar Alpha",
      portable: "Baixar ZIP portátil",
      setup: "Baixar instalador",
      installer: "Instalador",
      notice: "PYHARE está em desenvolvimento.",
      notes: "Notas da versão",
      github: "Ler no GitHub",
      unavailable: "Não foi possível consultar as versões.",
      noCount: "O contador de downloads está temporariamente indisponível.",
      fallback: "Ver versões no GitHub",
      count: n => n === 1 ? "1 download" : n.toLocaleString("pt-BR") + " downloads",
      total: "no total para Windows. Uma pessoa pode baixar o jogo mais de uma vez",
    },
    en: {
      download: "Download for Windows",
      alpha: "Download Alpha",
      portable: "Download portable ZIP",
      setup: "Download installer",
      installer: "Installer",
      notice: "PYHARE is in development.",
      notes: "Release notes",
      github: "Read on GitHub",
      unavailable: "Couldn't load the releases.",
      noCount: "The download count is temporarily unavailable.",
      fallback: "View releases on GitHub",
      count: n => n === 1 ? "1 download" : n.toLocaleString("en") + " downloads",
      total: "across Windows releases. One person can download the game more than once",
    },
    gn: null, // Spanish until the Guarani copy has been reviewed.
  };
  const requested = document.documentElement.lang;
  const locale = Object.hasOwn(messages, requested) && messages[requested] ? requested : "es-AR";
  const words = messages[locale];
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "America/Argentina/Cordoba" });
  const numberFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });

  function fileSize(bytes) {
    const unit = bytes >= 1e9 ? 3 : bytes >= 1e6 ? 2 : bytes >= 1000 ? 1 : 0;
    return numberFormat.format(bytes / 1000 ** unit) + " " + ["B", "kB", "MB", "GB"][unit];
  }

  function publishedDate(date) {
    const time = document.createElement("time");
    time.dateTime = date;
    time.textContent = dateFormat.format(new Date(date));
    return time;
  }

  function link(href, label) {
    const a = document.createElement("a");
    a.textContent = label;
    a.href = href;
    return a;
  }

  function readCache() {
    try {
      const entry = JSON.parse(sessionStorage.getItem(cacheKey));
      if (entry?.until > Date.now()) return entry;
    } catch { /* Storage may be disabled. */ }
    return null;
  }

  function remember(entry) {
    try { sessionStorage.setItem(cacheKey, JSON.stringify(entry)); } catch { /* Optional cache. */ }
  }

  class InvalidRelease extends Error {}

  async function availablePackages(signal) {
    const cached = readCache();
    if (cached?.limited) throw new Error("Rate limit");
    if (Array.isArray(cached?.list)) return packages(cached.list);
    const list = [];
    for (let page = 1; page <= 5; page++) {
      const response = await fetch(`${endpoint}?per_page=100&page=${page}`, {
        signal, credentials: "omit", referrerPolicy: "no-referrer", redirect: "error",
        headers: { Accept: "application/vnd.github+json" },
      });
      if (response.status === 429 || (response.status === 403 &&
          (response.headers.get("X-RateLimit-Remaining") === "0" || response.headers.has("Retry-After")))) {
        const until = Math.max(Date.now() + 60_000,
          Date.now() + (Number(response.headers.get("Retry-After")) || 0) * 1000,
          (Number(response.headers.get("X-RateLimit-Reset")) || 0) * 1000);
        remember({ until, limited: true });
        throw new Error("Rate limit");
      }
      if (response.status === 404 || response.status === 410) return [];
      if (!response.ok) throw new Error("API");
      const batch = await response.json();
      if (!Array.isArray(batch)) throw new Error("Unexpected release list");
      list.push(...batch);
      if (!response.headers.get("Link")?.includes('rel="next"')) {
        const versions = packages(list);
        remember({ until: Date.now() + 300_000, list });
        return versions;
      }
    }
    throw new Error("Incomplete history");
  }

  function packages(list) {
    const published = new Map();
    for (const release of list) {
      if (!release || typeof release !== "object") throw new InvalidRelease("Invalid release");
      const { tag_name: tag, published_at: date, assets } = release;
      if (release.draft !== false) continue;
      const reviewed = reviewedPackages.get(tag);
      const alpha = release.prerelease === true && Boolean(reviewed);
      if (!alpha && (release.prerelease !== false || typeof tag !== "string" || !/^v\d+\.\d+\.\d+$/.test(tag))) continue;
      if (typeof date !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(date) ||
          !Number.isFinite(Date.parse(date)) || new Date(date).toISOString() !== date.replace("Z", ".000Z") ||
          !Array.isArray(assets)) throw new InvalidRelease("Invalid release");
      const asset = assets.find(a => a.name === file && a.state === "uploaded");
      if (!asset) continue;
      const url = asset.browser_download_url;
      const count = asset.download_count;
      const size = asset.size;
      if (url !== `${releases}/download/${tag}/${file}` ||
          !Number.isSafeInteger(size) || size <= 0 ||
          !Number.isSafeInteger(count) || count < 0) throw new InvalidRelease("Invalid package");
      const checksum = assets.find(a => a.state === "uploaded" &&
        [file + ".sha256", "SHA256SUMS", "SHA256SUMS.txt"].includes(a.name) &&
        a.browser_download_url === url.slice(0, -file.length) + a.name);
      const digest = /^sha256:[a-f0-9]{64}$/i.test(asset.digest) ? asset.digest.slice(7) : null;
      if (reviewed && digest?.toLowerCase() !== reviewed.zipHash) continue;
      const expected = reviewed?.installer;
      const installer = expected && assets.find(a =>
        a.name === expected.name && a.state === "uploaded" && a.digest === "sha256:" + expected.hash &&
        a.browser_download_url === releases + "/download/" + tag + "/" + expected.name &&
        a.size === expected.size && Number.isSafeInteger(a.download_count) && a.download_count >= 0);
      const transfers = count + (installer ? installer.download_count : 0);
      if (!Number.isSafeInteger(transfers)) throw new InvalidRelease("Invalid count");
      published.set(tag, { tag, alpha, installer, notes: release.body, date, count: transfers, size, url, digest, checksum: checksum?.browser_download_url });
    }
    return [...published.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  }

  function showDownload(tag, alpha) {
    const action = document.querySelector(".actions a");
    action.href = "#descarga";
    action.innerHTML = '<svg aria-hidden="true"><use href="#download"/></svg>';
    action.append(alpha ? words.alpha + " " + tag.replace(/^v/, "") : action.dataset.ready);
    const stage = document.querySelector("#stage");
    stage.textContent = tag;
    stage.hidden = false;
  }

  async function load() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    status.setAttribute("aria-busy", "true");
    try {
      const versions = await availablePackages(controller.signal);
      const latest = versions.find(version => !version.alpha) || versions[0];
      if (!latest) {
        approved?.remove();
        return;
      }
      const button = link(latest.url, latest.installer ? words.portable : latest.alpha ? words.alpha : words.download);
      button.className = "action";
      const metadata = document.createElement("span");
      metadata.className = "package";
      metadata.append(latest.tag, " · ", publishedDate(latest.date), " · ZIP ", fileSize(latest.size));
      const stats = document.createElement("p");
      const total = versions.reduce((sum, v) => sum + v.count, 0);
      if (!Number.isSafeInteger(total)) throw new InvalidRelease("Invalid total");
      stats.textContent = `${words.count(total)} ${words.total}.`;
      const items = document.createElement("ul");
      for (const { tag, date, count } of versions) {
        const row = document.createElement("li");
        row.append(link(`${releases}/tag/${tag}`, tag), " · ", publishedDate(date), " · ", words.count(count));
        items.append(row);
      }
      status.lang = history.lang = locale;
      status.replaceChildren(button, metadata, stats);
      if (latest.installer) {
        const choices = document.createElement("div");
        choices.className = "download-options";
        const setup = link(latest.installer.browser_download_url, words.setup);
        setup.className = "secondary";
        status.insertBefore(choices, button);
        choices.append(button, setup);
        metadata.append(" · " + words.installer + " " + fileSize(latest.installer.size));
      }
      if (latest.alpha) {
        const notice = document.createElement("p");
        notice.textContent = words.notice;
        status.prepend(notice);
        if (locale === "es-AR" && typeof latest.notes === "string" && latest.notes.trim()) {
          const details = document.createElement("details");
          const summary = document.createElement("summary");
          summary.textContent = words.notes;
          details.append(summary);
          for (const paragraph of latest.notes.trim().split(/\r?\n\s*\n/)) {
            const p = document.createElement("p");
            p.lang = "es-AR";
            p.textContent = paragraph;
            details.append(p);
          }
          status.append(details);
        }
      }
      status.append(link(releases + "/tag/" + latest.tag, latest.alpha && typeof latest.notes === "string" && latest.notes.trim() ? words.github : words.notes));
      if (latest.digest || latest.checksum) {
        const check = document.createElement("details");
        const title = document.createElement("summary");
        title.textContent = "SHA-256";
        check.append(title);
        if (latest.digest) {
          const code = document.createElement("code");
          code.textContent = latest.installer ? "ZIP · " + latest.digest : latest.digest;
          check.append(code);
          if (latest.installer) {
            const setupCode = document.createElement("code");
            setupCode.textContent = words.installer + " · " + latest.installer.digest.slice(7);
            check.append(setupCode);
          }
        } else {
          check.append(link(latest.checksum, latest.checksum.split("/").pop()));
        }
        status.append(check);
      }
      history.replaceChildren(items);
      showDownload(latest.tag, latest.alpha);
    } catch (error) {
      const useApproved = hasApproved && !(error instanceof InvalidRelease);
      if (useApproved) showDownload(approved.dataset.tag, true);
      else approved?.remove();
      const notice = document.createElement("p");
      notice.textContent = useApproved ? words.noCount : words.unavailable;
      history.lang = locale;
      notice.lang = locale;
      status.append(notice);
      history.replaceChildren();
      const p = document.createElement("p");
      p.lang = locale;
      p.append(link(releases, words.fallback));
      history.append(p);
    } finally {
      status.setAttribute("aria-busy", "false");
      clearTimeout(timeout);
    }
  }

  load();
})();
