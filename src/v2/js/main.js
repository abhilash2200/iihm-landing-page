const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. Deferred Hero Ambient Video (keeps preview image visible on initial paint)
const heroVideo = document.getElementById('hero-ambient-video');
if (heroVideo?.dataset.src && !reducedMotion && !navigator.connection?.saveData) {
  const showHeroVideo = () => {
    heroVideo.dataset.ready = 'true';
  };

  requestAnimationFrame(() => {
    const src = heroVideo.dataset.src;
    if (!src) return;
    heroVideo.defaultMuted = true;
    heroVideo.muted = true;
    heroVideo.playsInline = true;
    heroVideo.src = src;
    delete heroVideo.dataset.src;
    heroVideo.addEventListener('playing', showHeroVideo, { once: true });
    heroVideo.play().then(() => {
      if (!heroVideo.paused) showHeroVideo();
    }).catch(() => {});
  });
}

// 2. Sticky Header & Mobile CTA Bar Visibility (IntersectionObserver, no scroll listener)
const heroSection = document.getElementById('hero');
const stickyNav = document.getElementById('sticky-nav');
const mobileBar = document.getElementById('mobile-cta-bar');
const heroFormCard = document.querySelector('.hero-glass-form-card');

if ('IntersectionObserver' in window) {
  if (heroSection && stickyNav) {
    new IntersectionObserver(([entry]) => {
      const show = !entry.isIntersecting;
      stickyNav.classList.toggle('show', show);
      stickyNav.inert = !show;
      stickyNav.setAttribute('aria-hidden', String(!show));
    }, { threshold: 0.25 }).observe(heroSection);
  }

  if (heroFormCard && mobileBar) {
    new IntersectionObserver(([entry]) => {
      const show = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
      mobileBar.classList.toggle('show', show);
      mobileBar.inert = !show;
    }, { threshold: 0 }).observe(heroFormCard);
  }
}

// 3. Interactive Course Tabs
const tabs = {
  bachelor: { btn: document.getElementById('tab-bachelor-btn'), pane: document.getElementById('pane-bachelor') },
  masters: { btn: document.getElementById('tab-masters-btn'), pane: document.getElementById('pane-masters') },
  diploma: { btn: document.getElementById('tab-diploma-btn'), pane: document.getElementById('pane-diploma') },
};

function switchTab(target) {
  if (!tabs[target]) return;
  for (const [key, { btn, pane }] of Object.entries(tabs)) {
    const active = key === target;
    btn?.classList.toggle('active', active);
    btn?.setAttribute('aria-selected', String(active));
    pane?.classList.toggle('active', active);
  }
}

Object.entries(tabs).forEach(([key, { btn }]) => btn?.addEventListener('click', () => switchTab(key)));
document.querySelectorAll('[data-tab]').forEach((link) => {
  link.addEventListener('click', () => switchTab(link.dataset.tab));
});

// 4. Accessible Modals & Mobile Menu
let lastFocusedEl = null;

function openOverlay(overlay, focusTarget) {
  if (!overlay) return;
  lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  overlay.inert = false;
  overlay.setAttribute('aria-hidden', 'false');
  overlay.classList.add('active');
  if (focusTarget) setTimeout(() => focusTarget.focus(), 120);
}

function closeOverlay(overlay) {
  if (!overlay) return;
  overlay.classList.remove('active');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.inert = true;
  lastFocusedEl?.focus();
  lastFocusedEl = null;
}

const admissionModal = document.getElementById('admission-modal');
const modalCourseSelect = document.getElementById('modal-course-select');
const portalForm = document.getElementById('portal-modal-form');
const modalSuccessState = document.getElementById('modal-success-state');
const modalSubmitBtn = document.getElementById('modal-submit-btn');

const modalSubmitError = document.getElementById('modal-submit-error');
let pendingDownloadUrl = '';

function triggerPdfDownload(url) {
  if (!url) return;
  const link = document.createElement('a');
  link.href = url;
  link.download = url.split('/').pop() || 'IndianIHM-Placement-Brochure-F_compressed.pdf';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function closeAdmissionModal() {
  closeOverlay(admissionModal);
  pendingDownloadUrl = '';
  setTimeout(() => {
    portalForm?.reset();
    portalForm?.querySelectorAll('.user-invalid-fallback').forEach((el) => el.classList.remove('user-invalid-fallback'));
    if (modalSubmitError) {
      modalSubmitError.textContent = '';
      modalSubmitError.classList.add('hidden');
    }
    if (portalForm) portalForm.style.display = 'flex';
    modalSuccessState?.classList.remove('active');
    if (modalSubmitBtn) {
      modalSubmitBtn.disabled = false;
      modalSubmitBtn.textContent = 'Submit Application →';
    }
  }, 250);
}

document.querySelectorAll('.open-modal-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    const course = btn.getAttribute('data-preset') || '';
    const title = btn.getAttribute('data-modal-title') || btn.textContent.trim();
    pendingDownloadUrl = btn.getAttribute('data-download-url') || '';
    if (modalCourseSelect) {
      modalCourseSelect.value = course;
      modalCourseSelect.classList.remove('user-invalid-fallback');
      modalCourseSelect.setAttribute('aria-invalid', 'false');
    }
    const heading = document.getElementById('modal-head');
    if (heading) heading.textContent = title || 'Apply Now';
    openOverlay(admissionModal, document.getElementById('modal-name'));
  });
});

// 3b. Mobile Flipping CTA Card (flips every 2 seconds)
const mobileFlipCta = document.getElementById('mobile-flip-cta');
if (mobileFlipCta && !reducedMotion) {
  const frontFace = mobileFlipCta.querySelector('[data-flip-face="front"]');
  const backFace = mobileFlipCta.querySelector('[data-flip-face="back"]');
  const syncFlipFaces = (flipped) => {
    frontFace?.classList.toggle('pointer-events-none', flipped);
    backFace?.classList.toggle('pointer-events-none', !flipped);
    frontFace?.setAttribute('aria-hidden', String(flipped));
    backFace?.setAttribute('aria-hidden', String(!flipped));
  };
  syncFlipFaces(false);
  setInterval(() => {
    if (admissionModal?.classList.contains('active')) return;
    const flipped = mobileFlipCta.classList.toggle('is-flipped');
    syncFlipFaces(flipped);
  }, 2000);
}

document.getElementById('modal-bg-close')?.addEventListener('click', closeAdmissionModal);
document.getElementById('modal-x-close')?.addEventListener('click', closeAdmissionModal);
document.getElementById('modal-done-btn')?.addEventListener('click', closeAdmissionModal);

const videoModal = document.getElementById('video-modal');
const lightboxIframe = document.getElementById('lightbox-iframe');
const lightboxIframeContainer = document.getElementById('lightbox-iframe-container');
const lightboxVideo = document.getElementById('lightbox-video');
const lightboxVideoContainer = document.getElementById('lightbox-video-container');
const videoModalTitle = document.getElementById('video-modal-title');
const videoModalClose = document.getElementById('video-modal-close');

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
    document.querySelectorAll('.vt-video-player').forEach((v) => v.pause());
    const url = btn.getAttribute('data-video-url') || 'https://www.youtube.com/embed/am8xYiqCmZ4?autoplay=1';
    const title = btn.getAttribute('data-video-title') || 'The Indian Institute of Hotel Management';
    if (videoModalTitle) videoModalTitle.textContent = title;

    if (url.includes('.mp4')) {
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
  });
});

document.getElementById('video-modal-bg')?.addEventListener('click', closeVideoModal);
videoModalClose?.addEventListener('click', closeVideoModal);

const mobileMenu = document.getElementById('mobile-menu');
const closeMenuBtn = document.getElementById('close-menu-btn');
document.querySelectorAll('#open-menu-btn, .open-menu-btn').forEach((btn) => {
  btn.addEventListener('click', () => openOverlay(mobileMenu, closeMenuBtn));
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

// 5. Accessible Form Validation & Submission
function checkField(el, forceShow = false) {
  if (!el.matches?.('input, select')) return true;
  const val = el.value.trim();

  if (el.name === 'name' || el.name === 'location') {
    const trimmed = val.length;
    el.setCustomValidity((el.value.length > 0 && trimmed < 2) ? 'Enter at least 2 characters.' : '');
  } else if (el.type === 'tel' || el.name === 'phone') {
    const digits = val.replace(/\D/g, '');
    el.setCustomValidity(val && digits.length !== 10 ? 'Enter a valid 10-digit number.' : '');
  } else if (el.type === 'email' || el.name === 'email') {
    el.setCustomValidity(val && !EMAIL_RE.test(val) ? 'Enter a valid email address.' : '');
  }

  const invalid = !el.validity.valid && (forceShow || el.matches(':user-invalid') || el.classList.contains('user-invalid-fallback'));
  el.classList.toggle('user-invalid-fallback', invalid);
  el.setAttribute('aria-invalid', String(invalid));

  const errorId = el.dataset.error;
  if (errorId) {
    if (invalid) el.setAttribute('aria-describedby', errorId);
    else el.removeAttribute('aria-describedby');
  }
  return el.validity.valid;
}

document.addEventListener('blur', (e) => {
  if (e.target.matches?.('form input, form select')) checkField(e.target, !e.target.validity.valid);
}, true);

document.addEventListener('input', (e) => {
  if (e.target.matches?.('form input') && e.target.classList.contains('user-invalid-fallback')) {
    checkField(e.target, false);
  }
});

document.addEventListener('change', (e) => {
  if (e.target.matches?.('form select')) checkField(e.target, false);
});

const FORM_PROXY_URL = 'leads.php';

function normalizePhone(rawPhone) {
  return (rawPhone || '').replace(/\D/g, '');
}

function getAttribution() {
  const search = new URLSearchParams(window.location.search);
  const param = (key) => search.get(key)?.trim() || '';
  return {
    utm_source: param('utm_source'),
    utm_medium: param('utm_medium'),
    utm_campaign: param('utm_campaign'),
    utm_term: param('utm_term'),
    utm_content: param('utm_content'),
    gclid: param('gclid'),
    fbclid: param('fbclid'),
    referrer: document.referrer || '',
    landing_page: window.location.href,
  };
}

function bindForm({ form, nameInput, phoneInput, emailInput, courseInput, locationInput, submitBtn, labelEl, busyText, errorBox, shouldDownload }) {
  const idleText = labelEl?.textContent || '';

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    let firstInvalid = null;
    for (const el of form.elements) {
      if (el.matches?.('input, select') && !checkField(el, true) && !firstInvalid) {
        firstInvalid = el;
      }
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    if (errorBox) {
      errorBox.textContent = '';
      errorBox.classList.add('hidden');
    }
    if (submitBtn) submitBtn.disabled = true;
    if (labelEl) labelEl.textContent = busyText;

    const fullName = nameInput?.value.trim() || '';
    const email = emailInput?.value.trim() || '';
    const programme = courseInput?.value.trim() || '';
    const location = locationInput?.value.trim() || '';
    const phone = normalizePhone(phoneInput?.value || '');

    const payload = {
      version: 1,
      data: {
        full_name: fullName,
        ...(email ? { email } : {}),
        ph_no: phone,
        location,
        programme,
      },
      attribution: getAttribution(),
    };

    try {
      const response = await fetch(FORM_PROXY_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || result?.success === false) {
        throw new Error(result?.message || result?.error || 'Unable to submit your enquiry right now.');
      }

      const firstName = fullName.split(/\s+/)[0] || '';
      const downloadUrl = shouldDownload && pendingDownloadUrl ? pendingDownloadUrl : '';
      try {
        sessionStorage.setItem('iihm_thankyou', JSON.stringify({ name: firstName, course: programme, downloadUrl }));
      } catch {}

      if (downloadUrl) {
        pendingDownloadUrl = '';
        triggerPdfDownload(downloadUrl);
        setTimeout(() => {
          window.location.href = 'thank-you.html';
        }, 600);
        return;
      }

      window.location.href = 'thank-you.html';
    } catch (err) {
      if (errorBox) {
        errorBox.textContent = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
        errorBox.classList.remove('hidden');
      }
      if (submitBtn) submitBtn.disabled = false;
      if (labelEl && idleText) labelEl.textContent = idleText;
    }
  });
}

const heroSubmitBtn = document.getElementById('hero-submit-btn');
bindForm({
  form: document.getElementById('hero-admission-form'),
  nameInput: document.getElementById('hero-name'),
  phoneInput: document.getElementById('hero-phone'),
  emailInput: document.getElementById('hero-email'),
  courseInput: document.querySelector('.hero-course'),
  locationInput: document.getElementById('hero-location'),
  submitBtn: heroSubmitBtn,
  labelEl: heroSubmitBtn?.querySelector('span'),
  busyText: 'Submitting...',
  errorBox: document.getElementById('hero-submit-error'),
});

bindForm({
  form: portalForm,
  nameInput: document.getElementById('modal-name'),
  phoneInput: document.getElementById('modal-phone'),
  emailInput: document.getElementById('modal-email'),
  courseInput: modalCourseSelect,
  locationInput: document.getElementById('modal-location'),
  submitBtn: modalSubmitBtn,
  labelEl: modalSubmitBtn,
  busyText: 'Sending Application...',
  errorBox: modalSubmitError,
  shouldDownload: true,
});
