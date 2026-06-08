
  // CURSOR
  const dot = document.querySelector('#cursor-dot .cursor-dot');
  const ring = document.querySelector('#cursor-ring .cursor-ring');
  document.addEventListener('mousemove', e => {
    dot.parentElement.style.left = e.clientX + 'px';
    dot.parentElement.style.top = e.clientY + 'px';
    ring.parentElement.style.left = e.clientX + 'px';
    ring.parentElement.style.top = e.clientY + 'px';
  });

  // NAVBAR SCROLL
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  });

  // HAMBURGER
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobileMenu.classList.toggle('open');
    document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
  });
  document.querySelectorAll('.mobile-link').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('open');
      mobileMenu.classList.remove('open');
      document.body.style.overflow = '';
    });
  });

  // REVEAL ON SCROLL
  const reveals = document.querySelectorAll('.reveal');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });
  reveals.forEach(el => observer.observe(el));

  // TESTIMONIALS CAROUSEL
  const track = document.getElementById('testimonialsTrack');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  let current = 0;
  const getCardWidth = () => {
    const w = window.innerWidth;
    if (w <= 768) return 100;
    if (w <= 1024) return 50;
    return 33.333;
  };
  const maxSlide = () => Math.ceil(track.children.length - Math.floor(100 / getCardWidth()));

  const slide = (dir) => {
    const max = maxSlide();
    current = Math.max(0, Math.min(current + dir, max));
    const pct = current * getCardWidth();
    track.style.transform = `translateX(-${pct}%)`;
  };
  prevBtn.addEventListener('click', () => slide(-1));
  nextBtn.addEventListener('click', () => slide(1));

  // Auto-play
  setInterval(() => {
    if (current >= maxSlide()) current = -1;
    slide(1);
  }, 4000);

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', e => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
});

