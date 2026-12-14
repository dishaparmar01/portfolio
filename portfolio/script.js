/**
 * Disha Parmar Portfolio — main.js
 * Handles: active-nav highlighting, mobile menu, smooth scroll
 */

(function () {
  'use strict';

  /* ── DOM refs ──────────────────────────────────────────────── */
  const navLinks      = document.querySelectorAll('.nav__link');
  const mobileLinks   = document.querySelectorAll('.mobile-nav__link');
  const sections      = document.querySelectorAll('section[id]');
  const menuBtn       = document.getElementById('mobile-menu-btn');
  const mobileNav     = document.getElementById('mobile-nav');
  const mobileBackdrop = document.getElementById('mobile-nav-backdrop');
  const closeBtn      = document.getElementById('mobile-nav-close');

  /* ── Active-section detection via IntersectionObserver ─────── */
  let activeSection = '';

  const observerOptions = {
    root: null,
    rootMargin: '-30% 0px -60% 0px',
    threshold: 0,
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        activeSection = entry.target.id;
        updateActiveNav(activeSection);
      }
    });
  }, observerOptions);

  sections.forEach((section) => observer.observe(section));

  function updateActiveNav(sectionId) {
    navLinks.forEach((link) => {
      const target = link.dataset.section;
      if (target === sectionId) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'true');
      } else {
        link.classList.remove('is-active');
        link.removeAttribute('aria-current');
      }
    });

    mobileLinks.forEach((link) => {
      const href = link.getAttribute('href');
      if (href === '#' + sectionId) {
        link.classList.add('is-active');
      } else {
        link.classList.remove('is-active');
      }
    });
  }

  /* ── Mobile menu ───────────────────────────────────────────── */
  function openMenu() {
    mobileNav.classList.add('is-open');
    mobileBackdrop.classList.add('is-open');
    mobileNav.setAttribute('aria-hidden', 'false');
    menuBtn.setAttribute('aria-expanded', 'true');
    closeBtn.focus();
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    mobileNav.classList.remove('is-open');
    mobileBackdrop.classList.remove('is-open');
    mobileNav.setAttribute('aria-hidden', 'true');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.focus();
    document.body.style.overflow = '';
  }

  if (menuBtn) menuBtn.addEventListener('click', openMenu);
  if (closeBtn) closeBtn.addEventListener('click', closeMenu);
  if (mobileBackdrop) mobileBackdrop.addEventListener('click', closeMenu);

  /* Close mobile menu when a nav link is tapped */
  mobileLinks.forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  /* Keyboard: close on Escape */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) {
      closeMenu();
    }
  });

  /* ── Smooth scroll + close mobile menu ─────────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

})();
