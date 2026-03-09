document.addEventListener('DOMContentLoaded', async () => {
  const DEFAULT_DOMAINS = [
    "chatgpt.com",
    "gemini.google.com",
    "claude.ai"
  ];

  const siteInput = document.getElementById('site-input');
  const addBtn = document.getElementById('add-btn');
  const siteList = document.getElementById('site-list');
  const emptyState = document.getElementById('empty-state');

  // Load initial list
  let customSites = [];
  const result = await chrome.storage.local.get({ allowedSites: [] });
  customSites = result.allowedSites || [];

  renderList();

  // If the user's current tab isn't already default or added, suggest it
  chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    if (tabs.length > 0) {
      try {
        const url = new URL(tabs[0].url);
        // Only suggest for standard http/https websites
        if (url.protocol.startsWith('http')) {
          const hostname = url.hostname.replace(/^www\./, '');
          const isDefault = DEFAULT_DOMAINS.some(d => hostname === d || hostname.endsWith('.' + d));
          const isAdded = customSites.some(d => hostname === d || hostname.endsWith('.' + d));
          
          if (!isDefault && !isAdded) {
            siteInput.value = hostname;
          }
        }
      } catch (e) {
        // Ignore invalid URLs (like chrome:// pages)
      }
    }
  });

  addBtn.addEventListener('click', handleAdd);
  siteInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleAdd();
  });

  async function handleAdd() {
    let inputVal = siteInput.value.trim().toLowerCase();
    
    // Simple sanitization to just get the domain if user pasted a URL
    try {
      if (inputVal.startsWith('http')) {
        const url = new URL(inputVal);
        inputVal = url.hostname;
      }
    } catch(e) {}
    
    // Remove "www." if present
    inputVal = inputVal.replace(/^www\./, '');

    if (!inputVal) return;

    // Validation: simple domain format check
    const domainRegex = /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,}$/;
    if (!domainRegex.test(inputVal) && inputVal !== "localhost") {
      alert("Please enter a valid domain (e.g., example.com)");
      return;
    }

    if (DEFAULT_DOMAINS.includes(inputVal)) {
      alert("This domain is already supported by default.");
      siteInput.value = '';
      return;
    }

    if (customSites.includes(inputVal)) {
      alert("Domain already added.");
      siteInput.value = '';
      return;
    }

    customSites.push(inputVal);
    await chrome.storage.local.set({ allowedSites: customSites });
    
    siteInput.value = '';
    renderList();
  }

  async function handleRemove(domain) {
    customSites = customSites.filter(site => site !== domain);
    await chrome.storage.local.set({ allowedSites: customSites });
    renderList();
  }

  function renderList() {
    siteList.innerHTML = '';
    
    const allSites = [
      ...DEFAULT_DOMAINS.map(domain => ({ domain, isDefault: true })),
      ...customSites.map(domain => ({ domain, isDefault: false }))
    ];

    if (allSites.length === 0) {
      emptyState.classList.remove('hidden');
    } else {
      emptyState.classList.add('hidden');
    }

    allSites.forEach(item => {
      const li = document.createElement('li');
      
      const domainSpan = document.createElement('span');
      domainSpan.textContent = item.domain;
      
      if (item.isDefault) {
        const badge = document.createElement('span');
        badge.className = 'default-badge';
        badge.textContent = 'DEFAULT';
        domainSpan.appendChild(badge);
        li.appendChild(domainSpan);
      } else {
        li.appendChild(domainSpan);
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-btn';
        removeBtn.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        `;
        removeBtn.onclick = () => handleRemove(item.domain);
        li.appendChild(removeBtn);
      }
      
      siteList.appendChild(li);
    });
  }
});