// ===== Nav background on scroll =====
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

// ===== Fade photos in as you scroll =====
const observer = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visible"); observer.unobserve(e.target); }
  });
}, { threshold: 0.1 });
document.querySelectorAll(".g-item, .session").forEach((el) => observer.observe(el));

// ===== Filters =====
const gallery = document.getElementById("gallery");
const filters = document.querySelectorAll(".filter");
const items = [...document.querySelectorAll(".g-item")];

filters.forEach((btn) => {
  btn.addEventListener("click", () => {
    filters.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const f = btn.dataset.filter;
    gallery.classList.toggle("filtered", f !== "all");
    items.forEach((item) => {
      item.classList.toggle("hide", f !== "all" && item.dataset.cat !== f);
      item.classList.add("visible");
    });
  });
});

// ===== Lightbox =====
const lightbox = document.getElementById("lightbox");
const lbImg = document.getElementById("lbImg");
let current = 0;
const shown = () => items.filter((i) => !i.classList.contains("hide"));

const lbCount = document.getElementById("lbCount");
const EASE = "cubic-bezier(.22,.8,.24,1)";
let sliding = false;

function setPhoto(i) {
  const list = shown();
  current = (i + list.length) % list.length;
  const img = list[current].querySelector("img");
  lbImg.src = img.src;
  lbImg.alt = img.alt;
  lbCount.textContent = `${current + 1} / ${list.length}`;
}

// Slide: current photo glides out one way, next photo glides in from the other side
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

// ===== Contact form =====
// The form is turned off for now ("coming soon"). This code only runs if the form is on the page,
// so the rest of the site keeps working without it.
const contactForm = document.getElementById("contactForm");
if (contactForm) {
  const YOUR_EMAIL = "asensojulia@gmail.com";
  const sessionSelect = contactForm.querySelector('select[name="session"]');
  const otherInput = document.getElementById("otherInput");

  if (sessionSelect && otherInput) {
    sessionSelect.addEventListener("change", () => {
      const isOther = sessionSelect.value === "Other";
      otherInput.classList.toggle("show", isOther);
      otherInput.required = isOther;
      if (isOther) otherInput.focus();
    });
  }

  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const session = f.session.value === "Other" ? `Other: ${f.other.value}` : f.session.value;
    const subject = `Session inquiry: ${session}`;
    const body =
      `Name: ${f.name.value}\nEmail: ${f.email.value}\n` +
      `Session: ${session}\nDate: ${f.date.value || "Flexible"}\n\n${f.message.value}`;
    window.location.href = `mailto:${YOUR_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    document.getElementById("formNote").textContent = "Thank you! Your email app should open now.";
    f.reset();
    if (otherInput) { otherInput.classList.remove("show"); otherInput.required = false; }
  });
}

// ===== Floating arrows: down = next section, up = back to top =====
const floatNav = document.getElementById("floatNav");
const toNext = document.getElementById("toNext");
const sections = [...document.querySelectorAll("section")];

function updateFloatNav() {
  floatNav.classList.toggle("show", window.scrollY > window.innerHeight * 0.5);
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
  toNext.classList.toggle("gone", atBottom);
}
window.addEventListener("scroll", updateFloatNav);
updateFloatNav();

toNext.addEventListener("click", () => {
  const next = sections.find((sec) => sec.getBoundingClientRect().top > 80);
  if (next) next.scrollIntoView({ behavior: "smooth" });
  else window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
});
document.getElementById("toTop").addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ===== Footer year =====
document.getElementById("year").textContent = new Date().getFullYear();