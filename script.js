/* ===== D Spot — Main JavaScript ===== */

document.addEventListener('DOMContentLoaded', () => {
  // ===== SCROLL ANIMATIONS (Intersection Observer) =====
  const animElements = document.querySelectorAll(
    '.anim-fade-up, .anim-fade-in, .anim-slide-up, .anim-slide-in-left, .anim-slide-in-right'
  );

  const observerOptions = {
    root: null,
    rootMargin: '-40px 0px',
    threshold: 0.15,
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  animElements.forEach((el) => observer.observe(el));

  // ===== NAVBAR SCROLL EFFECT =====
  const navbar = document.getElementById('navbar');
  let lastScrollY = 0;

  const handleScroll = () => {
    const scrollY = window.scrollY;
    if (scrollY > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
    lastScrollY = scrollY;
  };

  window.addEventListener('scroll', handleScroll, { passive: true });

  // ===== MOBILE HAMBURGER MENU =====
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobile-menu');

  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.contains('open');
      if (isOpen) {
        mobileMenu.classList.remove('open');
        hamburger.classList.remove('active');
      } else {
        mobileMenu.classList.add('open');
        hamburger.classList.add('active');
      }
    });

    // Close mobile menu when a link is clicked
    mobileMenu.querySelectorAll('.mobile-link').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenu.classList.remove('open');
        hamburger.classList.remove('active');
      });
    });
  }

  // ===== ACTIVE NAV LINK HIGHLIGHT ON SCROLL =====
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  const highlightNav = () => {
    const scrollPos = window.scrollY + 200;
    sections.forEach((section) => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');

      if (scrollPos >= top && scrollPos < top + height) {
        navLinks.forEach((link) => {
          link.classList.remove('active');
          if (link.getAttribute('href') === '#' + id) {
            link.classList.add('active');
          }
        });
      }
    });
  };

  window.addEventListener('scroll', highlightNav, { passive: true });

  // ===== FAQ ACCORDION =====
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach((item) => {
    const question = item.querySelector('.faq-item__q');
    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      // Close all other items
      faqItems.forEach((other) => {
        if (other !== item) {
          other.classList.remove('open');
          other.querySelector('.faq-item__q').setAttribute('aria-expanded', 'false');
        }
      });

      // Toggle current
      if (isOpen) {
        item.classList.remove('open');
        question.setAttribute('aria-expanded', 'false');
      } else {
        item.classList.add('open');
        question.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // ===== PRODUCTS ACCORDION CAROUSEL =====
  const accordion = document.getElementById('products-accordion');
  if (accordion) {
    const cards = accordion.querySelectorAll('.pac-card');
    let activeIndex = 0;
    let autoTimer = null;
    const INTERVAL = 4000; // 4 seconds auto-rotation

    const setActive = (index) => {
      cards.forEach((card, i) => {
        if (i === index) {
          card.classList.add('pac-card--active');
        } else {
          card.classList.remove('pac-card--active');
        }
      });
      activeIndex = index;
    };

    const nextCard = () => {
      const next = (activeIndex + 1) % cards.length;
      setActive(next);
    };

    const startAuto = () => {
      stopAuto();
      autoTimer = setInterval(nextCard, INTERVAL);
    };

    const stopAuto = () => {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    };

    // Hover & Click to activate
    cards.forEach((card, i) => {
      card.addEventListener('mouseenter', () => {
        setActive(i);
      });

      card.addEventListener('click', (e) => {
        // Don't switch cards when clicking the CTA button
        if (e.target.closest('.pac-card__btn')) return;
        setActive(i);
        stopAuto();
        startAuto(); // restart timer from the clicked card
      });
    });

    // Pause on hover, resume on leave
    accordion.addEventListener('mouseenter', stopAuto);
    accordion.addEventListener('mouseleave', startAuto);

    // Start auto-rotation
    startAuto();
  }

  // ===== SMOOTH SCROLL FOR ANCHOR LINKS =====
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (targetId === '#') return;

      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        const offset = 120; // account for fixed nav
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

  // ===== PARALLAX EFFECT ON HERO IMAGES =====
  const heroImages = document.querySelectorAll('.hero__img');

  const handleParallax = () => {
    const scrollY = window.scrollY;
    if (scrollY > 800) return; // Only apply near the top for performance

    heroImages.forEach((img, index) => {
      const speed = index === 0 ? 0.05 : 0.08;
      const yOffset = scrollY * speed;
      img.style.transform = `translateY(${yOffset}px)`;
    });
  };

  window.addEventListener('scroll', handleParallax, { passive: true });

  // ===== COUNTER / NUMBER ANIMATION (for any future use) =====
  const animateValue = (element, start, end, duration) => {
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      element.textContent = Math.floor(progress * (end - start) + start);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  };

  // ===== REASON CAROUSEL WITH PREV/NEXT & SWIPE =====
  const reasonCarousel = document.getElementById('reason-carousel');
  const reasonPrev = document.getElementById('reason-prev');
  const reasonNext = document.getElementById('reason-next');

  if (reasonCarousel) {
    const updateNavButtons = () => {
      const maxScroll = reasonCarousel.scrollWidth - reasonCarousel.clientWidth;
      if (reasonPrev) {
        reasonPrev.disabled = reasonCarousel.scrollLeft <= 8;
      }
      if (reasonNext) {
        reasonNext.disabled = reasonCarousel.scrollLeft >= maxScroll - 8;
      }
    };

    const getScrollStep = () => {
      const firstCard = reasonCarousel.querySelector('.reason-card');
      if (firstCard) {
        const style = window.getComputedStyle(reasonCarousel);
        const gap = parseInt(style.gap || '24', 10);
        return firstCard.offsetWidth + gap;
      }
      return 360;
    };

    if (reasonNext) {
      reasonNext.addEventListener('click', () => {
        const step = getScrollStep();
        reasonCarousel.scrollBy({ left: step, behavior: 'smooth' });
      });
    }

    if (reasonPrev) {
      reasonPrev.addEventListener('click', () => {
        const step = getScrollStep();
        reasonCarousel.scrollBy({ left: -step, behavior: 'smooth' });
      });
    }

    reasonCarousel.addEventListener('scroll', updateNavButtons, { passive: true });
    // Initial check
    updateNavButtons();
    window.addEventListener('resize', updateNavButtons);

    // Mouse drag / swipe support
    let isDown = false;
    let startX = 0;
    let scrollStart = 0;

    reasonCarousel.addEventListener('mousedown', (e) => {
      isDown = true;
      reasonCarousel.classList.add('is-dragging');
      startX = e.pageX - reasonCarousel.offsetLeft;
      scrollStart = reasonCarousel.scrollLeft;
    });

    window.addEventListener('mouseup', () => {
      if (isDown) {
        isDown = false;
        reasonCarousel.classList.remove('is-dragging');
        updateNavButtons();
      }
    });

    reasonCarousel.addEventListener('mouseleave', () => {
      if (isDown) {
        isDown = false;
        reasonCarousel.classList.remove('is-dragging');
        updateNavButtons();
      }
    });

    reasonCarousel.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - reasonCarousel.offsetLeft;
      const walk = (x - startX) * 1.6;
      reasonCarousel.scrollLeft = scrollStart - walk;
    });
  }

  // ===== LAZY REVEAL SECTIONS WITH STAGGER =====
  const staggerSections = document.querySelectorAll('.products__grid, .careers__tiles, .instagram__grid');

  const staggerObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const children = entry.target.children;
          Array.from(children).forEach((child, index) => {
            setTimeout(() => {
              child.style.opacity = '1';
              child.style.transform = 'translateY(0)';
            }, index * 100);
          });
          staggerObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  staggerSections.forEach((section) => staggerObserver.observe(section));

  // ===== PILLAR ITEMS HOVER EFFECT =====
  const pillarItems = document.querySelectorAll('.pillar-item');
  pillarItems.forEach((item) => {
    item.addEventListener('mouseenter', () => {
      item.querySelector('.pillar-name').style.transform = 'translateX(8px)';
      item.querySelector('.pillar-name').style.transition = 'transform 0.3s ease';
    });
    item.addEventListener('mouseleave', () => {
      item.querySelector('.pillar-name').style.transform = 'translateX(0)';
    });
  });

  // ===== SCROLL PROGRESS INDICATOR (subtle) =====
  const progressBar = document.createElement('div');
  progressBar.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    height: 3px;
    background: linear-gradient(90deg, #36381b, #8b8b5e);
    z-index: 10001;
    transition: width 0.1s linear;
    width: 0%;
  `;
  document.body.appendChild(progressBar);

  const updateProgress = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = (scrollTop / docHeight) * 100;
    progressBar.style.width = progress + '%';
  };

  window.addEventListener('scroll', updateProgress, { passive: true });

  // ===== HERO DISHES PARALLAX ON HOVER / MOUSEMOVE =====
  const heroSection = document.querySelector('.hero');
  const heroDishes = document.querySelectorAll('.hero__img');

  if (heroSection && heroDishes.length) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let isHovered = false;
    let animFrame = null;

    const animateDishes = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      heroDishes.forEach((dish) => {
        const factorX = parseFloat(dish.dataset.factorX || 20);
        const factorY = parseFloat(dish.dataset.factorY || 20);
        const tx = currentX * factorX;
        const ty = currentY * factorY;
        dish.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      });

      if (isHovered || Math.abs(targetX - currentX) > 0.005 || Math.abs(targetY - currentY) > 0.005) {
        animFrame = requestAnimationFrame(animateDishes);
      } else {
        animFrame = null;
      }
    };

    heroSection.addEventListener('mousemove', (e) => {
      const rect = heroSection.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      isHovered = true;
      if (!animFrame) {
        animFrame = requestAnimationFrame(animateDishes);
      }
    });

    heroSection.addEventListener('mouseleave', () => {
      targetX = 0;
      targetY = 0;
      isHovered = false;
      if (!animFrame) {
        animFrame = requestAnimationFrame(animateDishes);
      }
    });
  }

  // ===== OPENING FORM SUBMISSION =====
  const openingForm = document.querySelector('.opening__form');
  if (openingForm) {
    openingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = openingForm.querySelector('.opening__input');
      const btn = openingForm.querySelector('.opening__btn');
      if (input && input.value) {
        const originalText = btn.innerHTML;
        btn.innerHTML = 'THANK YOU! ✦';
        btn.style.opacity = '0.9';
        input.value = '';
        setTimeout(() => {
          btn.innerHTML = originalText;
          btn.style.opacity = '1';
        }, 3000);
      }
    });
  }

  // ===== INITIAL TRIGGER =====
  handleScroll();
  updateProgress();
});
