(() => {
  'use strict';

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onPageReady = (fn) => {
    if (document.readyState === 'complete') {
      fn();
    } else {
      window.addEventListener('load', fn, { once: true });
    }
  };

  // ==========================================================================
  // 1. DEFERRED SMOOTH SCROLL (LENIS)
  // ==========================================================================
  let lenis = null;
  let rafId = null;

  function stopLenis() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }
  }

  async function initLenis() {
    if (reducedMotionQuery.matches || lenis) return;
    try {
      const { default: Lenis } = await import('https://cdn.jsdelivr.net/npm/lenis@1.1.18/+esm');
      if (reducedMotionQuery.matches) return;
      lenis = new Lenis({ smoothWheel: true, duration: 1.2 });
      const raf = (t) => {
        if (!lenis) return;
        lenis.raf(t);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    } catch (err) {
      console.warn('Lenis init skipped:', err);
    }
  }

  onPageReady(() => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => initLenis(), { timeout: 1500 });
    } else {
      setTimeout(initLenis, 100);
    }
  });

  function lockScroll() {
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
  }

  function unlockScroll() {
    lenis?.start();
    document.documentElement.style.removeProperty('overflow');
  }

  // ==========================================================================
  // 2. HERO AMBIENT VIDEO (LOADS AFTER INITIAL PREVIEW IMAGE VIEW)
  // ==========================================================================
  const heroSection = document.getElementById('hero');
  const heroInner = document.getElementById('hero-bg-inner');
  const heroVideo = document.getElementById('hero-ambient-video');

  function loadHeroVideo() {
    if (!heroVideo) return;
    if (reducedMotionQuery.matches || navigator.connection?.saveData) return;

    if (heroVideo.dataset.src) {
      heroVideo.src = heroVideo.dataset.src;
      delete heroVideo.dataset.src;
      heroVideo.muted = true;
      heroVideo.addEventListener('playing', () => heroVideo.classList.add('is-ready'), { once: true });
      heroVideo.play().catch(() => {});

      if ('IntersectionObserver' in window && heroSection) {
        const heroObserver = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && !reducedMotionQuery.matches) {
              heroVideo.play().catch(() => {});
            } else {
              heroVideo.pause();
            }
          }
        }, { threshold: 0.05 });
        heroObserver.observe(heroSection);
      }
    } else if (heroVideo.src) {
      heroVideo.play().catch(() => {});
    }
  }

  onPageReady(() => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(loadHeroVideo, { timeout: 1200 });
    } else {
      setTimeout(loadHeroVideo, 150);
    }
  });

  reducedMotionQuery.addEventListener('change', (e) => {
    if (e.matches) {
      stopLenis();
      if (heroVideo) {
        heroVideo.pause();
        heroVideo.classList.remove('is-ready');
      }
    } else {
      initLenis();
      loadHeroVideo();
    }
  });

  // ==========================================================================
  // 3. COMBINED rAF-THROTTLED SCROLL UI (PARALLAX + STICKY NAV + MOBILE BAR)
  // ==========================================================================
  const stickyNav = document.getElementById('sticky-nav');
  const mobileBar = document.getElementById('mobile-cta-bar');
  const heroFormCard = document.querySelector('.hero-glass-form-card');
  let scrollTicking = false;

  function updateOnScroll() {
    scrollTicking = false;
    const y = window.scrollY;
    const heroRect = heroSection ? heroSection.getBoundingClientRect() : null;
    const formRect = heroFormCard ? heroFormCard.getBoundingClientRect() : null;
    const heroHeight = heroSection ? heroSection.offsetHeight : 600;

    if (heroInner && heroRect && !reducedMotionQuery.matches) {
      const progress = Math.min(1, Math.max(0, -heroRect.top / (heroRect.height || 1)));
      heroInner.style.transform = `translate3d(0, ${progress * 14}%, 0)`;
    }

    if (stickyNav) {
      const showSticky = y > heroHeight * 0.6;
      stickyNav.classList.toggle('show', showSticky);
      stickyNav.inert = !showSticky;
      stickyNav.setAttribute('aria-hidden', showSticky ? 'false' : 'true');
    }

    if (mobileBar && formRect) {
      const showMobileBar = formRect.bottom < 0;
      mobileBar.classList.toggle('show', showMobileBar);
      mobileBar.inert = !showMobileBar;
    }
  }

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateOnScroll);
    }
  }, { passive: true });
  updateOnScroll();

  // ==========================================================================
  // 4. INTERACTIVE COURSE TABS
  // ==========================================================================
  const tabs = {
    bachelor: {
      btn: document.getElementById('tab-bachelor-btn'),
      pane: document.getElementById('pane-bachelor'),
    },
    masters: {
      btn: document.getElementById('tab-masters-btn'),
      pane: document.getElementById('pane-masters'),
    },
    diploma: {
      btn: document.getElementById('tab-diploma-btn'),
      pane: document.getElementById('pane-diploma'),
    },
  };

  function switchTab(target) {
    if (!tabs[target]) return;
    for (const [key, { btn, pane }] of Object.entries(tabs)) {
      const isActive = key === target;
      if (btn) {
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      }
      if (pane) {
        pane.classList.toggle('active', isActive);
      }
    }
  }

  for (const [key, { btn }] of Object.entries(tabs)) {
    btn?.addEventListener('click', () => switchTab(key));
  }

  document.querySelectorAll('[data-tab]').forEach((link) => {
    link.addEventListener('click', () => {
      switchTab(link.dataset.tab);
    });
  });

  // ==========================================================================
  // 5. SHARED ADMISSION FORM SUBMISSION HANDLER
  // ==========================================================================
  function bindAdmissionForm({ form, nameInput, courseInput, submitBtn, submitLabelEl, submittingText, successBox, successTextEl, buildMessage }) {
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = nameInput?.value.trim() || '';
      const course = courseInput?.value || '';

      if (submitBtn) submitBtn.disabled = true;
      if (submitLabelEl) submitLabelEl.textContent = submittingText;

      setTimeout(() => {
        form.style.display = 'none';
        successBox?.classList.add('active');
        const firstName = name.split(' ')[0] || 'there';
        if (successTextEl) {
          successTextEl.textContent = buildMessage(firstName, course);
        }
      }, 600);
    });
  }

  const heroSubmitBtn = document.getElementById('hero-submit-btn');
  bindAdmissionForm({
    form: document.getElementById('hero-admission-form'),
    nameInput: document.getElementById('hero-name'),
    courseInput: document.getElementById('hero-course'),
    submitBtn: heroSubmitBtn,
    submitLabelEl: heroSubmitBtn?.querySelector('span'),
    submittingText: 'Submitting...',
    successBox: document.getElementById('hero-form-success'),
    successTextEl: document.getElementById('hero-success-text'),
    buildMessage: (firstName, course) =>
      `Thank you, ${firstName}! Our Admissions Dean will call you with details and syllabus for ${course} shortly.`,
  });

  // ==========================================================================
  // 6. ACCESSIBLE MODALS (ADMISSION + VIDEO LIGHTBOX) & MOBILE MENU
  // ==========================================================================
  let lastFocusedEl = null;

  const admissionModal = document.getElementById('admission-modal');
  const modalCourseSelect = document.getElementById('modal-course-select');
  const portalForm = document.getElementById('portal-modal-form');
  const modalSuccessState = document.getElementById('modal-success-state');
  const modalSubmitBtn = document.getElementById('modal-submit-btn');

  bindAdmissionForm({
    form: portalForm,
    nameInput: document.getElementById('modal-name'),
    courseInput: modalCourseSelect,
    submitBtn: modalSubmitBtn,
    submitLabelEl: modalSubmitBtn,
    submittingText: 'Sending Application...',
    successBox: modalSuccessState,
    successTextEl: document.getElementById('modal-success-text'),
    buildMessage: (firstName, course) =>
      `Thanks, ${firstName}! We have received your application for ${course}. Our admissions office will get in touch shortly.`,
  });

  function openOverlay(overlay, focusTarget) {
    if (!overlay) return;
    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    overlay.inert = false;
    overlay.setAttribute('aria-hidden', 'false');
    overlay.classList.add('active');
    lockScroll();
    if (focusTarget) {
      setTimeout(() => focusTarget.focus(), 150);
    }
  }

  function closeOverlay(overlay) {
    if (!overlay) return;
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;
    unlockScroll();
    lastFocusedEl?.focus();
    lastFocusedEl = null;
  }

  function openModalWithCourse(courseName = null, modalTitle = null) {

    if (courseName && modalCourseSelect) {
        modalCourseSelect.value = courseName;
    }

    const modalHeading = document.getElementById('modal-head');

    if (modalHeading) {
        modalHeading.textContent = modalTitle || 'Apply Now';
    }

    openOverlay(admissionModal, document.getElementById('modal-name'));
}

  // AUTO OPEN ADMISSION POPUP AFTER 4 SECONDS
onPageReady(() => {
    setTimeout(() => {
        if (
            admissionModal &&
            !admissionModal.classList.contains('active')
        ) {
            openModalWithCourse();
        }
    }, 4000);
});

  function closeAdmissionModal() {
    closeOverlay(admissionModal);
    setTimeout(() => {
      portalForm?.reset();
      if (portalForm) portalForm.style.display = 'flex';
      modalSuccessState?.classList.remove('active');
      if (modalSubmitBtn) {
        modalSubmitBtn.disabled = false;
        modalSubmitBtn.textContent = 'Submit Application →';
      }
    }, 300);
  }

  document.querySelectorAll('.open-modal-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();

        const course = btn.getAttribute('data-preset');
        const title = btn.getAttribute('data-modal-title') || btn.textContent.trim();

        openModalWithCourse(course, title);
    });
});

  document.getElementById('modal-bg-close')?.addEventListener('click', closeAdmissionModal);
  document.getElementById('modal-x-close')?.addEventListener('click', closeAdmissionModal);
  document.getElementById('modal-done-btn')?.addEventListener('click', closeAdmissionModal);

  // Video Lightbox Modal
  const videoModal = document.getElementById('video-modal');
  const lightboxIframe = document.getElementById('lightbox-iframe');
  const lightboxIframeContainer = document.getElementById('lightbox-iframe-container');
  const lightboxVideo = document.getElementById('lightbox-video');
  const lightboxVideoContainer = document.getElementById('lightbox-video-container');
  const videoModalTitle = document.getElementById('video-modal-title');
  const videoModalClose = document.getElementById('video-modal-close');

  function openVideoModal(url, title = 'Indian IHM Video') {
    document.querySelectorAll('.vt-video-player').forEach((v) => v.pause());
    if (videoModalTitle) videoModalTitle.textContent = title;

    const isDirectMp4 = Boolean(url && url.includes('.mp4'));
    if (isDirectMp4) {
      if (lightboxIframeContainer) lightboxIframeContainer.style.display = 'none';
      if (lightboxIframe) lightboxIframe.src = '';
      if (lightboxVideoContainer) lightboxVideoContainer.style.display = 'flex';
      if (lightboxVideo) {
        lightboxVideo.src = url;
        lightboxVideo.play().catch(() => {});
      }
    } else {
      if (lightboxVideoContainer) lightboxVideoContainer.style.display = 'none';
      if (lightboxVideo) {
        lightboxVideo.pause();
        lightboxVideo.src = '';
      }
      if (lightboxIframeContainer) lightboxIframeContainer.style.display = 'block';
      if (lightboxIframe) lightboxIframe.src = url;
    }

    openOverlay(videoModal, videoModalClose);
  }

  function closeVideoModal() {
    closeOverlay(videoModal);
    if (lightboxIframe) lightboxIframe.src = '';
    if (lightboxVideo) {
      lightboxVideo.pause();
      lightboxVideo.src = '';
    }
  }

  document.querySelectorAll('.open-video-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const url = btn.getAttribute('data-video-url') || 'https://www.youtube.com/embed/am8xYiqCmZ4?autoplay=1';
      const title = btn.getAttribute('data-video-title') || 'The Indian Institute of Hotel Management';
      openVideoModal(url, title);
    });
  });

  document.getElementById('video-modal-bg')?.addEventListener('click', closeVideoModal);
  videoModalClose?.addEventListener('click', closeVideoModal);

  // Mobile Menu
  const mobileMenu = document.getElementById('mobile-menu');
  const closeMenuBtn = document.getElementById('close-menu-btn');

  document.getElementById('open-menu-btn')?.addEventListener('click', () => {
    openOverlay(mobileMenu, closeMenuBtn);
  });
  closeMenuBtn?.addEventListener('click', () => closeOverlay(mobileMenu));
  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => closeOverlay(mobileMenu));
  });

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (admissionModal?.classList.contains('active')) closeAdmissionModal();
    if (videoModal?.classList.contains('active')) closeVideoModal();
    if (mobileMenu?.classList.contains('active')) closeOverlay(mobileMenu);
  });

  // ==========================================================================
  // 7. SMOOTH ANCHOR SCROLLING
  // ==========================================================================
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#' || href.length <= 1) return;
      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();
      if (lenis && !reducedMotionQuery.matches) {
        lenis.scrollTo(target, { offset: -20, duration: 1.2 });
      } else {
        target.scrollIntoView({ behavior: reducedMotionQuery.matches ? 'auto' : 'smooth' });
      }
    });
  });

  // ==========================================================================
  // 8. SCROLL REVEAL & STAT COUNT-UP
  // ==========================================================================
  const revealSelectors = [
    '.section-header-center', '.why-choose-content', '.why-choose-media',
    '.course-card', '.mid-cta-inner', '.cta-cutout', '.adv-item', '.adv-visual',
    '.num-tile', '.facility-box', '.industry-speak-card', '.alumni-card', '.footer-cols-grid > *',
  ].join(',');

  if ('IntersectionObserver' in window && !reducedMotionQuery.matches) {
    document.documentElement.classList.add('js-reveal');
    const groups = new Map();
    document.querySelectorAll(revealSelectors).forEach((el) => {
      el.classList.add('reveal');
      const parent = el.parentElement;
      const idx = groups.get(parent) || 0;
      groups.set(parent, idx + 1);
      el.style.setProperty('--d', `${Math.min(idx, 5) * 80}ms`);
    });

    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));
  }

  function countUp(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    if (reducedMotionQuery.matches || Number.isNaN(target)) {
      if (!Number.isNaN(target)) {
        el.textContent = target.toLocaleString('en-IN') + suffix;
      }
      return;
    }

    const start = performance.now();
    const duration = 1400;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-IN') + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  document.querySelectorAll('.hero-proof-stats [data-count]').forEach(countUp);

  if ('IntersectionObserver' in window) {
    const numObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          countUp(entry.target);
          numObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });

    document.querySelectorAll('.num-tile [data-count]').forEach((el) => numObserver.observe(el));
  }

  // ==========================================================================
  // 9. LAZY-LOAD MEDIA FALLBACK (FOR BROWSERS WITHOUT NATIVE VIDEO LAZY LOAD)
  // ==========================================================================
  if (!Object.hasOwn(HTMLMediaElement.prototype, 'loading') && 'IntersectionObserver' in window) {
    const lazyVideos = document.querySelectorAll('video[loading="lazy"]');
    const mediaObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const media = entry.target;
        if (media.dataset.poster) {
          media.poster = media.dataset.poster;
          delete media.dataset.poster;
        }
        if (media.dataset.preload) {
          media.preload = media.dataset.preload;
          delete media.dataset.preload;
        }
        observer.unobserve(media);
      }
    }, { rootMargin: '200px 0px' });

    lazyVideos.forEach((media) => {
      if (media.hasAttribute('poster')) {
        media.dataset.poster = media.getAttribute('poster');
        media.removeAttribute('poster');
      }
      if (media.hasAttribute('preload') && media.getAttribute('preload') !== 'none') {
        media.dataset.preload = media.getAttribute('preload');
      }
      media.preload = 'none';
      mediaObserver.observe(media);
    });
  }

  // ==========================================================================
  // 10. COURSE IMAGE FALLBACK
  // ==========================================================================
  document.querySelectorAll('.course-card-img').forEach((img) => {
    img.addEventListener('error', () => {
      img.src = 'https://indianihm.com/wp-content/uploads/2025/02/Hotel-IMG.webp';
    }, { once: true });
  });
})();


  
  document.addEventListener("DOMContentLoaded", function () {
    const wrappers = document.querySelectorAll(".classic-select-wrapper");

    wrappers.forEach(function (wrapper) {
      const trigger = wrapper.querySelector(".classic-select-trigger");
      const selectedText = wrapper.querySelector(".classic-selected-text");
      const options = wrapper.querySelectorAll(".classic-option");

      // Isi field/wrapper ke andar ka hidden select ya <select name="course"> dhoondhega
      const parentField =
        wrapper.closest(".modal-input-field, .glass-input-group") ||
        wrapper.parentElement;
      const hiddenSelect = parentField
        ? parentField.querySelector("select.sr-only-select, select")
        : null;

      if (!trigger || !selectedText) return;

      // Open / Close toggle
      trigger.addEventListener("click", function (e) {
        e.stopPropagation();

        // Baaki sab open dropdowns band karein
        wrappers.forEach(function (otherWrapper) {
          if (otherWrapper !== wrapper) {
            otherWrapper.classList.remove("is-open");
            const otherTrigger = otherWrapper.querySelector(".classic-select-trigger");
            if (otherTrigger) otherTrigger.setAttribute("aria-expanded", "false");
          }
        });

        const isOpen = wrapper.classList.toggle("is-open");
        trigger.setAttribute("aria-expanded", isOpen);
      });

      // Option click
      options.forEach(function (option) {
        option.addEventListener("click", function (e) {
          e.stopPropagation();
          const value = this.getAttribute("data-value");

          selectedText.textContent = value;

          options.forEach(function (opt) {
            opt.classList.remove("is-selected");
            opt.removeAttribute("aria-selected");
          });

          this.classList.add("is-selected");
          this.setAttribute("aria-selected", "true");

          if (hiddenSelect) {
            hiddenSelect.value = value;
            hiddenSelect.dispatchEvent(new Event("change", { bubbles: true }));
          }

          wrapper.classList.remove("is-open");
          trigger.setAttribute("aria-expanded", "false");
        });
      });

      // Bahar click karne par band ho
      document.addEventListener("click", function (e) {
        if (!wrapper.contains(e.target)) {
          wrapper.classList.remove("is-open");
          trigger.setAttribute("aria-expanded", "false");
        }
      });
    });
  });







  
 




