/* ==========================================================================
   KNOOTIX — Core Interactions, Accessibility & Integrations
   ========================================================================== */
(function () {
  'use strict';

  const WEB3FORMS_KEY = 'db4ec93b-2da2-4505-911e-2a30f8195bf8';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- 1. Theme Persistence --- */
  const html = document.documentElement;
  const savedTheme = localStorage.getItem('knootix-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    html.setAttribute('data-theme', savedTheme);
  }

  function updateThemeButton() {
    const isLight = html.getAttribute('data-theme') === 'light';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
      btn.setAttribute('title', isLight ? 'Switch to dark mode' : 'Switch to light mode');
      const sun = btn.querySelector('.icon-sun');
      const moon = btn.querySelector('.icon-moon');
      if (sun && moon) {
        sun.style.display = isLight ? 'none' : 'block';
        moon.style.display = isLight ? 'block' : 'none';
      }
    });
  }

  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-theme-toggle]');
    if (!toggle) return;
    const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    localStorage.setItem('knootix-theme', next);
    updateThemeButton();
  });

  /* --- 2. Mobile Navigation Drawer --- */
  const menuBtn = document.querySelector('[data-menu-toggle]');
  const drawer = document.getElementById('mobileDrawer');

  function setDrawer(open) {
    if (!menuBtn || !drawer) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', () => {
      const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
      setDrawer(!isOpen);
    });
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawer(false));
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setDrawer(false);
      closeAssistant();
    }
  });

  /* --- 3. Scroll Reveal --- */
  const revealEls = document.querySelectorAll('.reveal');
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px 80px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  }

  /* --- 4. Accessible FAQ Accordion --- */
  document.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const list = btn.closest('.faq-list');
      const willOpen = !item.classList.contains('open');
      if (list) {
        list.querySelectorAll('.faq-item.open').forEach((other) => {
          other.classList.remove('open');
          const ob = other.querySelector('.faq-trigger');
          if (ob) ob.setAttribute('aria-expanded', 'false');
        });
      }
      item.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
    });
  });

  /* --- 5. Portfolio Category Filtering (work.html) --- */
  const filterBtns = document.querySelectorAll('[data-filter]');
  const portfolioCards = document.querySelectorAll('[data-category]');
  if (filterBtns.length && portfolioCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.filter;
        filterBtns.forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        portfolioCards.forEach((card) => {
          const cats = (card.dataset.category || '').split(/\s+/);
          const match = cat === 'all' || cats.includes(cat);
          card.hidden = !match;
        });
      });
    });
  }

  /* --- 6. Insights Search & Category Filter (blogs.html) --- */
  const blogSearch = document.getElementById('blogSearch');
  const blogCatBtns = document.querySelectorAll('[data-blog-filter]');
  const blogCards = document.querySelectorAll('[data-blog-cat]');
  let activeBlogCat = 'all';

  function filterBlogs() {
    const q = (blogSearch ? blogSearch.value : '').trim().toLowerCase();
    let visible = 0;
    blogCards.forEach((card) => {
      const cat = card.dataset.blogCat || '';
      const text = card.textContent.toLowerCase();
      const match = (activeBlogCat === 'all' || cat === activeBlogCat) && (!q || text.includes(q));
      card.hidden = !match;
      if (match) visible++;
    });
    const empty = document.getElementById('blogEmpty');
    if (empty) empty.hidden = visible > 0;
  }

  if (blogSearch) blogSearch.addEventListener('input', filterBlogs);
  blogCatBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeBlogCat = btn.dataset.blogFilter;
      blogCatBtns.forEach((b) => b.classList.toggle('active', b === btn));
      filterBlogs();
    });
  });

  /* --- 7. Contact Form Submission (Web3Forms) --- */
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const status = document.getElementById('formStatus');
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const data = new FormData(contactForm);

      // Honeypot check
      if (data.get('botcheck')) return;

      const name = (data.get('name') || '').trim();
      const email = (data.get('email') || '').trim();
      const service = (data.get('service') || '').trim();
      const message = (data.get('message') || '').trim();

      if (!name || !email || !service || !message) {
        status.className = 'form-status is-error';
        status.textContent = 'Please complete all required fields before submitting.';
        return;
      }

      const originalLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending enquiry...';

      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: WEB3FORMS_KEY,
            subject: `New Project Enquiry (${service}) — Knootix`,
            Name: name,
            Email: email,
            Company: (data.get('company') || 'Not provided').trim(),
            Service: service,
            Budget: data.get('budget') || 'Not specified',
            Timeline: data.get('timeline') || 'Not specified',
            Message: message
          })
        });
        const json = await res.json();
        if (json.success) {
          status.className = 'form-status is-success';
          status.textContent = 'Thank you. Your project enquiry has been received—our team will respond within 24 hours.';
          contactForm.reset();
        } else {
          throw new Error(json.message || 'Submission failed');
        }
      } catch (err) {
        status.className = 'form-status is-error';
        status.textContent = 'We could not send your message right now. Please email knootix@gmail.com or message us on WhatsApp.';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    });
  }

  /* --- 8. Newsletter Forms --- */
  document.querySelectorAll('.newsletter-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = form.querySelector('input[type="email"]');
      const msg = form.nextElementSibling;
      const email = input ? input.value.trim() : '';
      if (!email || !email.includes('@')) {
        if (msg) msg.textContent = 'Please enter a valid email address.';
        return;
      }
      if (msg) msg.textContent = 'Subscribing...';
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: WEB3FORMS_KEY,
            subject: 'New Newsletter Subscriber — Knootix',
            Email: email
          })
        });
        const json = await res.json();
        if (json.success) {
          if (msg) msg.textContent = 'Subscribed. Welcome to Knootix Insights.';
          form.reset();
        } else {
          throw new Error('Failed');
        }
      } catch {
        if (msg) msg.textContent = 'Could not subscribe right now. Please try again later.';
      }
    });
  });

  /* --- 9. Subtle Magnetic Primary CTA (Fine Pointers Only) --- */
  if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.btn-primary').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.14;
        const y = (e.clientY - r.top - r.height / 2) * 0.14;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* --- 10. Knootix AI Assistant (Preserved & Upgraded) --- */
  const isSubdir = window.location.pathname.includes('/work/');
  const prefix = isSubdir ? '../' : '';

  function mountAssistant() {
    if (document.getElementById('knootixAssistant')) return;
    const wrapper = document.createElement('div');
    wrapper.id = 'knootixAssistant';
    wrapper.innerHTML = `
      <button type="button" class="assistant-launcher" id="assistantLauncher" aria-expanded="false" aria-controls="assistantPanel">
        <span class="status-dot" aria-hidden="true"></span>
        <span>Knootix Assistant</span>
      </button>
      <div class="assistant-panel" id="assistantPanel" role="dialog" aria-label="Knootix AI Assistant" aria-hidden="true">
        <div class="assistant-panel__head">
          <div class="assistant-panel__title">
            <span class="status-dot" aria-hidden="true"></span>
            Knootix Assistant
          </div>
          <button type="button" id="assistantClose" aria-label="Close assistant" style="padding:4px 8px;color:var(--text-muted);font-size:1.1rem;">&times;</button>
        </div>
        <div class="assistant-messages" id="assistantMessages">
          <div class="chat-msg chat-msg--bot">Hello. Ask about our five core services (Video Editing, Graphic Design, Web Development, Photography, or AI Integration &amp; Automation), timelines, or how to start a project.</div>
        </div>
        <div class="assistant-chips">
          <button type="button" class="assistant-chip" data-prompt="What services do you offer?">Services</button>
          <button type="button" class="assistant-chip" data-prompt="Tell me about AI Integration & Automation">AI Integration</button>
          <button type="button" class="assistant-chip" data-prompt="How do I book a consultation?">Consultation</button>
        </div>
        <form class="assistant-input-row" id="assistantForm">
          <label for="assistantInput" class="sr-only">Ask Knootix Assistant</label>
          <input type="text" id="assistantInput" placeholder="Ask a question..." autocomplete="off" />
          <button type="submit" class="btn btn-primary btn-sm">Send</button>
        </form>
      </div>
    `;
    document.body.appendChild(wrapper);

    const launcher = document.getElementById('assistantLauncher');
    const panel = document.getElementById('assistantPanel');
    const closeBtn = document.getElementById('assistantClose');
    const form = document.getElementById('assistantForm');
    const input = document.getElementById('assistantInput');

    launcher.addEventListener('click', () => {
      const open = !panel.classList.contains('open');
      panel.classList.toggle('open', open);
      panel.setAttribute('aria-hidden', String(!open));
      launcher.setAttribute('aria-expanded', String(open));
      if (open) input.focus();
    });

    closeBtn.addEventListener('click', closeAssistant);

    wrapper.querySelectorAll('.assistant-chip').forEach((chip) => {
      chip.addEventListener('click', () => handleAssistantMessage(chip.dataset.prompt));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      handleAssistantMessage(val);
    });
  }

  function closeAssistant() {
    const panel = document.getElementById('assistantPanel');
    const launcher = document.getElementById('assistantLauncher');
    if (panel && launcher) {
      panel.classList.remove('open');
      panel.setAttribute('aria-hidden', 'true');
      launcher.setAttribute('aria-expanded', 'false');
    }
  }

  function handleAssistantMessage(text) {
    const box = document.getElementById('assistantMessages');
    if (!box) return;
    const u = document.createElement('div');
    u.className = 'chat-msg chat-msg--user';
    u.textContent = text;
    box.appendChild(u);

    const q = text.toLowerCase();
    let reply = `You can reach our team directly at knootix@gmail.com, on WhatsApp (+92 341 4680668), or via our Contact page (${prefix}contact.html).`;

    if (q.includes('ai') || q.includes('automation') || q.includes('chatbot') || q.includes('konita')) {
      reply = 'Our AI Integration & Automation service covers custom website assistants, Gemini/OpenAI/Groq API integrations, automated customer enquiry handling, workflow automation, and AI-enhanced web applications—backed by our own Konita AI build.';
    } else if (q.includes('service') || q.includes('offer') || q.includes('do you do')) {
      reply = 'Knootix delivers five core services: 01 Video Editing, 02 Graphic Design, 03 Web Development, 04 Photography, and 05 AI Integration & Automation.';
    } else if (q.includes('video') || q.includes('reel') || q.includes('edit')) {
      reply = 'We produce promotional videos, commercial edits, social media reels, motion graphics, and full post-production for brands and creators.';
    } else if (q.includes('design') || q.includes('brand') || q.includes('logo') || q.includes('graphic')) {
      reply = 'Our Graphic Design team creates complete brand identities, logos, social media creative systems, and digital marketing collateral.';
    } else if (q.includes('web') || q.includes('site') || q.includes('shopify') || q.includes('store') || q.includes('dashboard')) {
      reply = 'We build business websites, Shopify and custom e-commerce stores, Next.js web applications, and business dashboards with ongoing maintenance.';
    } else if (q.includes('photo') || q.includes('shoot')) {
      reply = 'We handle product, commercial, brand, and corporate photography tailored for websites, campaigns, and social channels.';
    } else if (q.includes('consult') || q.includes('price') || q.includes('quote') || q.includes('start') || q.includes('contact')) {
      reply = 'Every project starts with a free consultation. Share your scope on our Contact page or message us on WhatsApp at +92 341 4680668 and we will respond within 24 hours.';
    }

    setTimeout(() => {
      const b = document.createElement('div');
      b.className = 'chat-msg chat-msg--bot';
      b.textContent = reply;
      box.appendChild(b);
      box.scrollTop = box.scrollHeight;
    }, 260);

    box.scrollTop = box.scrollHeight;
  }

  updateThemeButton();
  mountAssistant();
})();
