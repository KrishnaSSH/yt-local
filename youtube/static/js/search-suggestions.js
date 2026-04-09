// @license magnet:?xt=urn:btih:0b31508aeb0634b347b8270c7bee4d411b5d4109&dn=agpl-3.0.txt AGPL-v3-or-Later
(() => {
  const form = document.getElementById('site-search');
  if (!form) return;

  const input = form.querySelector('input.search-box');
  const list = document.getElementById('search-suggestions');
  if (!input || !list) return;

  const minChars = 2;
  const debounceMs = 150;
  let debounceTimer = null;
  let lastQuery = '';
  let controller = null;
  let suggestions = [];
  let activeIndex = -1;

  const hideList = () => {
    list.hidden = true;
    list.innerHTML = '';
    suggestions = [];
    activeIndex = -1;
  };

  const positionList = () => {
    const inputRect = input.getBoundingClientRect();
    const formRect = form.getBoundingClientRect();
    list.style.left = `${inputRect.left - formRect.left}px`;
    list.style.top = `${inputRect.bottom - formRect.top + 4}px`;
    list.style.width = `${inputRect.width}px`;
  };

  const setActive = (index) => {
    activeIndex = index;
    Array.from(list.children).forEach((el, i) => {
      if (i === activeIndex) {
        el.classList.add('is-active');
        el.setAttribute('aria-selected', 'true');
      } else {
        el.classList.remove('is-active');
        el.setAttribute('aria-selected', 'false');
      }
    });
  };

  const updateSuggestions = (items) => {
    list.innerHTML = '';
    suggestions = items;
    activeIndex = -1;
    if (!items.length) {
      list.hidden = true;
      return;
    }
    items.forEach((text, index) => {
      const option = document.createElement('div');
      option.className = 'search-suggestion';
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      option.textContent = text;
      option.addEventListener('mouseenter', () => setActive(index));
      option.addEventListener('mousedown', (event) => {
        event.preventDefault();
        input.value = text;
        hideList();
      });
      list.appendChild(option);
    });
    positionList();
    list.hidden = false;
  };

  const fetchSuggestions = async (query) => {
    if (controller) controller.abort();
    controller = new AbortController();
    const response = await fetch(
      `/youtube.com/suggest?query=${encodeURIComponent(query)}`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    );
    if (!response.ok) return [];
    const data = await response.json();
    if (!data || !Array.isArray(data.suggestions)) return [];
    return data.suggestions;
  };

  input.addEventListener('input', () => {
    const query = input.value.trim();
    if (query === lastQuery) return;
    lastQuery = query;

    if (debounceTimer) clearTimeout(debounceTimer);
    if (query.length < minChars) {
      hideList();
      return;
    }

    debounceTimer = setTimeout(async () => {
      try {
        const items = await fetchSuggestions(query);
        if (input.value.trim() !== query) return;
        updateSuggestions(items);
      } catch (err) {
        hideList();
      }
    }, debounceMs);
  });

  input.addEventListener('keydown', (event) => {
    if (list.hidden || suggestions.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = activeIndex + 1 >= suggestions.length ? 0 : activeIndex + 1;
      setActive(next);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = activeIndex - 1 < 0 ? suggestions.length - 1 : activeIndex - 1;
      setActive(prev);
      return;
    }

    if (event.key === 'Enter' && activeIndex >= 0) {
      input.value = suggestions[activeIndex];
      hideList();
      return;
    }

    if (event.key === 'Tab' && activeIndex >= 0) {
      event.preventDefault();
      input.value = suggestions[activeIndex];
      hideList();
      input.setSelectionRange(input.value.length, input.value.length);
      return;
    }

    if (event.key === 'Escape') {
      hideList();
    }
  });

  document.addEventListener('click', (event) => {
    if (event.target === input || list.contains(event.target)) return;
    hideList();
  });

  window.addEventListener('resize', () => {
    if (!list.hidden) positionList();
  });
})();
// @license-end
