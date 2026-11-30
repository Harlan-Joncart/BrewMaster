const API_BASE = "https://punkapi.dev/api/v3";

async function requestJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Erreur HTTP ${response.status}`);
  return response.json();
}

export function fetchBeers() {
  return requestJSON(`${API_BASE}/beers?page=1&per_page=10`);
}

export function searchBeers(name) {
  const params = new URLSearchParams({
    page: "1",
    per_page: "10",
    beer_name: name.trim().replace(/\s+/g, "_")
  });
  return requestJSON(`${API_BASE}/beers?${params}`);
}

export function fetchRandomBeer() {
  return requestJSON(`${API_BASE}/beers/random`);
}
