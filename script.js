const API_URL = "https://rickandmortyapi.com/api/character";

const portalGrid = document.getElementById("portal-grid");

const fetchData = async () => {
  const res = await fetch(API_URL);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for API page ${apiPage}`);
  }

  const data = await res.json();
  return data;
};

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

const boot = async () => {
  try {
    portalGrid.replaceChildren();
    const characters = await fetchData();
    for (const c of characters.results) {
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
  } catch (err) {
    console.error("Error fetching characters:", err);
  }
};

boot();
