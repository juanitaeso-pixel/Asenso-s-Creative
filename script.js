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

function show(i) {
  const list = shown();
  current = (i + list.length) % list.length;
  const img = list[current].querySelector("img");
  lbImg.src = img.src;
  lbImg.alt = img.alt;
}
function closeLightbox() {
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
}
items.forEach((item) => item.addEventListener("click", () => {
  show(shown().indexOf(item));
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
}));
document.getElementById("lbClose").addEventListener("click", closeLightbox);
document.getElementById("lbPrev").addEventListener("click", (e) => { e.stopPropagation(); show(current - 1); });
document.getElementById("lbNext").addEventListener("click", (e) => { e.stopPropagation(); show(current + 1); });
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener("keydown", (e) => {
  if (!lightbox.classList.contains("open")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowRight") show(current + 1);
  if (e.key === "ArrowLeft") show(current - 1);
});

// ===== Contact form (opens the visitor's email app) =====
const YOUR_EMAIL = "hello@asensoscreative.com"; // <-- change to your real email

document.getElementById("contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  const subject = `Session inquiry: ${f.session.value}`;
  const body =
    `Name: ${f.name.value}\nEmail: ${f.email.value}\n` +
    `Session: ${f.session.value}\nDate: ${f.date.value || "Flexible"}\n\n${f.message.value}`;
  window.location.href = `mailto:${YOUR_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  document.getElementById("formNote").textContent = "Thank you! Your email app should open now.";
  f.reset();
});

// ===== Footer year =====
document.getElementById("year").textContent = new Date().getFullYear();