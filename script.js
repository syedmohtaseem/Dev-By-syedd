/* =============================================
   TYPED TEXT ANIMATION
============================================= */
const typedPhrases = [
  "Software Developer",
  "CSE Student @ PESITM",
  "Python Programmer",
  "Problem Solver",
  "Java Developer",
  "Tech Enthusiast"
];

let phraseIndex  = 0;
let charIndex    = 0;
let isDeleting   = false;
const typedEl    = document.getElementById("typedText");
const typeSpeed  = 90;
const deleteSpeed = 55;
const pauseTime  = 1800;

function typeText() {
  const current = typedPhrases[phraseIndex];
  if (isDeleting) {
    typedEl.textContent = current.substring(0, charIndex - 1);
    charIndex--;
  } else {
    typedEl.textContent = current.substring(0, charIndex + 1);
    charIndex++;
  }

  let delay = isDeleting ? deleteSpeed : typeSpeed;

  if (!isDeleting && charIndex === current.length) {
    delay = pauseTime;
    isDeleting = true;
  } else if (isDeleting && charIndex === 0) {
    isDeleting = false;
    phraseIndex = (phraseIndex + 1) % typedPhrases.length;
    delay = 400;
  }
  setTimeout(typeText, delay);
}
typeText();

/* =============================================
   NAVBAR — scroll & mobile
============================================= */
const navbar    = document.getElementById("navbar");
const hamburger = document.getElementById("hamburger");
const navLinks  = document.getElementById("navLinks");
const allLinks  = document.querySelectorAll(".nav-link");

window.addEventListener("scroll", () => {
  navbar.classList.toggle("scrolled", window.scrollY > 20);
  backToTop.classList.toggle("show", window.scrollY > 400);
});

hamburger.addEventListener("click", () => {
  hamburger.classList.toggle("open");
  navLinks.classList.toggle("open");
});

allLinks.forEach(link => {
  link.addEventListener("click", () => {
    hamburger.classList.remove("open");
    navLinks.classList.remove("open");
  });
});

/* Active link on scroll */
const sections = document.querySelectorAll("section[id]");
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      allLinks.forEach(link => link.classList.remove("active"));
      const active = document.querySelector(`.nav-link[href="#${entry.target.id}"]`);
      if (active) active.classList.add("active");
    }
  });
}, { threshold: 0.35 });

sections.forEach(s => observer.observe(s));

/* =============================================
   SCROLL REVEAL
============================================= */
const revealEls = document.querySelectorAll(
  ".about-text, .about-card-wrap, .skill-card, .timeline-card, .course-card, .project-card, .contact-info, .contact-form-wrap, .section-header"
);

revealEls.forEach((el, i) => {
  el.classList.add("reveal");
  if (i % 3 === 1) el.classList.add("reveal-delay-1");
  if (i % 3 === 2) el.classList.add("reveal-delay-2");
});

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

/* =============================================
   SKILL BAR ANIMATION
============================================= */
const skillBars = document.querySelectorAll(".skill-bar");
const barObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const level = entry.target.getAttribute("data-level");
      entry.target.style.width = level + "%";
      barObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

skillBars.forEach(bar => barObserver.observe(bar));

/* =============================================
   BACK TO TOP
============================================= */
const backToTop = document.getElementById("backToTop");
backToTop.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

/* =============================================
   CONTACT FORM
============================================= */
function handleFormSubmit(e) {
  e.preventDefault();
  const btn     = e.target.querySelector("button[type='submit']");
  const success = document.getElementById("formSuccess");

  btn.textContent = "Sending...";
  btn.disabled    = true;

  setTimeout(() => {
    btn.innerHTML   = '<i class="fas fa-paper-plane"></i> Send Message';
    btn.disabled    = false;
    success.classList.add("show");
    e.target.reset();

    setTimeout(() => success.classList.remove("show"), 5000);
  }, 1200);
}

/* =============================================
   SMOOTH HOVER TILT on project cards
============================================= */
document.querySelectorAll(".project-card:not(.project-soon)").forEach(card => {
  card.addEventListener("mousemove", e => {
    const rect = card.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width  - 0.5) * 6;
    const y = ((e.clientY - rect.top)  / rect.height - 0.5) * 6;
    card.style.transform = `translateY(-4px) rotateX(${-y}deg) rotateY(${x}deg)`;
    card.style.transition = "transform 0.1s ease";
  });
  card.addEventListener("mouseleave", () => {
    card.style.transform = "";
    card.style.transition = "transform 0.4s ease";
  });
});
