(() => {
  "use strict";
  const config = window.siteData || {};
  const menu = document.querySelector(".menu-toggle");
  const nav = document.querySelector("#navigation");
  const closeMenu = () => {
    nav?.classList.remove("is-open");
    menu?.setAttribute("aria-expanded", "false");
    menu?.setAttribute("aria-label", "Open navigation");
  };
  menu?.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute(
      "aria-label",
      open ? "Close navigation" : "Open navigation",
    );
    nav.classList.toggle("is-open", open);
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      menu?.getAttribute("aria-expanded") === "true"
    ) {
      closeMenu();
      menu.focus();
    }
  });
  document
    .querySelectorAll("[data-year]")
    .forEach((el) => (el.textContent = new Date().getFullYear()));
  const canTrack =
    config.analytics?.plausibleDomain && navigator.doNotTrack !== "1";
  if (canTrack) {
    const script = document.createElement("script");
    script.defer = true;
    script.dataset.domain = config.analytics.plausibleDomain;
    script.src = "https://plausible.io/js/script.js";
    document.head.append(script);
  }
  const track = (name) => {
    if (canTrack && typeof window.plausible === "function")
      window.plausible(name);
  };
  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-track]");
    if (link) track(link.dataset.track);
  });
  const library = document.querySelector("#video-library");
  if (library) {
    const cards = Array.from(library.querySelectorAll("[data-video-card]"));
    const search = document.querySelector("#video-search");
    const sort = document.querySelector("#video-sort");
    const more = document.querySelector("#load-videos");
    let filter = "all",
      limit = 12;
    const render = () => {
      const query = search.value.trim().toLowerCase();
      const matches = cards.filter(
        (card) =>
          card.dataset.title.includes(query) &&
          (filter === "all" ||
            (filter === "featured" && card.dataset.featured === "true") ||
            filter === card.dataset.format),
      );
      matches.sort((a, b) =>
        sort.value === "popular"
          ? Number(b.dataset.popularity) - Number(a.dataset.popularity)
          : Date.parse(b.dataset.published) - Date.parse(a.dataset.published),
      );
      cards.forEach((card) => (card.hidden = true));
      matches.forEach((card, index) => {
        library.append(card);
        card.hidden = index >= limit;
      });
      document.querySelector("#video-count").textContent =
        matches.length + " matching videos";
      document.querySelector("#video-empty").hidden = matches.length > 0;
      more.hidden = matches.length <= limit;
    };
    document.querySelectorAll("[data-filter]").forEach((button) =>
      button.addEventListener("click", () => {
        filter = button.dataset.filter;
        limit = 12;
        document
          .querySelectorAll("[data-filter]")
          .forEach((el) =>
            el.setAttribute("aria-pressed", String(el === button)),
          );
        render();
      }),
    );
    search.addEventListener("input", () => {
      limit = 12;
      render();
    });
    sort.addEventListener("change", render);
    more.addEventListener("click", () => {
      limit += 12;
      render();
    });
    render();
  }
  document.querySelectorAll(".load-player").forEach((button) =>
    button.addEventListener("click", () => {
      const player = button.closest("[data-video-id]");
      const id = player.dataset.videoId;
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
      const iframe = document.createElement("iframe");
      iframe.src =
        "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1";
      iframe.title = "YouTube video player";
      iframe.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      player.replaceChildren(iframe);
      track("video-play");
    }),
  );
  document
    .querySelector("[data-share]")
    ?.addEventListener("click", async () => {
      const status = document.querySelector("[data-share-status]");
      try {
        if (navigator.share) {
          await navigator.share({ title: document.title, url: location.href });
        } else {
          await navigator.clipboard.writeText(location.href);
          status.textContent = "Link copied.";
        }
      } catch (error) {
        if (error.name !== "AbortError")
          status.textContent = "Copy this page’s address to share it.";
      }
    });
  const forms = document.querySelectorAll("[data-contact-form]");
  if (forms.length && config.contact?.turnstileSiteKey) {
    window.onTurnstileReady = () =>
      forms.forEach((form) => {
        const container = form.querySelector("[data-turnstile]");
        container.widgetId = window.turnstile.render(container, {
          sitekey: config.contact.turnstileSiteKey,
        });
      });
    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileReady&render=explicit";
    script.async = true;
    document.head.append(script);
  }
  forms.forEach((form) =>
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const button = form.querySelector("[type=submit]");
      const status = form.querySelector("[data-form-status]");
      const label = button.textContent;
      const payload = Object.fromEntries(new FormData(form));
      form.submissionId ||= crypto.randomUUID();
      payload.submissionId = form.submissionId;
      const widget = form.querySelector("[data-turnstile]");
      if (window.turnstile && widget?.widgetId !== undefined)
        payload.turnstileToken = window.turnstile.getResponse(widget.widgetId);
      button.disabled = true;
      button.textContent = "Sending…";
      status.textContent = "";
      try {
        const response = await fetch(form.action, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const result = await response.json();
        if (!response.ok || result.delivered !== true)
          throw new Error(
            result.message ||
              "Your inquiry could not be delivered. Please use the email link.",
          );
        form.reset();
        form.submissionId = null;
        status.textContent = result.message;
        track("inquiry-delivered");
      } catch (error) {
        status.textContent =
          error.message ||
          "Your inquiry could not be delivered. Please use the email link.";
      } finally {
        button.disabled = false;
        button.textContent = label;
        if (window.turnstile && widget?.widgetId !== undefined)
          window.turnstile.reset(widget.widgetId);
      }
    }),
  );
  document.querySelectorAll("[data-product-filter]").forEach((button) =>
    button.addEventListener("click", () => {
      document
        .querySelectorAll("[data-product-filter]")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      document
        .querySelectorAll("[data-product-category]")
        .forEach(
          (card) =>
            (card.hidden =
              button.dataset.productFilter !== "all" &&
              card.dataset.productCategory !== button.dataset.productFilter),
        );
    }),
  );
})();
