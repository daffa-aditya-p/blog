/* ==========================================================================
   MEDIUM-STYLE EDITORIAL INTERACTIVE LOGIC
   Author: Daffa Aditya Pratama
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initScrollProgress();
  initThemeToggle();
  initClapSystem();
  initFontControls();
  initAudioPlayer();
  initShareAndCopy();
  initCommentSystem();
  initFollowButton();
  loadCeritaTxtContent();
});

/* --------------------------------------------------------------------------
   1. Reading Progress Bar
   -------------------------------------------------------------------------- */
function initScrollProgress() {
  const progressBar = document.getElementById('readingProgress');
  if (!progressBar) return;

  window.addEventListener('scroll', () => {
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (winScroll / height) * 100;
    progressBar.style.width = scrolled + '%';
  });
}

/* --------------------------------------------------------------------------
   2. Theme Toggle (Light / Dark Mode)
   -------------------------------------------------------------------------- */
function initThemeToggle() {
  const themeBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  if (!themeBtn) return;

  const savedTheme = localStorage.getItem('daffa_blog_theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
  }

  themeBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('daffa_blog_theme', newTheme);
    updateThemeIcon(newTheme);
    showToast(`Switched to ${newTheme === 'dark' ? 'Dark Mode' : 'Light Mode'}`);
  });

  function updateThemeIcon(theme) {
    if (themeIcon) {
      themeIcon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }
  }
}

/* --------------------------------------------------------------------------
   3. Medium-style Clap System (+1 animation bubble & counter)
   -------------------------------------------------------------------------- */
function initClapSystem() {
  const clapBtn = document.getElementById('clapBtn');
  const clapCountEl = document.getElementById('clapCount');
  if (!clapBtn || !clapCountEl) return;

  let totalClaps = parseInt(localStorage.getItem('daffa_blog_claps')) || 88;
  let userClaps = parseInt(localStorage.getItem('daffa_blog_user_claps')) || 0;

  clapCountEl.textContent = totalClaps;

  clapBtn.addEventListener('click', () => {
    if (userClaps >= 50) {
      showToast('Maximum 50 claps reached per reader!');
      return;
    }

    totalClaps++;
    userClaps++;
    clapCountEl.textContent = totalClaps;

    localStorage.setItem('daffa_blog_claps', totalClaps);
    localStorage.setItem('daffa_blog_user_claps', userClaps);

    clapBtn.classList.add('active');
    createClapParticle(clapBtn, `+${userClaps}`);
  });
}

function createClapParticle(targetEl, text) {
  const particle = document.createElement('div');
  particle.className = 'clap-particle';
  particle.textContent = text;
  targetEl.appendChild(particle);

  setTimeout(() => {
    particle.remove();
  }, 800);
}

/* --------------------------------------------------------------------------
   4. Typography Controls (Font size & Serif/Sans toggle)
   -------------------------------------------------------------------------- */
function initFontControls() {
  const fontToggleBtn = document.getElementById('fontToggleBtn');
  const fontDecreaseBtn = document.getElementById('fontDecreaseBtn');
  const fontIncreaseBtn = document.getElementById('fontIncreaseBtn');
  const articleContent = document.getElementById('articleContent');

  let isSerif = true;
  let currentSize = 1.1875;

  if (fontToggleBtn) {
    fontToggleBtn.addEventListener('click', () => {
      isSerif = !isSerif;
      document.body.style.fontFamily = isSerif 
        ? "var(--font-serif)" 
        : "var(--font-sans)";
      fontToggleBtn.querySelector('span').textContent = isSerif ? 'Serif' : 'Sans';
      showToast(`Font family: ${isSerif ? 'Serif (Lora)' : 'Sans-Serif (Plus Jakarta)'}`);
    });
  }

  if (fontDecreaseBtn && articleContent) {
    fontDecreaseBtn.addEventListener('click', () => {
      if (currentSize > 0.95) {
        currentSize -= 0.08;
        articleContent.style.fontSize = `${currentSize}rem`;
      }
    });
  }

  if (fontIncreaseBtn && articleContent) {
    fontIncreaseBtn.addEventListener('click', () => {
      if (currentSize < 1.5) {
        currentSize += 0.08;
        articleContent.style.fontSize = `${currentSize}rem`;
      }
    });
  }
}

/* --------------------------------------------------------------------------
   5. Functional Audio Player (Web Speech API + Google TTS Voice)
   -------------------------------------------------------------------------- */
let speechSynth = window.speechSynthesis;
let isSpeaking = false;
let isPaused = false;
let readableElements = [];
let currentSpeechIndex = 0;
let googleTranslateAudio = null;

function initAudioPlayer() {
  const playBtn = document.getElementById('playAudioBtn');
  const playIcon = document.getElementById('audioPlayIcon');
  const audioWidget = document.querySelector('.audio-player-widget');
  const audioSubText = document.querySelector('.audio-sub');

  if (!playBtn) return;

  playBtn.addEventListener('click', () => {
    if (isSpeaking && !isPaused) {
      pauseNarration(playIcon, audioWidget, audioSubText);
    } else if (isPaused) {
      resumeNarration(playIcon, audioWidget, audioSubText);
    } else {
      startNarration(playIcon, audioWidget, audioSubText);
    }
  });
}

function startNarration(playIcon, audioWidget, audioSubText) {
  // Check browser SpeechSynthesis support
  if ('speechSynthesis' in window) {
    speechSynth.cancel(); // Reset any ongoing speech

    // Collect readable elements from article body
    const articleContainer = document.getElementById('ceritaTxtContainer');
    if (!articleContainer) return;

    readableElements = Array.from(articleContainer.querySelectorAll('p, h2, blockquote'));
    if (readableElements.length === 0) return;

    currentSpeechIndex = 0;
    isSpeaking = true;
    isPaused = false;

    updatePlayerState(true, playIcon, audioWidget, audioSubText, "Reading with Google Speech Engine...");
    speakNextElement(playIcon, audioWidget, audioSubText);

  } else {
    // Fallback: Google Translate TTS audio URL
    playGoogleTranslateTTS(playIcon, audioWidget, audioSubText);
  }
}

function speakNextElement(playIcon, audioWidget, audioSubText) {
  if (currentSpeechIndex >= readableElements.length || !isSpeaking) {
    stopNarration(playIcon, audioWidget, audioSubText);
    return;
  }

  // Remove previous highlights
  readableElements.forEach(el => el.classList.remove('speaking-highlight'));

  const el = readableElements[currentSpeechIndex];
  el.classList.add('speaking-highlight');
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });

  const textToRead = el.innerText.trim();
  const utterance = new SpeechSynthesisUtterance(textToRead);
  
  // Set voice properties (Prefer Google US English or UK Voice)
  utterance.lang = 'en-US';
  utterance.rate = 0.98; // Natural reading speed
  utterance.pitch = 1.0;

  const voices = speechSynth.getVoices();
  const googleVoice = voices.find(v => (v.name.includes('Google') || v.name.includes('Natural')) && v.lang.startsWith('en')) || 
                      voices.find(v => v.lang.startsWith('en'));
  if (googleVoice) {
    utterance.voice = googleVoice;
  }

  utterance.onend = () => {
    el.classList.remove('speaking-highlight');
    if (isSpeaking && !isPaused) {
      currentSpeechIndex++;
      speakNextElement(playIcon, audioWidget, audioSubText);
    }
  };

  utterance.onerror = (e) => {
    console.error('Speech synthesis error:', e);
    el.classList.remove('speaking-highlight');
    currentSpeechIndex++;
    speakNextElement(playIcon, audioWidget, audioSubText);
  };

  speechSynth.speak(utterance);
}

function pauseNarration(playIcon, audioWidget, audioSubText) {
  if (speechSynth.speaking) {
    speechSynth.pause();
    isPaused = true;
    updatePlayerState(false, playIcon, audioWidget, audioSubText, "Audio Paused — Click to resume");
    showToast("Narration paused");
  } else if (googleTranslateAudio && !googleTranslateAudio.paused) {
    googleTranslateAudio.pause();
    isPaused = true;
    updatePlayerState(false, playIcon, audioWidget, audioSubText, "Audio Paused — Click to resume");
  }
}

function resumeNarration(playIcon, audioWidget, audioSubText) {
  if (speechSynth.paused) {
    speechSynth.resume();
    isPaused = false;
    updatePlayerState(true, playIcon, audioWidget, audioSubText, "Reading article...");
    showToast("Resuming audio narration");
  } else if (googleTranslateAudio && isPaused) {
    googleTranslateAudio.play();
    isPaused = false;
    updatePlayerState(true, playIcon, audioWidget, audioSubText, "Playing audio narration...");
  }
}

function stopNarration(playIcon, audioWidget, audioSubText) {
  isSpeaking = false;
  isPaused = false;
  currentSpeechIndex = 0;
  if (speechSynth) speechSynth.cancel();
  if (readableElements) readableElements.forEach(el => el.classList.remove('speaking-highlight'));

  updatePlayerState(false, playIcon, audioWidget, audioSubText, "Voice narration • 3 minutes 45 seconds");
  showToast("Finished reading article!");
}

function updatePlayerState(isPlayingState, playIcon, audioWidget, audioSubText, statusText) {
  if (playIcon) {
    playIcon.className = isPlayingState ? 'fas fa-pause' : 'fas fa-play';
  }
  if (audioWidget) {
    if (isPlayingState) audioWidget.classList.add('playing');
    else audioWidget.classList.remove('playing');
  }
  if (audioSubText) {
    audioSubText.textContent = statusText;
  }
}

/* Fallback using Google Translate TTS endpoint */
function playGoogleTranslateTTS(playIcon, audioWidget, audioSubText) {
  const fullText = "My Experience at Build With AI x JuaraVibeCoding. On Saturday, May 30, 2026, my friends and I went to BINUS University, Alam Sutera, to attend Build With AI.";
  const encodedText = encodeURIComponent(fullText);
  const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${encodedText}`;

  if (!googleTranslateAudio) {
    googleTranslateAudio = new Audio(ttsUrl);
  }

  googleTranslateAudio.play().then(() => {
    isSpeaking = true;
    updatePlayerState(true, playIcon, audioWidget, audioSubText, "Playing via Google TTS...");
  }).catch(err => {
    showToast("Google TTS audio error: " + err.message);
  });

  googleTranslateAudio.onended = () => {
    stopNarration(playIcon, audioWidget, audioSubText);
  };
}

/* Pre-load speech voices for fast response */
if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

/* --------------------------------------------------------------------------
   6. Share & Copy Link Functionality
   -------------------------------------------------------------------------- */
function initShareAndCopy() {
  const shareBtn = document.getElementById('shareBtn');
  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      if (navigator.share) {
        navigator.share({
          title: 'My Experience at Build With AI x JuaraVibeCoding',
          text: 'Article by Daffa Aditya Pratama detailing his hackathon journey.',
          url: window.location.href
        }).catch(() => copyToClipboard());
      } else {
        copyToClipboard();
      }
    });
  }
}

function copyToClipboard() {
  navigator.clipboard.writeText(window.location.href);
  showToast('Article link copied to clipboard!');
}

/* --------------------------------------------------------------------------
   7. Comment System
   -------------------------------------------------------------------------- */
function initCommentSystem() {
  const submitBtn = document.getElementById('submitCommentBtn');
  const commentInput = document.getElementById('commentInput');
  const commentsList = document.getElementById('commentsList');

  if (submitBtn && commentInput && commentsList) {
    submitBtn.addEventListener('click', () => {
      const text = commentInput.value.trim();
      if (!text) {
        showToast('Please type your response first.');
        return;
      }

      const commentEl = document.createElement('div');
      commentEl.className = 'comment-item';
      commentEl.innerHTML = `
        <div class="comment-user">
          <div class="user-avatar-sm">Reader</div>
          <div>
            <div class="user-name">Guest Reader</div>
            <div class="comment-time">Just now</div>
          </div>
        </div>
        <div class="comment-body">${escapeHTML(text)}</div>
      `;

      commentsList.prepend(commentEl);
      commentInput.value = '';
      showToast('Your response has been published!');
    });
  }
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

/* --------------------------------------------------------------------------
   8. Follow Button
   -------------------------------------------------------------------------- */
function initFollowButton() {
  const followBtn = document.getElementById('followBtn');
  if (followBtn) {
    followBtn.addEventListener('click', () => {
      const isFollowing = followBtn.classList.contains('following');
      if (isFollowing) {
        followBtn.classList.remove('following');
        followBtn.textContent = 'Follow';
        showToast('Unfollowed Daffa Aditya Pratama');
      } else {
        followBtn.classList.add('following');
        followBtn.textContent = 'Following';
        showToast('Following Daffa Aditya Pratama!');
      }
    });
  }
}

/* --------------------------------------------------------------------------
   9. Dynamic Load of cerita.txt (Exact Text Assurance)
   -------------------------------------------------------------------------- */
function loadCeritaTxtContent() {
  const dynamicContainer = document.getElementById('ceritaTxtContainer');
  if (!dynamicContainer) return;

  fetch('cerita.txt')
    .then(response => {
      if (!response.ok) throw new Error('Network response not ok');
      return response.text();
    })
    .then(text => {
      if (text && text.trim().length > 0) {
        renderFormattedCerita(text, dynamicContainer);
      }
    })
    .catch(err => {
      console.log('Static rendering active or local file fallback enabled:', err);
    });
}

function renderFormattedCerita(rawText, container) {
  const paragraphs = rawText.split(/\n\s*\n/);
  let htmlOutput = '';
  let isFirstPara = true;

  paragraphs.forEach((block) => {
    const trimmed = block.trim();
    if (!trimmed) return;

    if (trimmed.startsWith('My Experience at Build With AI')) {
      return;
    }

    if (['Orientation', 'Events', 'Reorientation'].includes(trimmed)) {
      htmlOutput += `<h2>${trimmed}</h2>`;
      return;
    }

    if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
      htmlOutput += `<blockquote class="editorial-quote">${trimmed}</blockquote>`;
      return;
    }

    if (trimmed.includes('One of the most memorable moments')) {
      htmlOutput += `<p>${trimmed}</p>`;
      return;
    }

    if (isFirstPara && !['Orientation', 'Events', 'Reorientation'].includes(trimmed)) {
      htmlOutput += `<p class="lead-paragraph">${trimmed}</p>`;
      isFirstPara = false;
    } else {
      htmlOutput += `<p>${trimmed}</p>`;
    }
  });

  container.innerHTML = htmlOutput;
}

/* --------------------------------------------------------------------------
   Toast Helper
   -------------------------------------------------------------------------- */
function showToast(message) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
