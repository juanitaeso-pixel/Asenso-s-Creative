// One script for every page. Each part only runs if that part is on the page.

// ===== Menu: frosted once you scroll (home page) =====
const nav = document.getElementById("nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 40);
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

// ===== Booking pop-up (works on every page) =====
// The pop-up is built here, so its text only lives in one place. Edit it below.
const bookModal = document.createElement("div");
bookModal.className = "book-modal";
bookModal.id = "bookModal";
bookModal.setAttribute("aria-hidden", "true");
bookModal.setAttribute("role", "dialog");
bookModal.setAttribute("aria-labelledby", "bookTitle");
bookModal.innerHTML = `
  <div class="book-panel">
    <button class="book-close" id="bookClose" aria-label="Close">×</button>
    <p class="label">Let's work together</p>
    <h2 id="bookTitle">Book a <em>Session</em></h2>
    <p class="book-soon">Online booking is coming soon ♡</p>
    <div class="book-actions">
      <a href="mailto:asensojulia@gmail.com" class="pill-btn">Email me</a>
      <a href="https://instagram.com/" target="_blank" rel="noopener" class="link-arrow">Instagram <span>→</span></a>
    </div>
  </div>`;
document.body.appendChild(bookModal);

function openBook() {
  setMenu(false);
  bookModal.classList.add("open");
  bookModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeBook() {
  bookModal.classList.remove("open");
  bookModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (location.hash === "#book") history.replaceState(null, "", location.pathname + location.search);
}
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
const onPhoto = (e) => e.target.closest("img, .g-item, .lb-stage, .col-card, .collage");
["contextmenu", "dragstart"].forEach((type) =>
  document.addEventListener(type, (e) => { if (onPhoto(e)) e.preventDefault(); })
);

// ===== Footer year =====
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();