import { fetchBeers, fetchRandomBeer, searchBeers } from "../services/beerApi.js";
import { addLocalBeer, getAllBeers, saveBeers } from "../services/beerDb.js";
import { renderBeers, showStatus } from "../ui/beerView.js";

export function createBeerController() {
  const list = document.querySelector("#catalogue");
  const status = document.querySelector("#statut");
  const searchForm = document.querySelector("#recherche-form");
  const addForm = document.querySelector("#ajout-form");
  const buttons = [...document.querySelectorAll("button")];
  let beers = [];

  function setBusy(busy) {
    for (const button of buttons) button.disabled = busy;
  }

  function display(items, message, kind = "info") {
    renderBeers(list, items);
    showStatus(status, message, kind);
  }

  function setView(view) {
    const adding = view === "add";
    searchForm.hidden = adding;
    addForm.hidden = !adding;
    list.hidden = adding;
    document.querySelector("#vue-bibliotheque").setAttribute("aria-pressed", String(!adding));
    document.querySelector("#vue-ajout").setAttribute("aria-pressed", String(adding));
    if (adding) document.querySelector("#nom-local").focus();
  }

  async function loadBeers() {
    setBusy(true);
    showStatus(status, "Lecture du catalogue local…");
    try {
      beers = await getAllBeers();
      if (beers.length) display(beers, `${beers.length} fiche(s) lue(s) dans IndexedDB.`);
      else display([], "Catalogue vide. Connexion à l’API en cours…");

      try {
        const remoteBeers = await fetchBeers();
        await saveBeers(remoteBeers);
        const ids = new Set(remoteBeers.map((beer) => beer.id));
        beers = (await getAllBeers()).filter((beer) => ids.has(beer.id) || beer.local === true);
        localStorage.setItem("bieroScopeCatalogueIds", JSON.stringify([...ids]));
        display(beers, "Catalogue actualisé depuis Internet.");
      } catch (error) {
        console.info("API indisponible, conservation des fiches locales :", error);
        display(beers, beers.length
          ? "Mode hors connexion : les fiches locales restent disponibles."
          : "Mode hors connexion : aucune fiche n’est encore enregistrée.", "offline");
      }
    } catch (error) {
      console.error("Lecture IndexedDB impossible :", error);
      showStatus(status, "Impossible d’accéder aux fiches enregistrées.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function search(name) {
    setBusy(true);
    showStatus(status, "Recherche en cours…");
    try {
      const results = await searchBeers(name);
      await saveBeers(results);
      beers = await getAllBeers();
      display(results, results.length ? `${results.length} résultat(s) trouvé(s).` : "Aucun résultat.");
    } catch (error) {
      console.info("Recherche distante indisponible, recherche locale :", error);
      const query = name.trim().toLocaleLowerCase("fr");
      const results = beers.filter((beer) => (beer.name ?? "").toLocaleLowerCase("fr").includes(query));
      display(results, results.length
        ? "Résultats locaux : la recherche nécessite Internet pour consulter tout le catalogue."
        : "Aucun résultat local. La recherche complète nécessite une connexion.", results.length ? "offline" : "info");
    } finally {
      setBusy(false);
    }
  }

  async function showRandomBeer() {
    setBusy(true);
    showStatus(status, "Recherche d’une fiche au hasard…");
    try {
      const beer = await fetchRandomBeer();
      await saveBeers([beer]);
      beers = await getAllBeers();
      display([beer], "Fiche aléatoire chargée depuis Internet.");
    } catch (error) {
      console.info("Tirage distant indisponible :", error);
      if (!beers.length) beers = await getAllBeers();
      if (beers.length) {
        display([beers[Math.floor(Math.random() * beers.length)]], "Fiche choisie parmi les données locales.", "offline");
      } else {
        showStatus(status, "Aucune fiche locale disponible hors connexion.", "offline");
      }
    } finally {
      setBusy(false);
    }
  }

  async function addBeer(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await addLocalBeer({
        name: document.querySelector("#nom-local").value,
        description: document.querySelector("#description-locale").value
      });
      beers = await getAllBeers();
      display(beers.filter((beer) => beer.local), "Fiche locale enregistrée dans IndexedDB.");
      addForm.reset();
      setView("library");
    } catch (error) {
      console.error("Ajout local impossible :", error);
      showStatus(status, "La fiche n’a pas pu être enregistrée.", "error");
    } finally {
      setBusy(false);
    }
  }

  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.querySelector("#nom").value.trim();
    if (name) void search(name);
    else void loadBeers();
  });
  addForm.addEventListener("submit", (event) => void addBeer(event));
  document.querySelector("#charger").addEventListener("click", () => void loadBeers());
  document.querySelector("#aleatoire").addEventListener("click", () => void showRandomBeer());
  document.querySelector("#vue-bibliotheque").addEventListener("click", () => {
    setView("library");
    beers.length ? display(beers, `${beers.length} fiche(s) dans votre bibliothèque.`) : void loadBeers();
  });
  document.querySelector("#vue-ajout").addEventListener("click", () => setView("add"));

  const initialView = new URLSearchParams(location.search).get("view");
  setView(initialView === "add" ? "add" : "library");
  void loadBeers();
}
