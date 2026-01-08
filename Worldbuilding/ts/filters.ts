((): void => {
  const Utils = window.WB?.Utils;
  const Store = window.WB?.Store;
  if (!Utils || !Store) throw new Error("Dépendances manquantes (Utils/Store).");

  const Filters: WBFiltersAPI = {
    getActive: () => ({ q: "", type: "", tag: "" }),
    nodeMatches: () => false,
    visibleIds: () => new Set<string>(),
  };

  Filters.getActive = (): WBFiltersState => {
    const searchInput = document.getElementById("searchInput") as HTMLInputElement | null;
    const typeFilter = document.getElementById("typeFilter") as HTMLSelectElement | null;
    const tagFilter = document.getElementById("tagFilter") as HTMLInputElement | null;

    return {
      q: Utils.normalizeSpaces(searchInput?.value || ""),
      type: typeFilter?.value || "",
      tag: Utils.normalizeSpaces(tagFilter?.value || ""),
    };
  };

  function nodeMatchesSearch(n: WBNode, q: string): boolean {
    if (!q) return true;
    const t = q.toLowerCase();
    return (
      (n.name || "").toLowerCase().includes(t) ||
      (n.description || "").toLowerCase().includes(t) ||
      (n.tags || []).some((x) => (x || "").toLowerCase().includes(t))
    );
  }

  Filters.nodeMatches = (n: WBNode, f: WBFiltersState): boolean => {
    if (f.type && n.type !== f.type) return false;
    if (f.tag && !(n.tags || []).includes(f.tag)) return false;
    if (f.q && !nodeMatchesSearch(n, f.q)) return false;
    return true;
  };

  Filters.visibleIds = (f: WBFiltersState): Set<string> => {
    const set = new Set<string>();
    for (const n of Store.state.nodes) {
      if (Filters.nodeMatches(n, f)) set.add(n.id);
    }
    return set;
  };

  window.WB = window.WB || ({} as any);
  window.WB.Filters = Filters;
})();
