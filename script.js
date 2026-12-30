// One script for every page. Each part only runs if that part is on the page.

// ===== Menu: frosted once you scroll (home page) =====
const nav = document.getElementById("nav");
let holdNav = false; // true for a moment during the arrow's slide
const onScroll = () => { if (!holdNav) nav.classList.toggle("scrolled", window.scrollY > 40); };
window.addEventListener("scroll", onScroll);
onScroll();

// ===== Mobile menu =====
const navToggle = document.getElementById("navToggle");
function setMenu(open) {
  nav.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", open);
  document.body.style.overflow = open ? "hidden" : "";
}
navToggle.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
document.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
// Close the menu if the window gets wide again, or on Escape
window.addEventListener("resize", () => { if (window.innerWidth > 760 && nav.classList.contains("open")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) setMenu(false); });

// ===== Home page: green background first, then each photo fades in once it has loaded =====
document.querySelectorAll(".tile").forEach((tile) => {
  const img = tile.querySelector("img");
  if (!img || img.complete) return;
  tile.classList.add("waiting");
  const show = () => tile.classList.remove("waiting");
  img.addEventListener("load", () => img.decode().then(show, show));
  img.addEventListener("error", show);
});

// ===== Home page: photos blur into cream as you scroll, and the photo rows loop =====
// The blurry version is made from tiny copies of the photos, then only faded in, so it's light to run.
let glideTo = null; // filled in below, used by the arrow
const frost = document.querySelector(".frost");
if (frost) {
  const heroContent = document.querySelector(".hero-content");
  const collage = document.querySelector(".collage");
  const tiles = [...collage.querySelectorAll(".tile")];
  const layer = (tag) => { const el = document.createElement(tag); el.className = "frost-layer"; frost.appendChild(el); return el; };
  const softBlur = layer("canvas");
  const fullBlur = layer("canvas");
  const cream = layer("div");
  cream.classList.add("frost-cream");

  const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const copy = (from, to) => {
    const x = to.getContext("2d");
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = "high";
    x.drawImage(from, 0, 0, to.width, to.height);
    return to;
  };
  // Blur by shrinking the picture in steps, then growing it back in steps
  const blurInto = (pic, out, steps) => {
    const sizes = [];
    let c = pic;
    for (let n = 0; n < steps; n++) { sizes.push([c.width, c.height]); c = copy(c, sheet(c.width / 2, c.height / 2)); }
    while (sizes.length) { const [w, h] = sizes.pop(); c = copy(c, sheet(w, h)); }
    out.width = pic.width; out.height = pic.height;
    copy(c, out);
  };

  // Tiny copies, made one at a time after each photo loads
  const tiny = new Map();
  const shrink = (img) => {
    if (tiny.has(img) || !img.naturalWidth) return;
    const f = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight));
    tiny.set(img, copy(img, sheet(img.naturalWidth * f, img.naturalHeight * f)));
  };
  const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));

  const paint = () => {
    const box = collage.getBoundingClientRect();
    if (!box.width) return;
    const k = 512 / Math.max(box.width, box.height);
    const pic = sheet(box.width * k, box.height * k);
    const x = pic.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.fillStyle = "#535947";
    x.fillRect(0, 0, pic.width, pic.height);
    x.scale(k, k);
    tiles.forEach((tile) => {
      const img = tile.querySelector("img");
      const small = tiny.get(img);
      if (!small) return;
      const t = tile.getBoundingClientRect();
      const b = img.getBoundingClientRect(); // where the slow zoom is right now
      const fit = Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight);
      const w = img.naturalWidth * fit, h = img.naturalHeight * fit;
      x.save();
      x.beginPath();
      x.rect(t.left - box.left, t.top - box.top, t.width, t.height);
      x.clip();
      x.drawImage(small, b.left - box.left + (b.width - w) / 2, b.top - box.top + (b.height - h) / 2, w, h);
      x.restore();
    });
    x.fillStyle = "rgba(0,0,0,.55)";
    x.fillRect(0, 0, box.width, box.height);
    // Same soft shadow the title has behind it, so the brightness doesn't jump
    x.save();
    x.translate(box.width / 2, box.height / 2);
    x.scale(box.width * 0.7, box.height * 0.4);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "rgba(0,0,0,.3)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(-1, -1.3, 2, 2.6);
    x.restore();
    blurInto(pic, softBlur, 2);
    blurInto(pic, fullBlur, 4);
  };

  const between = (v) => Math.min(1, Math.max(0, v));
  // How see-through each layer is, from 0 (top) to 1 (melted): soft blur, full blur, cream, title.
  // The blur comes in a little ahead of the color. 0.8 = how creamy it gets.
  const lookAt = (p) => [between(p / 0.1), between((p - 0.05) / 0.4), 0.8 * p, between(1 - p * 1.6)];
  let scrolling = false;
  const melt = () => {
    const p = between(window.scrollY / (window.innerHeight * 0.65));
    if (p > 0 && !scrolling) { collage.classList.add("still"); paint(); }
    if (p === 0 && scrolling) collage.classList.remove("still");
    scrolling = p > 0;
    const look = lookAt(p);
    softBlur.style.opacity = look[0];
    fullBlur.style.opacity = look[1];
    cream.style.opacity = look[2];
    heroContent.style.opacity = look[3];
  };
  window.addEventListener("scroll", melt, { passive: true });
  window.addEventListener("resize", () => { if (scrolling) paint(); melt(); });
  tiles.forEach((tile) => {
    const img = tile.querySelector("img");
    const ready = () => later(() => { shrink(img); if (scrolling) paint(); });
    if (img.complete) ready(); else img.addEventListener("load", ready);
  });
  melt();

  // The arrow's slide. The page jumps there right away, and everything is moved back and animated in.
  // The browser runs this kind of animation on its own, so it stays smooth even if the page is busy.
  glideTo = (target, time) => {
    const from = window.scrollY;
    const height = window.innerHeight;
    // The menu turns cream along with the background, not before it
    holdNav = true;
    setTimeout(() => { holdNav = false; onScroll(); }, time * 0.28);
    window.scrollTo({ top: from + target.getBoundingClientRect().top, behavior: "instant" });
    const far = window.scrollY - from;
    melt();
    const move = [{ transform: `translateY(${far}px)` }, { transform: "translateY(0)" }];
    const timing = { duration: time, easing: "cubic-bezier(.45,0,.1,1)" };
    target.animate(move, timing);
    heroContent.animate(move, timing);
    const frames = [[], [], [], []];
    for (let n = 0; n <= 30; n++) {
      const p = between((from + far * sweep(n / 30)) / (height * 0.65));
      lookAt(p).forEach((opacity, k) => frames[k].push({ opacity }));
    }
    [softBlur, fullBlur, cream, heroContent].forEach((el, k) => el.animate(frames[k], { duration: time, easing: "linear" }));
  };
}
// Smooth slide for the arrow on the home page
const GLIDE = 1100; // how long it takes: 1100 = 1.1 seconds, bigger = slower
// Speed curve: pulls away softly, sweeps down, then settles in slowly
function sweep(t) {
  const curve = (u, a, b) => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u;
  let lo = 0, hi = 1, u = t;
  for (let n = 0; n < 24; n++) { u = (lo + hi) / 2; if (curve(u, 0.45, 0.1) < t) lo = u; else hi = u; }
  return curve(u, 0, 1);
}
document.querySelectorAll('a[href="#moment"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const target = document.getElementById("moment");
    if (!target || !glideTo) return;
    e.preventDefault();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { target.scrollIntoView({ behavior: "instant" }); return; }
    glideTo(target, GLIDE);
  });
});

// The photo rows sweep in from each side and the title rises up as you arrive.
// Going back to the top resets it, so it plays again next time.
const moment = document.getElementById("moment");
if (moment) {
  moment.classList.add("animate");
  const arrive = () => {
    if (window.scrollY > window.innerHeight * 0.3) moment.classList.add("in");
    else if (window.scrollY < 10) moment.classList.remove("in");
  };
  window.addEventListener("scroll", arrive, { passive: true });
  arrive();
}

// The moving rows. Each photo is swapped for a small, light copy once it loads,
// so big photo files don't freeze the page when the rows come into view.
document.querySelectorAll(".reel-track").forEach((track) => {
  const photos = [...track.children];
  const sets = photos.map((p) => [p]);
  for (let n = 0; n < 3; n++) {
    photos.forEach((p, i) => {
      const twin = p.cloneNode();
      twin.alt = "";
      twin.setAttribute("aria-hidden", "true");
      track.appendChild(twin);
      sets[i].push(twin);
    });
  }
  const whenFree = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
  photos.forEach((p, i) => {
    const lighten = () => whenFree(() => {
      if (!p.naturalWidth) return;
      const h = Math.min(p.naturalHeight, 680), w = Math.round(p.naturalWidth * h / p.naturalHeight);
      let source = p;
      sets[i].forEach((el) => {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const x = c.getContext("2d");
        x.imageSmoothingQuality = "high";
        x.drawImage(source, 0, 0, w, h);
        source = c;
        if (el.alt) { c.setAttribute("role", "img"); c.setAttribute("aria-label", el.alt); } else c.setAttribute("aria-hidden", "true");
        el.replaceWith(c);
      });
    });
    if (p.complete) lighten(); else p.addEventListener("load", lighten, { once: true });
  });
  track.classList.add("moving");
});

// ===== Fade photos and session cards in as you scroll =====
const observer = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visible"); observer.unobserve(e.target); }
  });
}, { threshold: 0.1 });
document.querySelectorAll(".g-item, .session").forEach((el) => observer.observe(el));

// ===== Gallery page: filters + lightbox =====
const gallery = document.getElementById("gallery");
const lightbox = document.getElementById("lightbox");

if (gallery) {
  const filters = document.querySelectorAll("[data-filter]");
  const items = [...gallery.querySelectorAll(".g-item")];
  const shown = () => items.filter((i) => !i.classList.contains("hide"));

  // Message shown when a section has no photos yet
  const empty = document.createElement("p");
  empty.className = "gallery-empty";
  empty.textContent = "Photos coming soon ♡";
  empty.setAttribute("role", "status");
  gallery.after(empty);
  const checkEmpty = () => { empty.hidden = shown().length > 0; };
  checkEmpty();

  filters.forEach((btn) => {
    btn.addEventListener("click", () => {
      // Tapping the section that's already open goes back to "All"
      const f = btn.classList.contains("active") && btn.dataset.filter !== "all" ? "all" : btn.dataset.filter;
      filters.forEach((b) => {
        b.classList.toggle("active", b.dataset.filter === f);
        b.setAttribute("aria-pressed", b.dataset.filter === f);
      });
      gallery.classList.toggle("has-pick", f !== "all");
      gallery.classList.toggle("filtered", f !== "all");
      items.forEach((item) => {
        item.classList.toggle("hide", f !== "all" && item.dataset.cat !== f);
        item.classList.add("visible");
      });
      checkEmpty();
    });
  });

  if (lightbox) {
    const lbImg = document.getElementById("lbImg");
    const lbCount = document.getElementById("lbCount");
    const EASE = "cubic-bezier(.22,.8,.24,1)";
    let current = 0;
    let sliding = false;

    function setPhoto(i) {
      const list = shown();
      current = (i + list.length) % list.length;
      const img = list[current].querySelector("img");
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCount.textContent = `${current + 1} / ${list.length}`;
    }

    // Current photo glides out one way, next one glides in from the other side
    async function slide(dir) {
      if (sliding || shown().length < 2) return;
      sliding = true;
      const dist = Math.min(window.innerWidth * 0.25, 220);
      await lbImg.animate(
        [{ transform: "translateX(0)", opacity: 1 }, { transform: `translateX(${-dir * dist}px)`, opacity: 0 }],
        { duration: 260, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }
      ).finished;
      setPhoto(current + dir);
      try { await lbImg.decode(); } catch (e) {}
      await lbImg.animate(
        [{ transform: `translateX(${dir * dist}px)`, opacity: 0 }, { transform: "translateX(0)", opacity: 1 }],
        { duration: 480, easing: EASE, fill: "forwards" }
      ).finished;
      sliding = false;
    }

    function openLightbox(item) {
      setPhoto(shown().indexOf(item));
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
      lbImg.animate(
        [{ transform: "scale(.94)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }],
        { duration: 450, easing: EASE, fill: "forwards" }
      );
      document.body.style.overflow = "hidden";
      document.body.classList.add("lb-open");
    }
    function closeLightbox() {
      lightbox.classList.remove("open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
      document.body.classList.remove("lb-open");
    }

    items.forEach((item) => item.addEventListener("click", () => openLightbox(item)));
    document.getElementById("lbClose").addEventListener("click", closeLightbox);
    document.getElementById("lbPrev").addEventListener("click", (e) => { e.stopPropagation(); slide(-1); });
    document.getElementById("lbNext").addEventListener("click", (e) => { e.stopPropagation(); slide(1); });
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox || e.target.classList.contains("lb-stage")) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") slide(1);
      if (e.key === "ArrowLeft") slide(-1);
    });

    // Swipe left/right on phones
    let touchX = null;
    lightbox.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) slide(dx < 0 ? 1 : -1);
      touchX = null;
    });
  }
}

// ===== Booking pop-up with a form (works on every page) =====
// The pop-up is built here, so its text only lives in one place. Edit it below.
const BOOK_EMAIL = "asensojulia@gmail.com";
// When the admin page is ready, put the web address that saves messages between the quotes.
// While it's empty, the form opens the visitor's email app with everything filled in.
const BOOKING_URL = "";

const bookModal = document.createElement("div");
bookModal.className = "book-modal";
bookModal.id = "bookModal";
bookModal.setAttribute("aria-hidden", "true");
bookModal.setAttribute("role", "dialog");
bookModal.setAttribute("aria-modal", "true");
bookModal.setAttribute("aria-labelledby", "bookTitle");
bookModal.innerHTML = `
  <div class="book-panel">
    <button type="button" class="book-close" id="bookClose" aria-label="Close">×</button>
    <p class="label">Let's work together</p>
    <h2 id="bookTitle">Book a <em>Session</em></h2>
    <form class="book-form" id="bookForm">
      <label>Name
        <input type="text" name="name" autocomplete="name" maxlength="100" required>
      </label>
      <label>Email
        <input type="email" name="email" autocomplete="email" maxlength="200" required>
      </label>
      <label>Phone <small>(optional)</small>
        <input type="tel" name="phone" autocomplete="tel" maxlength="30">
      </label>
      <label>Date you want <small>(optional)</small>
        <input type="date" name="date" id="bookDate">
      </label>
      <label class="full">Type of session
        <select name="session" required>
          <option value="">Pick one</option>
          <option>Graduation</option>
          <option>Portraits</option>
          <option>Couples or engagement</option>
          <option>Wedding</option>
          <option>Birthday or event</option>
          <option>Video</option>
          <option>Something else</option>
        </select>
      </label>
      <label class="full">Tell me about it
        <textarea name="message" rows="3" maxlength="2000" required></textarea>
      </label>
      <input type="text" name="website" class="book-trap" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button type="submit" class="pill-btn full" id="bookSend">Send</button>
      <p class="book-note full" id="bookNote" role="status"></p>
    </form>
    <p class="book-or">Or reach me by <a href="mailto:${BOOK_EMAIL}">email</a> or <a href="https://instagram.com/" target="_blank" rel="noopener">Instagram</a></p>
  </div>`;
document.body.appendChild(bookModal);

const bookForm = document.getElementById("bookForm");
const bookNote = document.getElementById("bookNote");
const bookSend = document.getElementById("bookSend");
let bookOpener = null;

function openBook() {
  setMenu(false);
  bookOpener = document.activeElement;
  // No dates in the past
  const d = new Date();
  document.getElementById("bookDate").min = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  bookModal.classList.add("open");
  bookModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  document.getElementById("bookClose").focus({ preventScroll: true });
}
function closeBook() {
  bookModal.classList.remove("open");
  bookModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (bookOpener) bookOpener.focus({ preventScroll: true });
  if (location.hash === "#book") history.replaceState(null, "", location.pathname + location.search);
}

bookForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const info = Object.fromEntries(new FormData(bookForm));
  if (info.website) return; // hidden box that only spam bots fill in
  delete info.website;

  if (!BOOKING_URL) {
    const body = [
      `Name: ${info.name}`, `Email: ${info.email}`, `Phone: ${info.phone || "-"}`,
      `Session: ${info.session}`, `Date: ${info.date || "-"}`, "", info.message,
    ].join("\r\n");
    location.href = `mailto:${BOOK_EMAIL}?subject=${encodeURIComponent(`Booking: ${info.session} (${info.name})`)}&body=${encodeURIComponent(body)}`;
    bookNote.textContent = "Almost done! Your email app should open with this filled in. Press send there so I get it.";
    return;
  }

  bookSend.disabled = true;
  bookSend.textContent = "Sending...";
  bookNote.textContent = "";
  try {
    const res = await fetch(BOOKING_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(info) });
    if (!res.ok) throw new Error(res.status);
    bookForm.reset();
    bookNote.textContent = "Got it! I'll get back to you soon ♡";
  } catch (err) {
    bookNote.textContent = `That didn't send. Please try again, or email me at ${BOOK_EMAIL}.`;
  }
  bookSend.disabled = false;
  bookSend.textContent = "Send";
});

// Keep the Tab key inside the pop-up while it's open
bookModal.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  const stops = [...bookModal.querySelectorAll("button, input:not(.book-trap), select, textarea, a")];
  const first = stops[0], last = stops[stops.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
document.querySelectorAll('a[href="#book"]').forEach((a) =>
  a.addEventListener("click", (e) => { e.preventDefault(); openBook(); })
);
document.getElementById("bookClose").addEventListener("click", closeBook);
bookModal.addEventListener("click", (e) => { if (e.target === bookModal) closeBook(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && bookModal.classList.contains("open")) closeBook(); });
if (location.hash === "#book") openBook();

// ===== Back-to-top button =====
const floatNav = document.getElementById("floatNav");
if (floatNav) {
  const update = () => floatNav.classList.toggle("show", window.scrollY > 400);
  window.addEventListener("scroll", update);
  update();
  document.getElementById("toTop").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// ===== Make photos harder to save: no right-click, press-and-hold or dragging on photos =====
const onPhoto = (e) => e.target.closest("img, .g-item, .lb-stage, .col-card, .collage, .reel");
["contextmenu", "dragstart"].forEach((type) =>
  document.addEventListener(type, (e) => { if (onPhoto(e)) e.preventDefault(); })
);

// ===== Footer year =====
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();