/* ============================================
   SLEEPWELL — Multi-Page JavaScript
   Scroll Engine, Theme, Transitions, Canvas
   ============================================ */

(function () {
  'use strict';

  // ========== THEME TOGGLE ==========
  function initTheme() {
    const saved = localStorage.getItem('sleepwell-theme');
    const theme = saved || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  }
  initTheme();

  document.addEventListener('DOMContentLoaded', () => {
    const toggleBtn = document.querySelector('.theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('sleepwell-theme', next);
        // Re-init canvas colours
        if (window._sleepwellCanvas) window._sleepwellCanvas.updateTheme(next);
      });
    }
  });

  // ========== PAGE TRANSITIONS ==========
  document.addEventListener('DOMContentLoaded', () => {
    const overlay = document.querySelector('.page-transition');
    if (!overlay) return;

    // Fade in on load
    overlay.classList.add('active');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.classList.remove('active');
      });
    });

    // Intercept internal links
    document.querySelectorAll('a[href]').forEach(link => {
      const href = link.getAttribute('href');
      if (!href) return;
      // Only intercept local .html files (not anchors/external)
      if (href.endsWith('.html') || (href.endsWith('/') && !href.startsWith('http'))) {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          overlay.classList.add('active');
          setTimeout(() => { window.location.href = href; }, 420);
        });
      }
    });
  });

  // ========== CANVAS — STARS / PARTICLES ==========
  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.querySelector('.hero-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let particles = [];
    let animId;
    let mouseX = 0, mouseY = 0;

    function getTheme() {
      return document.documentElement.getAttribute('data-theme') || 'dark';
    }

    function resize() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createParticles(count) {
      particles = [];
      const w = canvas.offsetWidth, h = canvas.offsetHeight;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 1.6 + 0.3,
          baseOpacity: Math.random() * 0.5 + 0.2,
          speed: Math.random() * 0.015 + 0.004,
          phase: Math.random() * Math.PI * 2,
          driftX: (Math.random() - 0.5) * 0.15,
          driftY: (Math.random() - 0.5) * 0.08
        });
      }
    }

    function draw(time) {
      const w = canvas.offsetWidth, h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);
      const theme = getTheme();
      const color = theme === 'dark' ? '200,200,255' : '107,93,211';

      particles.forEach(p => {
        const opacity = p.baseOpacity + Math.sin(time * p.speed + p.phase) * 0.25;
        // Cursor-reactive drift
        const dx = (mouseX - w / 2) * 0.008 * p.r;
        const dy = (mouseY - h / 2) * 0.008 * p.r;
        const px = p.x + p.driftX * Math.sin(time * 0.0003 + p.phase) * 10 + dx;
        const py = p.y + p.driftY * Math.cos(time * 0.0003 + p.phase) * 10 + dy;

        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color},${Math.max(0, Math.min(1, opacity))})`;
        ctx.fill();

        // Subtle glow for larger particles
        if (p.r > 1.2 && theme === 'dark') {
          ctx.beginPath();
          ctx.arc(px, py, p.r * 2.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${color},${opacity * 0.08})`;
          ctx.fill();
        }
      });
    }

    function loop(time) {
      draw(time);
      animId = requestAnimationFrame(loop);
    }

    function init() {
      resize();
      const count = Math.min(180, Math.floor((canvas.offsetWidth * canvas.offsetHeight) / 5000));
      createParticles(count);
      if (animId) cancelAnimationFrame(animId);
      animId = requestAnimationFrame(loop);
    }

    init();
    let resizeTimer;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(init, 250); });

    // Track mouse for cursor-reactive drift
    window.addEventListener('mousemove', (e) => { mouseX = e.clientX; mouseY = e.clientY; }, { passive: true });

    window._sleepwellCanvas = { updateTheme: () => {} }; // Colour auto-reads from theme attr
  });

  // ========== SCROLL ENGINE ==========
  document.addEventListener('DOMContentLoaded', () => {

    // --- IntersectionObserver for scroll animations ---
    const animElements = document.querySelectorAll('.anim');
    const animObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          animObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -50px 0px' });
    animElements.forEach(el => animObserver.observe(el));

    // --- Sleep Cycle Wave Animation ---
    const cycleVisual = document.getElementById('cycleVisual');
    if (cycleVisual) {
      const cycleObs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const wavePath = cycleVisual.querySelector('.cycle-wave-path');
            if (wavePath) wavePath.classList.add('animated');
            cycleVisual.querySelectorAll('.cycle-dot').forEach((dot, i) => {
              setTimeout(() => dot.classList.add('animated'), 500 + i * 280);
            });
            cycleObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.25 });
      cycleObs.observe(cycleVisual);
    }

    // --- Navigation ---
    const nav = document.getElementById('navbar');
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.getElementById('navLinks');
    let lastScroll = 0;

    function updateNav() {
      const y = window.scrollY;
      if (!nav) return;
      const threshold = window.innerHeight * 0.15;

      if (y < 10) {
        nav.classList.add('at-top');
        nav.classList.remove('scrolled');
        nav.classList.add('visible');
      } else {
        nav.classList.remove('at-top');
        nav.classList.add('scrolled');
        if (y > lastScroll + 8 && y > threshold + 80) {
          nav.classList.remove('visible');
        } else if (y < lastScroll - 4) {
          nav.classList.add('visible');
        }
      }
      lastScroll = y;
    }

    if (navToggle && navLinks) {
      navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
      navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));
    }

    // --- Scroll Progress Bar ---
    const progressEl = document.getElementById('scrollProgress');

    function updateProgress() {
      const scrollTop = window.scrollY;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      if (progressEl && docH > 0) progressEl.style.width = (scrollTop / docH * 100) + '%';
    }

    // --- Scroll Indicator ---
    const scrollInd = document.getElementById('scrollIndicator');
    function updateIndicator() {
      if (scrollInd) {
        scrollInd.style.opacity = window.scrollY > 80 ? '0' : '1';
        scrollInd.style.pointerEvents = window.scrollY > 80 ? 'none' : 'auto';
      }
    }

    // --- Parallax layers ---
    function updateParallax() {
      const y = window.scrollY;
      document.querySelectorAll('[data-parallax]').forEach(el => {
        const speed = parseFloat(el.dataset.parallax) || 0.3;
        el.style.transform = `translateY(${y * speed}px)`;
      });
    }

    // --- Reverse scroll ---
    function updateReverse() {
      const y = window.scrollY;
      document.querySelectorAll('.reverse-scroll').forEach(el => {
        const rect = el.getBoundingClientRect();
        const center = window.innerHeight / 2;
        const offset = (rect.top - center) * 0.12;
        el.style.transform = `translateY(${-offset}px)`;
      });
    }

    // --- Combined scroll handler ---
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          updateNav();
          updateProgress();
          updateIndicator();
          updateParallax();
          updateReverse();
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });

    // Init calls
    updateNav();
    updateProgress();
    updateIndicator();

    // --- Smooth scroll for anchor links ---
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', (e) => {
        const id = anchor.getAttribute('href');
        if (id === '#') return;
        const target = document.querySelector(id);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    // ========== HORIZONTAL SCROLL SECTIONS ==========
    document.querySelectorAll('.hscroll-wrapper').forEach(wrapper => {
      const track = wrapper.querySelector('.hscroll-track');
      const dots = wrapper.querySelectorAll('.hscroll-dot');
      if (!track) return;

      // Dot click navigation
      dots.forEach((dot, i) => {
        dot.addEventListener('click', () => {
          const cards = track.querySelectorAll('.hscroll-card');
          if (cards[i]) cards[i].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
        });
      });

      // Update dots on scroll
      function updateDots() {
        const cards = track.querySelectorAll('.hscroll-card');
        const scrollLeft = track.scrollLeft;
        const cardWidth = cards[0]?.offsetWidth || 340;
        const activeIndex = Math.round(scrollLeft / (cardWidth + 32)); // 32 = gap
        dots.forEach((dot, i) => {
          dot.classList.toggle('active', i === activeIndex);
        });
      }
      track.addEventListener('scroll', updateDots, { passive: true });
      updateDots();

      // Desktop: wheel → horizontal scroll
      wrapper.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaY) < 5) return;
        // Only intercept if track has overflow
        if (track.scrollWidth <= track.clientWidth) return;
        const atStart = track.scrollLeft <= 0;
        const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
        if ((e.deltaY < 0 && atStart) || (e.deltaY > 0 && atEnd)) return; // allow normal page scroll at edges
        e.preventDefault();
        track.scrollBy({ left: e.deltaY * 2.5, behavior: 'smooth' });
      }, { passive: false });
    });

    // ========== ROUTINE BUILDER ==========
    const habits = document.querySelectorAll('.routine-habit');
    const habitCountEl = document.getElementById('habitCount');
    const habitProgressBar = document.getElementById('habitProgressBar');
    const habitList = document.getElementById('habitList');
    const routineMessage = document.getElementById('routineMessage');

    const habitData = {
      'screen-free': { name: 'Screen-Free Hour', time: '9:00 PM' },
      'herbal-tea': { name: 'Herbal Tea', time: '9:15 PM' },
      'journaling': { name: 'Journaling', time: '9:20 PM' },
      'stretching': { name: 'Gentle Stretching', time: '9:30 PM' },
      'meditation': { name: 'Meditation', time: '9:40 PM' },
      'reading': { name: 'Read a Book', time: '9:45 PM' },
      'dim-lights': { name: 'Dim the Lights', time: '9:00 PM' },
      'sleep': { name: 'Lights Out', time: '10:00 PM' }
    };

    function updateRoutine() {
      const active = document.querySelectorAll('.routine-habit.active');
      const count = active.length;

      if (habitCountEl) habitCountEl.textContent = count;
      if (habitProgressBar) habitProgressBar.style.width = (count / 8 * 100) + '%';

      if (habitList) {
        if (count === 0) {
          habitList.innerHTML = '<div class="routine-summary-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="32" height="32"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg><p>Select habits to build your bedtime routine</p></div>';
        } else {
          habitList.innerHTML = Array.from(active).map(h => {
            const d = habitData[h.dataset.habit] || {};
            return `<div class="routine-summary-item"><div class="routine-summary-item-dot"></div><span>${d.name || h.dataset.habit}</span><span class="routine-summary-item-time">${d.time || ''}</span></div>`;
          }).join('');
        }
      }

      if (routineMessage) {
        if (count === 0) { routineMessage.classList.remove('visible'); }
        else {
          routineMessage.textContent = count <= 2 ? '🌱 Great start! Even small changes make a difference.' : count <= 5 ? '🌙 Nice routine! You\'re on your way to better sleep.' : '✨ Amazing! You\'ve built a comprehensive sleep routine!';
          routineMessage.classList.add('visible');
        }
      }
    }

    habits.forEach(h => h.addEventListener('click', () => { h.classList.toggle('active'); updateRoutine(); }));

    // ========== CTA PARALLAX ORBS ==========
    const ctaSection = document.querySelector('.cta-section');
    if (ctaSection) {
      const orbs = ctaSection.querySelectorAll('.cta-orb');
      window.addEventListener('scroll', () => {
        const rect = ctaSection.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        const progress = -rect.top / window.innerHeight;
        orbs.forEach((orb, i) => {
          const sp = (i + 1) * 12;
          orb.style.transform = `translate(${Math.sin(progress + i) * sp}px, ${progress * sp}px)`;
        });
      }, { passive: true });
    }

    // ========== 3D TILT EFFECT ON CARDS ==========
    document.querySelectorAll('.glass-card, .problem-card, .tip-card, .eval-card').forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateX = ((y - centerY) / centerY) * -5;
        const rotateY = ((x - centerX) / centerX) * 5;
        card.style.transform = `perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px)`;
      }, { passive: true });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });

    // ========== BUTTON RIPPLE EFFECT ==========
    document.querySelectorAll('.btn, .feedback-submit, .quiz-btn').forEach(btn => {
      btn.addEventListener('click', function(e) {
        const circle = document.createElement('span');
        circle.classList.add('ripple-effect');
        const rect = this.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        circle.style.width = circle.style.height = size + 'px';
        circle.style.left = (e.clientX - rect.left - size / 2) + 'px';
        circle.style.top = (e.clientY - rect.top - size / 2) + 'px';
        this.appendChild(circle);
        setTimeout(() => circle.remove(), 600);
      });
    });

    // ========== FEEDBACK FORM ==========
    const starRating = document.getElementById('starRating');
    const feedbackSubmit = document.getElementById('feedbackSubmit');
    const feedbackForm = document.getElementById('feedbackForm');
    const feedbackThankyou = document.getElementById('feedbackThankyou');
    const feedbackAvg = document.getElementById('feedbackAvg');

    if (starRating) {
      let selectedRating = 0;
      const stars = starRating.querySelectorAll('.star');

      // Hover preview
      stars.forEach((star, i) => {
        star.addEventListener('mouseenter', () => {
          stars.forEach((s, j) => {
            s.classList.toggle('hover-preview', j <= i && !s.classList.contains('active'));
          });
        });
        star.addEventListener('mouseleave', () => {
          stars.forEach(s => s.classList.remove('hover-preview'));
        });
        star.addEventListener('click', () => {
          selectedRating = parseInt(star.dataset.value);
          stars.forEach((s, j) => {
            s.classList.toggle('active', j < selectedRating);
          });
        });
      });

      // Submit
      if (feedbackSubmit) {
        feedbackSubmit.addEventListener('click', () => {
          if (selectedRating === 0) {
            feedbackSubmit.style.animation = 'none';
            feedbackSubmit.offsetHeight; // reflow
            feedbackSubmit.style.animation = '';
            return;
          }
          // Store in localStorage
          const feedback = JSON.parse(localStorage.getItem('sleepwell-feedback') || '[]');
          feedback.push({
            rating: selectedRating,
            comment: document.getElementById('feedbackText')?.value || '',
            timestamp: Date.now()
          });
          localStorage.setItem('sleepwell-feedback', JSON.stringify(feedback));

          // Show success
          feedbackSubmit.classList.add('success');
          feedbackSubmit.textContent = '✓ Submitted!';
          setTimeout(() => {
            if (feedbackForm) feedbackForm.style.display = 'none';
            if (feedbackThankyou) feedbackThankyou.classList.add('visible');
            updateFeedbackAvg();
          }, 800);
        });
      }

      // Show average on load
      function updateFeedbackAvg() {
        const feedback = JSON.parse(localStorage.getItem('sleepwell-feedback') || '[]');
        if (feedback.length > 0 && feedbackAvg) {
          const avg = feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length;
          document.getElementById('avgRatingValue').textContent = avg.toFixed(1);
          document.getElementById('avgRatingCount').textContent = `(${feedback.length} review${feedback.length !== 1 ? 's' : ''})`;
          feedbackAvg.style.display = 'flex';
        }
      }
      updateFeedbackAvg();
    }

    // ========== SLEEP QUIZ ==========
    const quizBody = document.getElementById('quizBody');
    const quizProgress = document.getElementById('quizProgress');
    const quizResult = document.getElementById('quizResult');

    if (quizBody) {
      const quizQuestions = [
        {
          q: 'How many hours of sleep do you typically get on a school night?',
          options: ['8-10 hours', '6-8 hours', '4-6 hours', 'Less than 4 hours'],
          scores: [3, 2, 1, 0]
        },
        {
          q: 'How long before bed do you stop using electronic devices?',
          options: ['More than 60 minutes', '30-60 minutes', '10-30 minutes', 'I use devices until I fall asleep'],
          scores: [3, 2, 1, 0]
        },
        {
          q: 'How consistent is your sleep schedule (bedtime + wake time)?',
          options: ['Very consistent (same time daily)', 'Mostly consistent (±30 min)', 'Somewhat irregular (±1-2 hrs)', 'Very irregular (different every day)'],
          scores: [3, 2, 1, 0]
        },
        {
          q: 'How do you usually feel when you wake up in the morning?',
          options: ['Rested and energised', 'Slightly groggy but OK', 'Tired — need time to wake up', 'Exhausted — struggle to get out of bed'],
          scores: [3, 2, 1, 0]
        },
        {
          q: 'Do you consume caffeine (coffee, tea, energy drinks) after 2 PM?',
          options: ['Never', 'Occasionally', 'Frequently', 'Every day'],
          scores: [3, 2, 1, 0]
        }
      ];

      let currentQ = 0;
      let answers = [];

      // Track quiz start
      const quizAnalytics = JSON.parse(localStorage.getItem('sleepwell-quiz-analytics') || '{"started":0,"completed":0,"results":{"good":0,"moderate":0,"high-risk":0}}');
      quizAnalytics.started++;
      localStorage.setItem('sleepwell-quiz-analytics', JSON.stringify(quizAnalytics));

      function renderQuestion() {
        const q = quizQuestions[currentQ];
        const progress = ((currentQ) / quizQuestions.length) * 100;
        if (quizProgress) quizProgress.style.width = progress + '%';

        quizBody.innerHTML = `
          <div class="quiz-question-counter">Question ${currentQ + 1} of ${quizQuestions.length}</div>
          <h3 class="quiz-question">${q.q}</h3>
          <div class="quiz-options">
            ${q.options.map((opt, i) => `
              <div class="quiz-option" data-index="${i}">
                <div class="quiz-option-indicator"></div>
                <span>${opt}</span>
              </div>
            `).join('')}
          </div>
          <div class="quiz-nav">
            <button class="quiz-btn quiz-btn-next" id="quizNext" disabled>
              ${currentQ < quizQuestions.length - 1 ? 'Next' : 'See Results'}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16" style="margin-left:4px;vertical-align:middle;"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
          </div>
        `;

        // Option click
        quizBody.querySelectorAll('.quiz-option').forEach(opt => {
          opt.addEventListener('click', () => {
            quizBody.querySelectorAll('.quiz-option').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            answers[currentQ] = parseInt(opt.dataset.index);
            document.getElementById('quizNext').disabled = false;
          });
        });

        // Next button
        document.getElementById('quizNext').addEventListener('click', () => {
          if (answers[currentQ] === undefined) return;
          currentQ++;
          if (currentQ < quizQuestions.length) {
            renderQuestion();
          } else {
            showResult();
          }
        });
      }

      function showResult() {
        if (quizProgress) quizProgress.style.width = '100%';
        quizBody.style.display = 'none';

        const totalScore = answers.reduce((sum, ansIdx, qIdx) => sum + quizQuestions[qIdx].scores[ansIdx], 0);
        const maxScore = quizQuestions.length * 3;
        const pct = totalScore / maxScore;

        let category, emoji, title, desc, badgeClass;
        if (pct >= 0.7) {
          category = 'good'; emoji = '🌟'; title = 'Great Sleep Habits!';
          desc = 'You\'re doing an excellent job prioritising your sleep. Keep up your healthy routine and continue protecting your rest.';
          badgeClass = 'good';
        } else if (pct >= 0.4) {
          category = 'moderate'; emoji = '🌙'; title = 'Room for Improvement';
          desc = 'Your sleep habits are decent but there\'s room to grow. Small changes like reducing screen time and keeping a consistent schedule can make a big difference.';
          badgeClass = 'moderate';
        } else {
          category = 'high-risk'; emoji = '⚠️'; title = 'Sleep Needs Attention';
          desc = 'Your sleep habits may be affecting your health and performance. Consider reviewing our solutions and building a proper bedtime routine.';
          badgeClass = 'high-risk';
        }

        // Save analytics
        const analytics = JSON.parse(localStorage.getItem('sleepwell-quiz-analytics') || '{"started":0,"completed":0,"results":{"good":0,"moderate":0,"high-risk":0}}');
        analytics.completed++;
        analytics.results[category]++;
        localStorage.setItem('sleepwell-quiz-analytics', JSON.stringify(analytics));

        quizResult.innerHTML = `
          <div class="quiz-result-icon ${badgeClass}">${emoji}</div>
          <div class="quiz-result-badge ${badgeClass}">${title}</div>
          <h3>Score: ${totalScore} / ${maxScore}</h3>
          <p>${desc}</p>
          <a href="routine.html" class="btn btn-primary" style="display:inline-flex;">
            Build Your Routine
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </a>
        `;
        quizResult.classList.add('visible');

        // Update charts
        if (typeof updateAnalyticsCharts === 'function') updateAnalyticsCharts();
      }

      renderQuestion();
    }

    // ========== ANALYTICS CHARTS (Chart.js) ==========
    const completionCanvas = document.getElementById('completionChart');
    const distributionCanvas = document.getElementById('distributionChart');

    function updateAnalyticsCharts() {
      if (typeof Chart === 'undefined') return;
      const analytics = JSON.parse(localStorage.getItem('sleepwell-quiz-analytics') || '{"started":0,"completed":0,"results":{"good":0,"moderate":0,"high-risk":0}}');

      const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
      const textColor = isDark ? '#9e9ab3' : '#4a4565';
      const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';

      // Completion Chart (Doughnut)
      if (completionCanvas) {
        const cCtx = completionCanvas.getContext('2d');
        if (window._completionChart) window._completionChart.destroy();
        const dropOff = Math.max(0, analytics.started - analytics.completed);
        window._completionChart = new Chart(cCtx, {
          type: 'doughnut',
          data: {
            labels: ['Completed', 'Dropped Off'],
            datasets: [{
              data: [analytics.completed, dropOff],
              backgroundColor: ['#7c6fe0', isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'],
              borderWidth: 0,
              borderRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            cutout: '65%',
            plugins: {
              legend: { position: 'bottom', labels: { color: textColor, padding: 16, font: { family: 'Inter', size: 12 } } }
            }
          }
        });
      }

      // Distribution Chart (Bar)
      if (distributionCanvas) {
        const dCtx = distributionCanvas.getContext('2d');
        if (window._distributionChart) window._distributionChart.destroy();
        window._distributionChart = new Chart(dCtx, {
          type: 'bar',
          data: {
            labels: ['Good Sleep', 'Moderate', 'High Risk'],
            datasets: [{
              label: 'Users',
              data: [analytics.results.good, analytics.results.moderate, analytics.results['high-risk']],
              backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
              borderRadius: 8,
              borderSkipped: false,
              barThickness: 36
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
              legend: { display: false }
            },
            scales: {
              x: { grid: { display: false }, ticks: { color: textColor, font: { family: 'Inter', size: 11 } } },
              y: { beginAtZero: true, ticks: { color: textColor, stepSize: 1, font: { family: 'Inter', size: 11 } }, grid: { color: gridColor } }
            }
          }
        });
      }
    }
    window.updateAnalyticsCharts = updateAnalyticsCharts;

    // Init charts on page load
    if (completionCanvas || distributionCanvas) {
      // Wait for Chart.js to load
      if (typeof Chart !== 'undefined') {
        updateAnalyticsCharts();
      } else {
        window.addEventListener('load', updateAnalyticsCharts);
      }
    }

  }); // end DOMContentLoaded
})();

