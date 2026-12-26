/* ==========================================================================
   CARTA DE NAVIDAD INTERACTIVA — JAVASCRIPT VANILLA
   Sin librerías externas, compatible con navegadores móviles y de escritorio.
   ========================================================================== */

(function () {
  "use strict";

  var envelopeView = document.getElementById("envelope-view");
  var letterView = document.getElementById("letter-view");
  var envelopeBtn = document.getElementById("envelope-btn");
  var closeLetterBtn = document.getElementById("close-letter-btn");
  var toggleMotionBtn = document.getElementById("toggle-motion-btn");
  var canvas = document.getElementById("snow-canvas");

  if (!envelopeView || !letterView || !envelopeBtn || !closeLetterBtn) {
    return;
  }

  /* ------------------------------------------------------------------------
     Detección segura de prefers-reduced-motion
     ------------------------------------------------------------------------ */
  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  var isReducedMotion = reducedMotionQuery ? reducedMotionQuery.matches : false;
  var userPausedMotion = false;
  var isTransitioning = false;
  var isLetterOpen = false;
  var openTimer = null;
  var closeTimer = null;

  function shouldAnimate() {
    return !isReducedMotion && !userPausedMotion;
  }

  function clearPendingTimers() {
    if (openTimer !== null) {
      window.clearTimeout(openTimer);
      openTimer = null;
    }
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  function scrollPageToTop() {
    if (window.scrollY > 0 || document.documentElement.scrollTop > 0) {
      try {
        window.scrollTo({
          top: 0,
          behavior: shouldAnimate() ? "smooth" : "auto"
        });
      } catch (e) {
        window.scrollTo(0, 0);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Apertura del sobre y transición hacia la carta
     ------------------------------------------------------------------------ */
  function openLetter() {
    if (isTransitioning || isLetterOpen) {
      return;
    }

    clearPendingTimers();
    isTransitioning = true;
    envelopeBtn.setAttribute("aria-expanded", "true");
    envelopeView.classList.add("is-opening-state");
    envelopeBtn.classList.add("is-opening");

    var openDelay = shouldAnimate() ? 1050 : 0;
    var fadeDelay = shouldAnimate() ? 420 : 0;

    openTimer = window.setTimeout(function () {
      envelopeView.classList.add("is-fading-out");

      closeTimer = window.setTimeout(function () {
        envelopeView.hidden = true;
        envelopeView.classList.remove("is-active", "is-fading-out", "is-opening-state");

        letterView.hidden = false;
        // Forzar reflujo para que la transición de opacidad y posición se ejecute
        void letterView.offsetWidth;
        letterView.classList.add("is-visible");

        isLetterOpen = true;
        isTransitioning = false;
        scrollPageToTop();

        try {
          letterView.focus({ preventScroll: true });
        } catch (e) {
          letterView.focus();
        }
      }, fadeDelay);
    }, openDelay);
  }

  /* ------------------------------------------------------------------------
     Regreso al sobre cerrado
     ------------------------------------------------------------------------ */
  function closeLetter() {
    if (isTransitioning || !isLetterOpen) {
      return;
    }

    clearPendingTimers();
    isTransitioning = true;
    letterView.classList.remove("is-visible");

    var hideDelay = shouldAnimate() ? 500 : 0;

    closeTimer = window.setTimeout(function () {
      letterView.hidden = true;
      envelopeBtn.classList.remove("is-opening");
      envelopeView.classList.remove("is-opening-state");
      envelopeBtn.setAttribute("aria-expanded", "false");

      envelopeView.hidden = false;
      void envelopeView.offsetWidth;
      envelopeView.classList.add("is-active");

      isLetterOpen = false;
      isTransitioning = false;
      scrollPageToTop();

      try {
        envelopeBtn.focus({ preventScroll: true });
      } catch (e) {
        envelopeBtn.focus();
      }
    }, hideDelay);
  }

  envelopeBtn.addEventListener("click", openLetter);
  closeLetterBtn.addEventListener("click", closeLetter);

  /* ------------------------------------------------------------------------
     Nieve sutil optimizada en <canvas> (ligera para celulares)
     ------------------------------------------------------------------------ */
  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  var rafId = null;
  var flakes = [];
  var viewportW = 0;
  var viewportH = 0;
  var resizeTimer = null;

  function createFlake(startRandomY) {
    var radius = Math.random() * 1.9 + 0.7;
    return {
      x: Math.random() * viewportW,
      y: startRandomY ? Math.random() * viewportH : -10,
      r: radius,
      speedY: Math.random() * 0.45 + 0.25,
      driftX: Math.random() * 0.35 - 0.175,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: Math.random() * 0.012 + 0.005,
      alpha: Math.random() * 0.45 + 0.22
    };
  }

  function resizeCanvas() {
    if (!canvas || !ctx) {
      return;
    }

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewportW = Math.max(window.innerWidth || document.documentElement.clientWidth, 1);
    viewportH = Math.max(window.innerHeight || document.documentElement.clientHeight, 1);

    canvas.width = Math.floor(viewportW * dpr);
    canvas.height = Math.floor(viewportH * dpr);
    canvas.style.width = viewportW + "px";
    canvas.style.height = viewportH + "px";

    if (ctx.setTransform) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Menos partículas en pantallas pequeñas para cuidar batería y rendimiento
    var targetCount = viewportW < 640 ? 18 : viewportW < 1024 ? 28 : 38;
    if (flakes.length === 0) {
      for (var i = 0; i < targetCount; i += 1) {
        flakes.push(createFlake(true));
      }
    } else if (flakes.length > targetCount) {
      flakes.length = targetCount;
    } else {
      while (flakes.length < targetCount) {
        flakes.push(createFlake(true));
      }
    }
  }

  function clearCanvas() {
    if (ctx) {
      ctx.clearRect(0, 0, viewportW, viewportH);
    }
  }

  function renderSnow() {
    if (!ctx || !shouldAnimate() || document.hidden) {
      rafId = null;
      return;
    }

    ctx.clearRect(0, 0, viewportW, viewportH);

    for (var i = 0; i < flakes.length; i += 1) {
      var f = flakes[i];
      f.swayPhase += f.swaySpeed;
      f.y += f.speedY;
      f.x += f.driftX + Math.sin(f.swayPhase) * 0.2;

      if (f.y > viewportH + 10) {
        f.y = -8;
        f.x = Math.random() * viewportW;
      }
      if (f.x > viewportW + 10) {
        f.x = -8;
      } else if (f.x < -10) {
        f.x = viewportW + 8;
      }

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 248, 232, " + f.alpha.toFixed(2) + ")";
      ctx.fill();
    }

    rafId = window.requestAnimationFrame(renderSnow);
  }

  function startSnow() {
    if (!ctx || !shouldAnimate() || document.hidden || rafId !== null) {
      return;
    }
    rafId = window.requestAnimationFrame(renderSnow);
  }

  function stopSnow() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    clearCanvas();
  }

  function updateMotionUI() {
    var paused = !shouldAnimate();
    document.body.classList.toggle("is-motion-paused", paused);

    if (toggleMotionBtn) {
      if (isReducedMotion) {
        toggleMotionBtn.hidden = true;
      } else {
        toggleMotionBtn.hidden = false;
        toggleMotionBtn.setAttribute("aria-pressed", paused ? "true" : "false");
        toggleMotionBtn.setAttribute(
          "aria-label",
          paused ? "Reanudar animaciones decorativas" : "Pausar animaciones decorativas"
        );
        var label = toggleMotionBtn.querySelector(".motion-toggle__label");
        if (label) {
          label.textContent = paused ? "Activar nieve" : "Pausar nieve";
        }
      }
    }

    if (paused) {
      stopSnow();
    } else {
      startSnow();
    }
  }

  if (toggleMotionBtn) {
    toggleMotionBtn.addEventListener("click", function () {
      userPausedMotion = !userPausedMotion;
      updateMotionUI();
    });
  }

  window.addEventListener("resize", function () {
    if (resizeTimer !== null) {
      window.clearTimeout(resizeTimer);
    }
    resizeTimer = window.setTimeout(function () {
      resizeCanvas();
      if (!shouldAnimate()) {
        clearCanvas();
      }
    }, 150);
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (shouldAnimate()) {
      startSnow();
    }
  });

  if (reducedMotionQuery) {
    var onMotionChange = function (e) {
      isReducedMotion = e.matches;
      updateMotionUI();
    };
    if (reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener("change", onMotionChange);
    } else if (reducedMotionQuery.addListener) {
      reducedMotionQuery.addListener(onMotionChange);
    }
  }

  resizeCanvas();
  updateMotionUI();
})();
