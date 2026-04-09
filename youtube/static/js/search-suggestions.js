// @license magnet:?xt=urn:btih:0b31508aeb0634b347b8270c7bee4d411b5d4109&dn=agpl-3.0.txt AGPL-v3-or-Later
(() => {
  const form = document.getElementById('site-search');
  if (!form) return;

  const input = form.querySelector('input.search-box');
  const datalist = document.getElementById('search-suggestions');
  if (!input || !datalist) return;

  const minChars = 2;
  const debounceMs = 150;
  let debounceTimer = null;
  let lastQuery = '';
  let controller = null;

  const clearSuggestions = () => {
    datalist.innerHTML = '';
  };

  const updateSuggestions = (items) => {
    datalist.innerHTML = '';
    items.forEach((text) => {
      const option = document.createElement('option');
      option.value = text;
      datalist.appendChild(option);
    });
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
      clearSuggestions();
      return;
    }

    debounceTimer = setTimeout(async () => {
      try {
        const items = await fetchSuggestions(query);
        if (input.value.trim() !== query) return;
        updateSuggestions(items);
      } catch (err) {
        clearSuggestions();
      }
    }, debounceMs);
  });
})();
// @license-end
