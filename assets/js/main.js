const service = new PortfolioService(window.APP_SCRIPT_URL);
let portfolioCache = [];
let activeTag = '';

document.addEventListener('DOMContentLoaded', async () => {
  await loadPortfolios();
  bindEvents();
});

async function loadPortfolios() {
  toggleLoading(true);
  try {
    const { portfolios } = await service.fetchPortfolios();
    portfolioCache = portfolios;
    renderGrid(portfolios);
  } catch (error) {
    console.error(error);
    showError('Unable to load portfolios. Please refresh.');
  } finally {
    toggleLoading(false);
  }
}

function bindEvents() {
  const searchInput = document.querySelector('#searchInput');
  searchInput?.addEventListener('input', handleFilter);

  document.querySelectorAll('#tagFilters [data-tag]').forEach(btn => {
    btn.addEventListener('click', handleTagClick);
  });

  const form = document.querySelector('#addPortfolioForm');
  form?.addEventListener('submit', handleFormSubmit);
}

function handleTagClick(e) {
  document.querySelectorAll('#tagFilters button').forEach(b => b.classList.remove('active'));
  e.currentTarget.classList.add('active');
  activeTag = e.currentTarget.dataset.tag;
  handleFilter();
}

function handleFilter() {
  const query = document.querySelector('#searchInput')?.value.toLowerCase() || '';
  const filtered = portfolioCache.filter(item => {
    if (activeTag) {
      const tags = (item.tags || '').toLowerCase().split(',').map(t => t.trim()).filter(Boolean);
      if (!tags.includes(activeTag)) return false;
    }
    if (!query) return true;
    const corpus = `${item.name} ${item.role} ${item.description || ''} ${item.tags || ''}`.toLowerCase();
    return corpus.includes(query);
  });
  renderGrid(filtered);
}

function renderGrid(list) {
  const grid = document.querySelector('#portfolioGrid');
  if (!grid) return;

  if (!list.length) {
    grid.classList.remove('d-none');
    grid.innerHTML = '<p class="text-muted text-start">No portfolios found.</p>';
    return;
  }

  grid.classList.remove('d-none');
  grid.innerHTML = list.map(item => `
    <div class="col">
      <div class="card h-100 shadow-sm border-0">
        <img src="${item.thumbnail_url || 'assets/img/placeholder.png'}" class="card-img-top" alt="${item.name}">
        <div class="card-body text-start">
          <h5 class="card-title mb-1">${item.name}</h5>
          <p class="text-muted small mb-3">${item.role}</p>
          <p class="card-text mb-3">${item.description || ''}</p>
          <div class="mb-3">${renderTags(item.tags)}</div>
          <a href="${item.github_url}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">View GitHub</a>
        </div>
      </div>
    </div>
  `).join('');
}

function renderTags(tags = '') {
  return tags.split(',')
    .map(tag => tag.trim())
    .filter(Boolean)
    .map(tag => `<span class="badge bg-light text-dark me-1 mb-1 text-capitalize">${tag}</span>`)
    .join('');
}

async function handleFormSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submitBtn = form.querySelector('button[type="submit"]');
  const errorBox = document.querySelector('#formError');
  errorBox?.classList.add('d-none');

  const formData = collectFormData(form);
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving...';

  try {
    await submitPortfolio(formData);
    form.reset();
    const modalElement = document.querySelector('#addPortfolioModal');
    bootstrap?.Modal.getInstance(modalElement)?.hide();
    await loadPortfolios();
  } catch (err) {
    if (errorBox) {
      errorBox.textContent = err.message || 'Failed to save portfolio.';
      errorBox.classList.remove('d-none');
    } else {
      alert(err.message || 'Failed to save portfolio.');
    }
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save';
  }
}

function collectFormData(form) {
  const data = Object.fromEntries(new FormData(form));
  data.tags = data.tags
    ? data.tags.split(',').map(tag => tag.trim()).filter(Boolean)
    : [];
  data.highlight = form.highlight?.checked || false;
  return data;
}

async function submitPortfolio(formData) {
    const params = new URLSearchParams();
    Object.entries(formData).forEach(([key, value]) => {
      params.append(key, Array.isArray(value) ? value.join(',') : value);
    });
  
    const res = await fetch(window.APP_SCRIPT_URL, {
      method: 'POST',
      body: params // no custom headers → no preflight
    });
  
    const result = await res.json();
    if (!result.success) throw new Error(result.message || 'Submission failed');
    return result;
  }

function toggleLoading(show) {
  document.querySelector('#loadingState')?.classList.toggle('d-none', !show);
  if (!show) document.querySelector('#portfolioGrid')?.classList.remove('d-none');
}

function showError(message) {
  const alert = document.querySelector('#errorState');
  alert?.classList.remove('d-none');
  if (alert) alert.textContent = message;
}