const API_BASE = "https://punkapi.dev/api/v3";

export function renderBeers(container, beers) {
  container.replaceChildren();
  for (const beer of beers) {
    const card = document.createElement("article");
    card.className = "carte";
    const title = document.createElement("h2");
    title.textContent = beer.name ?? "Nom non renseigné";
    card.append(title);

    const tagline = document.createElement("p");
    tagline.textContent = beer.tagline ?? (beer.local ? "Fiche locale" : "Sous-titre non renseigné");
    card.append(tagline);
    const description = document.createElement("p");
    description.textContent = beer.description ?? "Description non renseignée";
    card.append(description);

    if (beer.abv != null || beer.ibu != null) {
      const details = document.createElement("p");
      details.textContent = `Alcool : ${beer.abv ?? "Non renseigné"} % · IBU : ${beer.ibu ?? "Non renseigné"}`;
      card.append(details);
    }
    if (beer.image) {
      const image = document.createElement("img");
      image.src = `${API_BASE}/images/${encodeURIComponent(beer.image)}`;
      image.alt = `Illustration de ${beer.name ?? "la bière"}`;
      image.loading = "lazy";
      image.addEventListener("error", () => image.remove(), { once: true });
      card.append(image);
    }
    container.append(card);
  }
}

export function showStatus(element, message, kind = "info") {
  element.textContent = message;
  element.classList.toggle("erreur", kind === "error");
  element.classList.toggle("hors-ligne", kind === "offline");
}
