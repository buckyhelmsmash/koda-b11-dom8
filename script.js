const API_URL = "https://rickandmortyapi.com/api/character";
const API_PAGE_SIZE = 20;
const UI_PAGE_SIZE = 6;

const paginator = pagination();
const portalGrid = document.getElementById("portal-grid");

const pageNumbers = document.getElementById("page-numbers");
const searchInput = document.getElementById("search-input");
searchInput.addEventListener("input", () => {
  syncSearchQueryToUrl(searchInput.value.trim());
});

let totalPages = 0;
let currentPage = 1;

function createEl(tag, attrs = {}, text = "") {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
  if (text) {
    el.textContent = text;
  }
  return el;
}

function renderCharacters(items) {
  portalGrid.replaceChildren();

  for (const c of items) {
    const card = createEl("article", { class: "portal-card" });
    const portrait = createEl("div", { class: "portal-portrait" });
    const image = createEl("img", {
      src: c.image,
      alt: c.name,
      class: "portrait-image",
      loading: "lazy",
    });
    const status = createEl(
      "span",
      { class: "portrait-status", "data-status": c.status },
      c.status,
    );

    const meta = createEl("div", { class: "card-meta" });
    const name = createEl("h2", { class: "card-name" }, c.name);
    const species = createEl("p", { class: "card-species" }, c.species);

    portrait.append(image, status);
    meta.append(name, species);
    card.append(portrait, meta);
    portalGrid.append(card);
  }
}

function renderSkeleton() {
  portalGrid.replaceChildren();

  for (let i = 0; i < UI_PAGE_SIZE; i++) {
    const card = createEl("article", { class: "portal-card" });
    const portrait = createEl("div", { class: "portal-portrait" });
    const image = createEl("div", { class: "skeleton skeleton-portrait" });

    const meta = createEl("div", { class: "card-meta" });
    const name = createEl("div", { class: "skeleton skeleton-line" });
    const species = createEl("div", { class: "skeleton skeleton-line short" });

    portrait.append(image);
    meta.append(name, species);
    card.append(portrait, meta);
    portalGrid.append(card);
  }
}

async function loadPage(page, { pushHistory = true } = {}) {
  console.log("loading page", page);
  renderSkeleton();
  // await new Promise((resolve) => setTimeout(resolve, 2000));
  try {
    const res = await paginator.getUiPage(page);

    currentPage = res.currentPage;
    totalPages = res.totalPages;

    renderCharacters(res.items);
    syncUrl(currentPage, pushHistory);
    renderPagination();
  } catch (e) {
    console.error("Error fetching characters:", e);
  }
}

// [1, "...", 10, 11, 12, 13, 14, "...", 138]

function getPageRange(currentPage, totalPages, siblings = 2) {
  if (totalPages < 1) {
    return [];
  } else if (totalPages === 1) {
    return [1];
  }
  const pages = [];

  for (let i = 1; i <= totalPages; i++) {
    const isFirstOrLast = i === 1 || i === totalPages;
    const isNearCurrent =
      i >= currentPage - siblings && i <= currentPage + siblings;

    if (isFirstOrLast || isNearCurrent) {
      const prev = pages[pages.length - 1];

      if (prev) {
        if (i - prev === 2) {
          pages.push(prev + 1);
        } else if (i - prev > 2) {
          pages.push("...");
        }
      }

      pages.push(i);
    }
  }

  return pages;
}

function renderPagination() {
  pageNumbers.replaceChildren();
  const pageRange = getPageRange(currentPage, totalPages);
  for (const page of pageRange) {
    if (page === "...") {
      pageNumbers.append(createEl("span", { class: "page-ellipsis" }, "..."));
      continue;
    }
    const btn = createEl(
      "button",
      { class: "page-btn", "data-page": page },
      String(page),
    );
    if (page === currentPage) {
      btn.classList.add("active");
      btn.setAttribute("disabled", true);
    }
    pageNumbers.append(btn);
  }
}

pageNumbers.addEventListener("click", (event) => {
  const page = event.target.dataset.page;
  console.log("event page", page);
  if (page) loadPage(Number(page));
});

function syncUrl(page, pushHistory = true) {
  const url = new URL(window.location.href);
  if (url.searchParams.get("page") === String(page)) return;

  url.searchParams.set("page", page);
  if (pushHistory) {
    window.history.pushState({}, "", url);
  } else {
    window.history.replaceState({}, "", url);
  }
}

function syncSearchQueryToUrl(query) {
  const url = new URL(window.location.href);

  if (query) {
    url.searchParams.set("search", query);
  } else {
    utl.searchParams.delete("search");
  }

  window.history.replaceState({}, "", url);
}

function pageFromUrl() {
  const page = Number(new URL(window.location.href).searchParams.get("page"));
  return page >= 1 ? page : 1;
}

loadPage(pageFromUrl(), { pushHistory: false });
window.addEventListener("popstate", () =>
  loadPage(pageFromUrl(), { pushHistory: false }),
);

// ui 6
// api 20
// cache?
// cursor
//
//
// page 1
//
// cache
// 1 [1-20]
// 2 [21-30]
//
// ui
// 1 [1-6]
// 2 [7-12]
//
//

function pagination() {
  const cache = new Map();
  let totalItems = 0;
  let totalApiPages = 0;

  async function fetchApiPage(page) {
    if (cache.has(page)) {
      return Promise.resolve(cache.get(page));
    }

    const params = new URLSearchParams({
      page,
    });

    return fetch(`${API_URL}?${params.toString()}`)
      .then((response) => {
        if (response.status === 404) {
          return null;
        }

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        return response.json();
      })
      .then((data) => {
        if (data === null) {
          totalItems = 0;
          totalApiPages = 0;
          return [];
        }

        totalItems = data.info.count;
        totalApiPages = data.info.pages;
        cache.set(page, data.results);

        return data.results;
      })
      .catch((err) => {
        console.error(`Error fetching API page ${page}:`, err);
        throw err;
      });
  }

  async function getUiPage(page = 1) {
    const startIndex = (page - 1) * UI_PAGE_SIZE; // index on UI
    // page 1 | (1-1)*6 = 0
    // page 2 | (2-1)*6 = 6
    // page 4 | (4-1)*6 = 18
    const endIndex = startIndex + UI_PAGE_SIZE - 1; // index on UI
    // page 1 | 0+6-1 = 5
    // page 2 | 6+6-1 = 11
    // page 4 | 18+6-1 = 23
    const firstApiPage = Math.floor(startIndex / API_PAGE_SIZE) + 1; // index on API
    // page 1 | (0/20)+1 = 1
    // page 2 | (6/20)+1 = 1
    // page 4 | (23/20)+1 = 2
    const lastApiPage = Math.floor(endIndex / API_PAGE_SIZE) + 1; // index on APi
    // page 1 | (5/6)+1 = 1
    // page 2 | (11/6)+1 = 2
    // page 4 | (23/6)+1 = 4

    const firstChunk = await fetchApiPage(firstApiPage);

    if (firstChunk.length === 0) {
      return {
        items: [],
        currentPage: page,
        totalPages: 0,
        totalItems: 0,
      };
    }

    let combinedItems = firstChunk;
    if (
      lastApiPage !== firstApiPage && // when must fetch 2 pages from API (ex: page 1 and 2)
      lastApiPage <= totalApiPages // prevent if exceeding the API total pages
    ) {
      const secondChunk = await fetchApiPage(lastApiPage);
      combinedItems = [...firstChunk, ...secondChunk];
    }

    const localOffset = startIndex % API_PAGE_SIZE; // range item showed for UI (6)
    // page 1 | 0 % 20 = 0
    // page 2 | 6 % 20 = 6
    // page 4 | 18 % 20 = 18
    const items = combinedItems.slice(localOffset, localOffset + UI_PAGE_SIZE);
    // page 1 | .slice(0,6)
    // page 2 | .slice(6,12)
    // page 4 | .slice(18,24)

    return {
      items,
      currentPage: page,
      totalPages: Math.ceil(totalItems / UI_PAGE_SIZE),
      totalItems,
    };
  }

  return {
    getUiPage,
  };
}
