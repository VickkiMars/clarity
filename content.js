(async () => {
  const DEFAULT_DOMAINS = [
    "chatgpt.com",
    "gemini.google.com",
    "claude.ai"
  ];

  // Retrieve allowed custom domains from storage
  const result = await chrome.storage.local.get({ allowedSites: [] });
  const allowedSites = [...DEFAULT_DOMAINS, ...result.allowedSites];
  
  const currentHostname = window.location.hostname;
  
  // Check if current hostname ends with any allowed domain (handles subdomains)
  const isAllowed = allowedSites.some(site => 
    currentHostname === site || currentHostname.endsWith('.' + site)
  );

  if (!isAllowed) {
    return; // Do not run on this site
  }

  // Dynamically import the provided mdutils.js as it is an ES module
  const src = chrome.runtime.getURL('mdutils.js');
  const { wrapMarkdownSectionsInCards } = await import(src);

  function processMarkdownNodes() {
    // Selectors targeting the AI response blocks in the respective apps
    const selectors = [
      '.markdown:not(.result-streaming):not(.md-cards-applied)', // ChatGPT (ignores currently streaming responses)
      '.font-claude-message:not(.md-cards-applied)', // Claude
      'model-response:not([is-generating]) .content:not(.md-cards-applied)', // Gemini
      '.message-content:not(.md-cards-applied)', // Gemini (alternative selector)
      '.prose:not(.md-cards-applied)' // Generic fallback for similar interfaces
    ].join(', ');

    const elements = document.querySelectorAll(selectors);

    elements.forEach(el => {
      const originalHTML = el.innerHTML;
      
      // Prevent double wrapping or wrapping empty content
      if (!originalHTML || originalHTML.trim() === '' || originalHTML.includes('markdown-cards-scroll-wrapper')) {
        el.classList.add('md-cards-applied');
        return;
      }

      try {
        // Apply the wrapMarkdownSectionsInCards function from mdutils.js
        const wrappedHTML = wrapMarkdownSectionsInCards(originalHTML);
        el.innerHTML = wrappedHTML;
        
        // Add Layout Toggle Controls
        const wrapper = el.querySelector('.markdown-cards-scroll-wrapper');
        if (wrapper) {
            // Apply default horizontal layout
            wrapper.classList.add('layout-horizontal');
            
            // Convert vertical mouse-wheel scroll into horizontal card-by-card navigation.
            // Touchpad horizontal swipes (deltaX) are handled natively by the browser and don't reach here.
            wrapper.addEventListener('wheel', (e) => {
                if (!wrapper.classList.contains('layout-horizontal')) return;
                if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // native deltaX — let browser handle

                const atLeftEdge = wrapper.scrollLeft <= 0;
                const atRightEdge = wrapper.scrollLeft >= wrapper.scrollWidth - wrapper.clientWidth - 1;

                if (e.deltaY < 0 && atLeftEdge) return;   // at start — let page scroll up
                if (e.deltaY > 0 && atRightEdge) return;  // at end — let page scroll down

                e.preventDefault();

                // Scroll by one card width per wheel notch so scroll-snap has a full card to snap to.
                // Raw deltaY (~100px) is less than half a card width, causing mandatory snap to immediately revert.
                const card = wrapper.querySelector('.markdown-card');
                const cardWidth = card ? card.offsetWidth : 400;
                const gap = 24;
                wrapper.scrollBy({ left: e.deltaY > 0 ? cardWidth + gap : -(cardWidth + gap), behavior: 'smooth' });
            }, { passive: false });
            
            const controls = document.createElement('div');
            controls.className = 'clarify-controls';
            
            const btn = document.createElement('button');
            btn.className = 'clarify-toggle-btn';
            btn.innerHTML = `
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-vertical" style="display:none;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/></svg>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon-horizontal"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>
              <span>Toggle Layout</span>
            `;
            
            btn.onclick = () => {
                const isHorizontal = wrapper.classList.contains('layout-horizontal');
                if (isHorizontal) {
                    wrapper.classList.replace('layout-horizontal', 'layout-vertical');
                    btn.querySelector('.icon-vertical').style.display = 'block';
                    btn.querySelector('.icon-horizontal').style.display = 'none';
                } else {
                    wrapper.classList.replace('layout-vertical', 'layout-horizontal');
                    btn.querySelector('.icon-vertical').style.display = 'none';
                    btn.querySelector('.icon-horizontal').style.display = 'block';
                }
            };

            controls.appendChild(btn);
            el.insertBefore(controls, wrapper);
        }

        el.classList.add('md-cards-applied');
      } catch (e) {
        console.error("Markdown Cards Extension: Error wrapping markdown sections", e);
      }
    });
  }

  // Initial run after page loads
  setTimeout(processMarkdownNodes, 2000);

  // Set up a MutationObserver to handle newly generated responses dynamically
  let debounceTimeout;
  const observer = new MutationObserver((mutations) => {
    let shouldProcess = false;
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0 || mutation.type === 'characterData') {
        shouldProcess = true;
        break;
      }
    }
    
    if (shouldProcess) {
      clearTimeout(debounceTimeout);
      // Debounce the DOM processing so we don't interfere aggressively with streaming text
      debounceTimeout = setTimeout(processMarkdownNodes, 1500);
    }
  });

  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
})();