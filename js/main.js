/**
 * Single integration placeholder for all foundation forms and donations.
 * Replace the body below with your payment gateway (Stripe/Donorbox) or backend API call.
 * @param {'donation'|'volunteer'|'partner'|'contact'|'newsletter'|'event-rsvp'} actionType
 * @param {Record<string, unknown>} payload
 * @returns {Promise<{ok: boolean, referenceId: string, message: string}>}
 */
export async function submitFoundationAction(actionType, payload) {
  console.info('[Foundation Action Hook]', actionType, payload);
  await new Promise((resolve) => setTimeout(resolve, 180));
  return {
    ok: true,
    referenceId: `HCF-${Date.now().toString(36).toUpperCase()}`,
    message: 'Request recorded. Wire submitFoundationAction() in js/main.js to your live gateway.'
  };
}

function showStatus(el, ok, message) {
  if (!el) return;
  el.hidden = false;
  el.className = `form-status ${ok ? 'is-success' : 'is-error'}`;
  el.textContent = message;
}

function initMobileMenu() {
  const btn = document.querySelector('[data-menu-toggle]');
  const drawer = document.getElementById('mobile-nav');
  if (!btn || !drawer) return;

  btn.addEventListener('click', () => {
    const isOpen = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!isOpen));
    drawer.hidden = isOpen;
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !drawer.hidden) {
      btn.setAttribute('aria-expanded', 'false');
      drawer.hidden = true;
      btn.focus();
    }
  });
}

function initProgramFilters() {
  const buttons = document.querySelectorAll('[data-filter-btn]');
  const cards = document.querySelectorAll('[data-program-category]');
  if (!buttons.length || !cards.length) return;

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const selected = button.getAttribute('data-filter-btn');
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      cards.forEach((card) => {
        const category = card.getAttribute('data-program-category');
        card.hidden = selected !== 'all' && category !== selected;
      });
    });
  });
}

function initStatCounters() {
  const counters = document.querySelectorAll('[data-count]');
  if (!counters.length) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const formatValue = (el, val) => {
    const prefix = el.getAttribute('data-prefix') || '';
    const suffix = el.getAttribute('data-suffix') || '';
    el.textContent = `${prefix}${Math.round(val).toLocaleString()}${suffix}`;
  };

  if (reducedMotion || !('IntersectionObserver' in window)) {
    counters.forEach((el) => formatValue(el, Number(el.getAttribute('data-count'))));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.getAttribute('data-count'));
        const start = performance.now();
        const duration = 700;

        const step = (now) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          formatValue(el, target * eased);
          if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        observer.unobserve(el);
      });
    },
    { threshold: 0.25 }
  );

  counters.forEach((el) => observer.observe(el));
}

function initDonateFlow() {
  const form = document.getElementById('donate-form');
  if (!form) return;

  const freqBtns = form.querySelectorAll('[data-frequency]');
  const amountBtns = form.querySelectorAll('[data-amount]');
  const customInput = document.getElementById('custom-amount');
  const programSelect = document.getElementById('donate-program');
  const impactNote = document.getElementById('donate-impact-note');
  const submitBtn = document.getElementById('donate-submit');
  const statusEl = document.getElementById('donate-status');

  const state = {
    frequency: 'one-time',
    amount: 50
  };

  const impactCopy = {
    25: '$25 supplies two neighborhood pantry meal kits for local families.',
    50: '$50 funds four weeks of youth reading materials and mentor sessions.',
    100: '$100 covers workshop tools and safety gear for an adult apprentice.',
    250: '$250 sustains a classroom literacy corner for an entire semester.'
  };

  const params = new URLSearchParams(window.location.search);
  const presetProgram = params.get('program');
  if (presetProgram && programSelect) {
    const match = Array.from(programSelect.options).find((o) => o.value === presetProgram);
    if (match) programSelect.value = presetProgram;
  }

  const syncUi = () => {
    const labelFreq = state.frequency === 'monthly' ? 'Monthly' : 'One-Time';
    submitBtn.textContent = `Complete $${state.amount} ${labelFreq} Gift`;
    impactNote.textContent =
      impactCopy[state.amount] ||
      `$${state.amount} directly supports community-led education and neighborhood resilience.`;
  };

  freqBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.frequency = btn.getAttribute('data-frequency');
      freqBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      syncUi();
    });
  });

  amountBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.amount = Number(btn.getAttribute('data-amount'));
      amountBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (customInput) customInput.value = '';
      syncUi();
    });
  });

  if (customInput) {
    customInput.addEventListener('input', () => {
      const value = Number(customInput.value);
      amountBtns.forEach((b) => b.setAttribute('aria-pressed', 'false'));
      if (value >= 5) {
        state.amount = Math.round(value);
        syncUi();
      }
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    if (!state.amount || state.amount < 5) {
      showStatus(statusEl, false, 'Please select or enter a gift amount of at least $5.');
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    const result = await submitFoundationAction('donation', {
      ...data,
      frequency: state.frequency,
      amountUsd: state.amount
    });

    showStatus(
      statusEl,
      result.ok,
      `Thank you, ${data.donorName}. Your $${state.amount} ${state.frequency} pledge (Ref: ${result.referenceId}) was passed to the donation handler.`
    );
  });

  syncUi();
}

function initInvolveTabs() {
  const tabs = document.querySelectorAll('[data-involve-tab]');
  const panels = document.querySelectorAll('[data-involve-panel]');
  if (!tabs.length || !panels.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-involve-tab');
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      panels.forEach((panel) => {
        panel.hidden = panel.getAttribute('data-involve-panel') !== target;
      });
    });
  });
}

function initStandardForms() {
  const forms = document.querySelectorAll('form[data-action-type]');
  forms.forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const actionType = form.getAttribute('data-action-type');
      const statusEl = form.querySelector('.form-status');
      const payload = Object.fromEntries(new FormData(form).entries());
      const result = await submitFoundationAction(actionType, payload);

      showStatus(
        statusEl,
        result.ok,
        `Thank you! Confirmation ${result.referenceId}: ${result.message}`
      );
      if (result.ok) form.reset();
    });
  });

  const rsvpBtns = document.querySelectorAll('[data-event-rsvp]');
  rsvpBtns.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const eventName = btn.getAttribute('data-event-rsvp');
      const result = await submitFoundationAction('event-rsvp', { eventName });
      if (result.ok) {
        btn.textContent = `Registered (${result.referenceId})`;
        btn.disabled = true;
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initProgramFilters();
  initStatCounters();
  initDonateFlow();
  initInvolveTabs();
  initStandardForms();
});
