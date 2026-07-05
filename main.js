/**
 * Sony WH-1000XM6 Scrollytelling Engine
 * Premium Scroll-Linked Canvas Animation & Typography
 * [100% Scrollbar-less Virtual Scroll Engine]
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const preloader = document.getElementById('preloader');
  const preloaderBar = document.getElementById('preloader-bar');
  const preloaderPercentage = document.getElementById('preloader-percentage');
  
  const navbar = document.getElementById('navbar');
  const navOverview = document.getElementById('nav-link-overview');
  const navTechnology = document.getElementById('nav-link-technology');
  const navNoise = document.getElementById('nav-link-noise');
  const navSpecs = document.getElementById('nav-link-specs-btn');
  
  const canvas = document.getElementById('scrolly-canvas');
  const ctx = canvas.getContext('2d');
  
  const dynamicGlow = document.getElementById('dynamic-glow');
  const scrollIndicator = document.getElementById('hero-scroll-indicator');
  
  const sections = document.querySelectorAll('.narrative-overlay');
  
  // Specs Drawer Modal Elements
  const specsModal = document.getElementById('specs-modal');
  const closeSpecsBtn = document.getElementById('close-specs-modal');
  const ctaSpecsBtn = document.getElementById('cta-specs-btn');
  const ctaOrderBtn = document.getElementById('cta-order-now');

  // --- Constants & State Variables ---
  const TOTAL_FRAMES = 240;
  const images = [];
  let loadedCount = 0;
  let isLoaded = false;
  
  // Scroll and Lerp State
  let targetFrame = 0;
  let currentFrame = 0;
  let currentProgress = 0; // Smoothed progress (0 to 1)

  // Virtual Scroll State (Scrollbar-less navigation)
  let virtualScroll = 0;
  const MAX_VIRTUAL_SCROLL = 2200; // Total "virtual pixels" to scroll the entire sequence. Lower = faster playback.

  // --- 1. Preload Image Sequence (With Asynchronous Decode) ---
  function preloadImages() {
    const pad = (num, size) => ('000' + num).slice(-size);
    
    return new Promise((resolve) => {
      for (let i = 1; i <= TOTAL_FRAMES; i++) {
        const img = new Image();
        const frameStr = pad(i, 3);
        img.src = `/assets/images/ezgif-frame-${frameStr}.jpg`;
        
        img.onload = () => {
          // Pre-decode texture into GPU memory to prevent runtime scroll stutters
          if (typeof img.decode === 'function') {
            img.decode()
              .then(() => {
                onImageProgress(resolve);
              })
              .catch((err) => {
                console.warn(`Decode failed for frame ${i}, falling back:`, err);
                onImageProgress(resolve);
              });
          } else {
            onImageProgress(resolve);
          }
        };
        
        img.onerror = () => {
          console.warn(`Failed to locate image asset at frame ${i}`);
          onImageProgress(resolve);
        };
        
        images.push(img);
      }
    });
  }

  function onImageProgress(resolve) {
    loadedCount++;
    updateLoadingProgress(loadedCount);
    if (loadedCount === TOTAL_FRAMES) {
      resolve();
    }
  }

  function updateLoadingProgress(count) {
    const pct = Math.floor((count / TOTAL_FRAMES) * 100);
    preloaderBar.style.width = `${pct}%`;
    preloaderPercentage.textContent = `${pct}%`;
  }

  // --- 2. Canvas Resizing and Image Centering ---
  function resizeCanvas() {
    if (images.length === 0) return;
    
    // Cap device pixel ratio at 1.5 to maintain performance and crisp image quality
    const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    
    canvas.width = Math.floor(window.innerWidth * devicePixelRatio);
    canvas.height = Math.floor(window.innerHeight * devicePixelRatio);
    
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    
    // High quality scale properties
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    renderCanvasFrame(Math.round(currentFrame));
  }

  function renderCanvasFrame(frameIndex) {
    const img = images[frameIndex];
    if (!img) return;
    
    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    
    const imageWidth = img.width;
    const imageHeight = img.height;
    
    const hRatio = canvasWidth / imageWidth;
    const vRatio = canvasHeight / imageHeight;
    
    // Contain scale to prevent headphone cropping on edge cases
    const ratio = Math.min(hRatio, vRatio);
    
    const drawWidth = imageWidth * ratio;
    const drawHeight = imageHeight * ratio;
    
    const offsetX = (canvasWidth - drawWidth) / 2;
    const offsetY = (canvasHeight - drawHeight) / 2;
    
    // Solid fill prevents transparent clear compositing lag flickers
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.drawImage(img, 0, 0, imageWidth, imageHeight, offsetX, offsetY, drawWidth, drawHeight);
  }

  // --- 3. Virtual Scroll Input Handlers ---
  
  // Mouse Scroll / Trackpad scroll
  function handleWheel(e) {
    if (!isLoaded) return;
    
    // Block standard browser bounce / scroll actions
    e.preventDefault();
    
    // Increment virtual scroll coordinate
    virtualScroll += e.deltaY;
    virtualScroll = Math.max(0, Math.min(MAX_VIRTUAL_SCROLL, virtualScroll));
    
    // Map virtual scroll to target frame
    targetFrame = (virtualScroll / MAX_VIRTUAL_SCROLL) * (TOTAL_FRAMES - 1);
  }

  // Touch Screen Gestures (Mobile Swipe support)
  let touchStartY = 0;
  function handleTouchStart(e) {
    if (!isLoaded) return;
    touchStartY = e.touches[0].clientY;
  }

  function handleTouchMove(e) {
    if (!isLoaded) return;
    
    // Prevent mobile bouncing/reload gestures
    e.preventDefault();
    
    const touchY = e.touches[0].clientY;
    const deltaY = touchStartY - touchY;
    touchStartY = touchY;
    
    // Smooth swipe progression scale factor
    virtualScroll += deltaY * 1.6;
    virtualScroll = Math.max(0, Math.min(MAX_VIRTUAL_SCROLL, virtualScroll));
    
    targetFrame = (virtualScroll / MAX_VIRTUAL_SCROLL) * (TOTAL_FRAMES - 1);
  }

  // Keyboard navigation support
  function handleKeyDown(e) {
    if (!isLoaded) return;
    
    let step = 0;
    if (e.key === 'ArrowDown' || e.key === ' ') {
      step = 120;
    } else if (e.key === 'ArrowUp') {
      step = -120;
    } else if (e.key === 'PageDown') {
      step = 400;
    } else if (e.key === 'PageUp') {
      step = -400;
    }
    
    if (step !== 0) {
      e.preventDefault();
      virtualScroll += step;
      virtualScroll = Math.max(0, Math.min(MAX_VIRTUAL_SCROLL, virtualScroll));
      targetFrame = (virtualScroll / MAX_VIRTUAL_SCROLL) * (TOTAL_FRAMES - 1);
    }
  }

  // --- 4. Main Interpolation loop (snappy 0.18 factor) ---
  function updateLoop() {
    const diff = targetFrame - currentFrame;
    if (Math.abs(diff) < 0.005) {
      currentFrame = targetFrame;
    } else {
      currentFrame += diff * 0.18; 
    }
    
    currentProgress = currentFrame / (TOTAL_FRAMES - 1);
    
    // Draw the interpolated frame
    renderCanvasFrame(Math.round(currentFrame));
    
    // Update layout elements in sync
    animateNarrativeOverlays(currentProgress);
    animateAmbientGlows(currentProgress);
    animateNavbar(currentProgress);
    
    requestAnimationFrame(updateLoop);
  }

  // --- 5. Sub-Animations & Storytelling Beats ---
  function animateNarrativeOverlays(progress) {
    if (progress > 0.08) {
      scrollIndicator.classList.add('hidden');
    } else {
      scrollIndicator.classList.remove('hidden');
    }

    sections.forEach(section => {
      const start = parseFloat(section.dataset.start) / 100;
      const end = parseFloat(section.dataset.end) / 100;
      
      let opacity = 0;
      let translateY = 30; 
      
      const transitionThreshold = 0.06; 
      
      if (progress >= start && progress <= end) {
        if (progress < start + transitionThreshold && start > 0) {
          const factor = (progress - start) / transitionThreshold;
          opacity = factor;
          translateY = 30 * (1 - factor);
        } else if (progress > end - transitionThreshold && end < 1) {
          const factor = (end - progress) / transitionThreshold;
          opacity = factor;
          translateY = -30 * (1 - factor);
        } else {
          opacity = 1;
          translateY = 0;
        }
        section.classList.add('active');
      } else {
        section.classList.remove('active');
        if (progress < start) {
          opacity = 0;
          translateY = 30;
        } else {
          opacity = 0;
          translateY = -30;
        }
      }
      
      section.style.opacity = opacity;
      section.style.transform = `translateY(${translateY}px)`;
      section.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
    });
  }

  function animateAmbientGlows(progress) {
    let glowStyle = '';
    
    if (progress < 0.15) {
      glowStyle = `radial-gradient(circle at center, rgba(0, 80, 255, 0.08) 0%, rgba(0, 0, 0, 0) 70%)`;
    } else if (progress < 0.40) {
      glowStyle = `radial-gradient(circle at center, rgba(0, 80, 255, 0.06) 0%, rgba(0, 214, 255, 0.03) 45%, rgba(0, 0, 0, 0) 70%)`;
    } else if (progress < 0.65) {
      glowStyle = `radial-gradient(circle at center, rgba(0, 214, 255, 0.08) 0%, rgba(0, 80, 255, 0.02) 50%, rgba(0, 0, 0, 0) 75%)`;
    } else if (progress < 0.85) {
      glowStyle = `radial-gradient(circle at center, rgba(0, 80, 255, 0.1) 0%, rgba(0, 214, 255, 0.02) 40%, rgba(0, 0, 0, 0) 70%)`;
    } else {
      glowStyle = `radial-gradient(circle at center, rgba(0, 80, 255, 0.12) 0%, rgba(0, 214, 255, 0.05) 30%, rgba(0, 0, 0, 0) 65%)`;
    }
    
    dynamicGlow.style.background = glowStyle;
  }

  function animateNavbar(progress) {
    if (progress > 0.04) {
      navbar.classList.add('nav-scrolled');
    } else {
      navbar.classList.remove('nav-scrolled');
    }
    
    navOverview.classList.remove('active');
    navTechnology.classList.remove('active');
    navNoise.classList.remove('active');
    
    if (progress < 0.40) {
      navOverview.classList.add('active');
    } else if (progress >= 0.40 && progress < 0.65) {
      navNoise.classList.add('active');
    } else if (progress >= 0.65) {
      navTechnology.classList.add('active');
    }
  }

  // --- 6. Navigation Clicks Jumps (Trigger Smooth virtual sweeps) ---
  navOverview.addEventListener('click', (e) => {
    e.preventDefault();
    virtualScroll = 0;
    targetFrame = 0;
  });

  navNoise.addEventListener('click', (e) => {
    e.preventDefault();
    virtualScroll = MAX_VIRTUAL_SCROLL * 0.525;
    targetFrame = 0.525 * (TOTAL_FRAMES - 1);
  });

  navTechnology.addEventListener('click', (e) => {
    e.preventDefault();
    virtualScroll = MAX_VIRTUAL_SCROLL * 0.75;
    targetFrame = 0.75 * (TOTAL_FRAMES - 1);
  });

  // --- 7. Interactive Modal Specs Drawer ---
  function openSpecsModal(e) {
    if (e) e.preventDefault();
    specsModal.classList.add('active');
  }

  function closeSpecsModal() {
    specsModal.classList.remove('active');
  }

  navSpecs.addEventListener('click', openSpecsModal);
  ctaSpecsBtn.addEventListener('click', openSpecsModal);
  closeSpecsBtn.addEventListener('click', closeSpecsModal);
  
  specsModal.addEventListener('click', (e) => {
    if (e.target === specsModal) {
      closeSpecsModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && specsModal.classList.contains('active')) {
      closeSpecsModal();
    }
  });

  ctaOrderBtn.addEventListener('click', () => {
    alert("Sony WH-1000XM6 preorder initialized. Secure reservation queue confirmed!");
  });
  document.getElementById('nav-cta-preorder').addEventListener('click', (e) => {
    e.preventDefault();
    alert("Sony WH-1000XM6 preorder initialized. Secure reservation queue confirmed!");
  });

  // --- 8. Initialization ---
  window.addEventListener('resize', resizeCanvas);
  
  // Bind inputs on root window with non-passive options to allow preventDefault
  window.addEventListener('wheel', handleWheel, { passive: false });
  window.addEventListener('touchstart', handleTouchStart, { passive: true });
  window.addEventListener('touchmove', handleTouchMove, { passive: false });
  window.addEventListener('keydown', handleKeyDown);

  // Preload sequence
  preloadImages().then(() => {
    isLoaded = true;
    
    // Fade out preloader
    preloader.classList.add('fade-out');
    
    setTimeout(() => {
      preloader.style.display = 'none';
      resizeCanvas();
      
      // Start render update loop
      requestAnimationFrame(updateLoop);
    }, 800);
  });
});
