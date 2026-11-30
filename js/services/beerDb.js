const DB_NAME = "BeerDB";
const DB_VERSION = 1;
const STORE_NAME = "beers";

export function openBeerDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("name", "name", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("La mise à niveau de BeerDB est bloquée par un autre onglet."));
  });
}

export async function getAllBeers() {
  const db = await openBeerDB();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      transaction.onabort = () => reject(transaction.error ?? new Error("Lecture IndexedDB annulée."));
    });
  } finally {
    db.close();
  }
}

export async function saveBeers(beers) {
  if (beers.length === 0) return;
  const db = await openBeerDB();
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      for (const beer of beers) store.put(beer);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error("Écriture IndexedDB annulée."));
    });
  } finally {
    db.close();
  }
}

export async function addLocalBeer({ name, description }) {
  const db = await openBeerDB();
  const beer = {
    id: `local-${crypto.randomUUID()}`,
    name: name.trim(),
    tagline: "Fiche ajoutée localement",
    description: description.trim(),
    abv: null,
    ibu: null,
    local: true
  };
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).add(beer);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error("Ajout IndexedDB annulé."));
    });
    return beer;
  } finally {
    db.close();
  }
}
