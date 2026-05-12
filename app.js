(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const setupScreen = $('setup-screen'), loadingScreen = $('loading-screen'), arScreen = $('ar-screen');
  const loaderText = $('loader-text');
  const destInput = $('dest-name');
  const startBtn = $('start-btn'), pathVisual = $('path-visual');
  const segmentList = $('segment-list');
  const cameraFeed = $('camera-feed'), arrowTrail = $('arrow-trail');
  const hudEl = $('hud'), hudDest = $('hud-dest'), hudDistance = $('hud-distance'), hudProgress = $('hud-progress');
  const btnReset = $('btn-reset'), btnExit = $('btn-exit'), btnDone = $('btn-done');
  const arrivalOverlay = $('arrival-overlay'), arrivalDest = $('arrival-dest');
  const dirIcon = $('direction-icon'), dirText = $('direction-text');
  const stepCurrent = $('step-current'), stepTotal = $('step-total');

  // ─── Segments: array of { type: 'straight'|'left'|'right', count: number } ───
  let segments = [];
  let totalDistance = 0, currentDistance = 0, cameraStream = null;
  let pathSteps = [], revealedCount = 0, chevronTimer = null;

  // Motion
  let isMoving = false, motionSupported = false, lastMotionTime = 0, motionCheckTimer = null, stepAccum = 0;
  const STEP_THRESHOLD = 1.8, STEP_ENERGY_NEEDED = 12, IDLE_TIMEOUT = 800;

  // ─── Presets ───
  const PRESETS = {
    library: {
      dest: 'Library',
      segments: [
        { type: 'straight', count: 35 },
        { type: 'left', count: 1 },
        { type: 'straight', count: 8 },
        { type: 'right', count: 1 }
      ]
    },
    admission: {
      dest: 'Admission Office',
      segments: [
        { type: 'straight', count: 3 },
        { type: 'left', count: 1 },
        { type: 'straight', count: 14 },
        { type: 'right', count: 1 },
        { type: 'straight', count: 30 },
        { type: 'left', count: 1 }
      ]
    }
  };

  $('preset-library').addEventListener('click', () => loadPreset('library'));
  $('preset-admission').addEventListener('click', () => loadPreset('admission'));

  function loadPreset(key) {
    const p = PRESETS[key];
    destInput.value = p.dest;
    segments = p.segments.map(s => ({ ...s }));
    renderSegments();
    updatePathPreview();
  }

  // ─── Segment Builder ───
  document.querySelectorAll('.add-seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.type;
      segments.push({ type, count: 1 });
      renderSegments();
      updatePathPreview();
      // Scroll to bottom
      segmentList.scrollTop = segmentList.scrollHeight;
    });
  });

  function renderSegments() {
    segmentList.innerHTML = '';
    if (segments.length === 0) {
      segmentList.innerHTML = '<div class="seg-empty">Tap a button below to add segments</div>';
      return;
    }
    segments.forEach((seg, i) => {
      const item = document.createElement('div');
      item.className = 'seg-item';

      const icons = { straight: '→', left: '↰', right: '↱' };
      const names = { straight: 'Straight', left: 'Left Turn', right: 'Right Turn' };

      item.innerHTML = `
        <div class="seg-type">
          <span class="arrow-icon ${seg.type}">${icons[seg.type]}</span>
          ${names[seg.type]}
        </div>
        <input type="number" value="${seg.count}" min="1" max="100" data-idx="${i}">
        <button class="seg-remove" data-idx="${i}">×</button>
      `;
      segmentList.appendChild(item);
    });

    // Bind events
    segmentList.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = parseInt(inp.dataset.idx);
        segments[idx].count = Math.min(Math.max(parseInt(inp.value) || 1, 1), 100);
        updatePathPreview();
      });
    });
    segmentList.querySelectorAll('.seg-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        segments.splice(parseInt(btn.dataset.idx), 1);
        renderSegments();
        updatePathPreview();
      });
    });
  }

  // ─── Path Preview ───
  function updatePathPreview() {
    pathVisual.innerHTML = '';
    let total = 0;
    segments.forEach(seg => {
      const n = Math.min(seg.count, 50); // show max 50 dots for preview
      for (let i = 0; i < n; i++) addDot(seg.type);
      total += seg.count;
    });
    if (total > 0) addDot('dest');
  }
  function addDot(cls) { const d = document.createElement('span'); d.className = 'path-dot ' + cls; pathVisual.appendChild(d); }

  // Init with empty
  renderSegments();

  // ─── Screens ───
  function showScreen(s) { [setupScreen, loadingScreen, arScreen].forEach(x => x.classList.remove('active')); s.classList.add('active'); }

  // ─── Start ───
  startBtn.addEventListener('click', async () => {
    if (segments.length === 0) {
      segmentList.style.borderColor = 'rgba(255,80,80,0.4)';
      setTimeout(() => segmentList.style.borderColor = '', 1500);
      return;
    }
    showScreen(loadingScreen);
    await initCamera();
  });

  // ─── Camera ───
  async function initCamera() {
    loaderText.textContent = 'Initializing Camera...';
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      cameraFeed.srcObject = cameraStream;
      await cameraFeed.play();
      loaderText.textContent = 'Scanning environment...';
      await delay(1200);
      loaderText.textContent = 'Generating the shortest path...';
      await delay(1400);
      loaderText.textContent = 'Path ready. Launching AR...';
      await delay(600);
      launchAR();
    } catch (err) {
      console.warn('Camera error:', err);
      loaderText.textContent = 'Camera not available — demo mode...';
      await delay(1500);
      launchAR();
    }
  }

  // ─── Launch AR ───
  function launchAR() {
    showScreen(arScreen);
    const dest = destInput.value.trim() || 'Destination';
    hudDest.textContent = dest;
    arrivalDest.textContent = dest;
    pathSteps = buildSteps();
    totalDistance = pathSteps.length;
    currentDistance = totalDistance;
    hudDistance.textContent = currentDistance.toFixed(1);
    hudProgress.style.width = '0%';
    stepTotal.textContent = pathSteps.length;
    stepCurrent.textContent = '0';
    revealedCount = 0;
    stepAccum = 0;
    arrowTrail.innerHTML = '';
    setTimeout(() => hudEl.classList.add('visible'), 400);
    revealNextChevron();
    startMotionDetection();
  }

  // ─── Build Steps from segments ───
  function buildSteps() {
    const steps = [];
    segments.forEach(seg => {
      for (let i = 0; i < seg.count; i++) steps.push(seg.type);
    });
    return steps;
  }

  // ─── Dot Arrow HTML ───
  function createDotArrow(type) {
    const lineClasses = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];
    const arrow = document.createElement('div');
    arrow.className = `dot-arrow dir-${type} type-${type}`;
    for (const lc of lineClasses) {
      const line = document.createElement('div');
      line.className = `line ${lc}`;
      for (let j = 0; j < 4; j++) { const r = document.createElement('div'); r.className = 'round'; line.appendChild(r); }
      arrow.appendChild(line);
    }
    return arrow;
  }

  // ─── Motion Detection ───
  function startMotionDetection() {
    stopMotionDetection();
    isMoving = false;
    lastMotionTime = Date.now();
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission().then(s => { if (s === 'granted') bindMotion(); else fallbackTimer(); }).catch(() => fallbackTimer());
    } else if ('DeviceMotionEvent' in window) {
      bindMotion();
    } else {
      fallbackTimer();
    }
    motionCheckTimer = setInterval(() => {
      if (Date.now() - lastMotionTime > IDLE_TIMEOUT && revealedCount < pathSteps.length) {
        if (isMoving) { isMoving = false; dirText.textContent = 'Walk to continue...'; dirIcon.textContent = '🚶'; }
      }
    }, 500);
  }

  function bindMotion() { motionSupported = true; window.addEventListener('devicemotion', onDeviceMotion); }

  function onDeviceMotion(e) {
    const acc = e.accelerationIncludingGravity || e.acceleration;
    if (!acc) return;
    const mag = Math.sqrt((acc.x||0)**2 + (acc.y||0)**2 + (acc.z||0)**2);
    const delta = Math.abs(mag - 9.8);
    if (delta > STEP_THRESHOLD) {
      lastMotionTime = Date.now();
      stepAccum += delta;
      if (!isMoving) {
        isMoving = true;
        if (revealedCount > 0 && revealedCount <= pathSteps.length) {
          const t = pathSteps[revealedCount - 1];
          const labels = { straight: ['↑','Go Straight'], left: ['←','Turn Left'], right: ['→','Turn Right'] };
          const [ic, tx] = labels[t] || ['↑','Go Straight'];
          dirIcon.textContent = ic; dirText.textContent = tx;
        }
      }
      if (stepAccum >= STEP_ENERGY_NEEDED && revealedCount < pathSteps.length) {
        stepAccum = 0;
        revealNextChevron();
        if (revealedCount >= pathSteps.length) {
          stopMotionDetection();
          currentDistance = 0; hudDistance.textContent = '0.0'; hudProgress.style.width = '100%';
          showDestination(); setTimeout(onArrival, 1500);
        }
      }
    }
  }

  function fallbackTimer() {
    motionSupported = false;
    chevronTimer = setInterval(() => {
      revealNextChevron();
      if (revealedCount >= pathSteps.length) {
        clearInterval(chevronTimer);
        currentDistance = 0; hudDistance.textContent = '0.0'; hudProgress.style.width = '100%';
        showDestination(); setTimeout(onArrival, 1500);
      }
    }, 3000);
  }

  function stopMotionDetection() {
    window.removeEventListener('devicemotion', onDeviceMotion);
    clearInterval(motionCheckTimer); clearInterval(chevronTimer);
    motionSupported = false; stepAccum = 0;
  }

  function revealNextChevron() {
    if (revealedCount >= pathSteps.length) return;
    const type = pathSteps[revealedCount];
    const existing = arrowTrail.querySelectorAll('.dot-arrow.visible');
    existing.forEach(el => { el.classList.remove('visible'); el.classList.add('fading'); });
    const all = arrowTrail.querySelectorAll('.dot-arrow');
    if (all.length > 2) all[0].remove();
    const arrow = createDotArrow(type);
    arrowTrail.appendChild(arrow);
    requestAnimationFrame(() => requestAnimationFrame(() => arrow.classList.add('visible')));
    const labels = { straight: ['↑','Go Straight'], left: ['←','Turn Left'], right: ['→','Turn Right'] };
    const [icon, text] = labels[type];
    dirIcon.textContent = icon; dirText.textContent = text;
    revealedCount++;
    stepCurrent.textContent = revealedCount;
    currentDistance = Math.max(0, totalDistance - revealedCount);
    hudDistance.textContent = currentDistance.toFixed(1);
    hudProgress.style.width = Math.min((revealedCount / totalDistance) * 100, 100) + '%';
  }

  function showDestination() {
    arrowTrail.innerHTML = '';
    const marker = document.createElement('div');
    marker.className = 'dest-marker';
    marker.innerHTML = '<div class="dest-marker-inner"></div>';
    arrowTrail.appendChild(marker);
    requestAnimationFrame(() => requestAnimationFrame(() => marker.classList.add('visible')));
    dirIcon.textContent = '📍'; dirText.textContent = 'Arrived';
  }

  function onArrival() {
    arrivalOverlay.classList.remove('hidden');
    if (navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 200]);
  }

  // ─── Buttons ───
  btnReset.addEventListener('click', () => {
    stopMotionDetection();
    currentDistance = totalDistance; hudDistance.textContent = currentDistance.toFixed(1);
    hudProgress.style.width = '0%'; arrivalOverlay.classList.add('hidden');
    arrowTrail.innerHTML = ''; revealedCount = 0; stepAccum = 0; stepCurrent.textContent = '0';
    revealNextChevron(); startMotionDetection();
  });
  btnExit.addEventListener('click', exitAR);
  btnDone.addEventListener('click', () => { arrivalOverlay.classList.add('hidden'); exitAR(); });

  function exitAR() {
    stopMotionDetection(); hudEl.classList.remove('visible');
    if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; cameraFeed.srcObject = null; }
    arrowTrail.innerHTML = ''; arrivalOverlay.classList.add('hidden'); showScreen(setupScreen);
  }

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
})();
