// modal.ts
((): void => {
  const Utils = window.WB?.Utils;
  const Store = window.WB?.Store;
  const Renderer = window.WB?.Renderer;

  if (!Utils || !Store || !Renderer) {
    throw new Error("Dépendances manquantes (Utils/Store/Renderer).");
  }

  type NodeType = "initial" | "event" | "character" | "place" | "faction" | "item" | "creature" | "ressource";
  type FieldKind = "text" | "number" | "select" | "checkbox" | "date";
  type FieldValue = string | number | boolean | null;

  type WBNodeExt = WBNode & {
    reference?: string | null;
    typeData?: Record<string, Record<string, FieldValue>>;
    imageUrl?: string | null; // optionnel (si tu veux distinguer de image base64)
  };

  const asExt = (n: WBNode): WBNodeExt => n as WBNodeExt;

  const TYPE_LABEL: Record<string, string> = {
    initial: "Initial",
    event: "Événement",
    character: "Personnage",
    place: "Lieu",
    faction: "Faction",
    item: "Objet",
    creature: "Créature",
    ressource: "Ressource",
  };

  interface FieldDef {
    key: string;
    label: string;
    kind: FieldKind;
    placeholder?: string;
    options?: Array<{ value: string; label: string }>;
    min?: number;
    step?: number;
  }

  const ITEM_POWER_OPTIONS: Array<{ value: string; label: string }> = [
    { value: "commun", label: "Commun" },
    { value: "peu_commun", label: "Peu commun" },
    { value: "rare", label: "Rare" },
    { value: "tres_rare", label: "Très rare" },
    { value: "legendaire", label: "Légendaire" },
    { value: "artefact", label: "Artefact" },
  ];

  const CREATURE_SIZE_OPTIONS: Array<{ value: string; label: string }> = [
    { value: "TP", label: "TP" },
    { value: "P", label: "P" },
    { value: "M", label: "M" },
    { value: "G", label: "G" },
    { value: "TG", label: "TG" },
    { value: "Gig", label: "Gig" },
  ];

  const TYPE_FIELDS: Record<NodeType, FieldDef[]> = {
    initial: [],

    event: [
      { key: "startDate", label: "Date de début", kind: "date" },
      { key: "endDate", label: "Date de fin", kind: "date" },
      { key: "eventType", label: "Type d'événement", kind: "text", placeholder: "Guerre, fête, ..." },
    ],

    character: [
      { key: "age", label: "Âge", kind: "number", min: 0, step: 1 },
      { key: "species", label: "Espèce", kind: "text", placeholder: "Humain, elfe, ..." },
      { key: "sex", label: "Sexe", kind: "text", placeholder: "Libre" },
      { key: "role", label: "Rôle", kind: "text", placeholder: "Guerrier, lanceur de sort, ..." },
    ],

    place: [
      { key: "climate", label: "Climat", kind: "text", placeholder: "Tempéré, aride, ..." },
      { key: "placeType", label: "Type de lieu", kind: "text", placeholder: "Région, ville, bourg, ..." },
      { key: "population", label: "Population (≈)", kind: "number", min: 0, step: 1 },
    ],

    faction: [
      { key: "factionType", label: "Type de faction", kind: "text", placeholder: "Culte, famille, guilde, ..." },
      { key: "memberCount", label: "Nombre de membres (≈)", kind: "number", min: 0, step: 1 },
    ],

    item: [
      { key: "isMagical", label: "Magique", kind: "checkbox" },
      { key: "itemType", label: "Type d'objet", kind: "text", placeholder: "Armure, arme, parchemin, ..." },
      { key: "isUnique", label: "Unique", kind: "checkbox" },
      { key: "power", label: "Puissance", kind: "select", options: ITEM_POWER_OPTIONS },
    ],

    creature: [
      {
        key: "creatureType",
        label: "Type de créature",
        kind: "text",
        placeholder: "Monstruosité, aberration, humanoïde, ...",
      },
      { key: "strategy", label: "Stratégie", kind: "text", placeholder: "Meute, solitaire, ..." },
      { key: "size", label: "Taille", kind: "select", options: CREATURE_SIZE_OPTIONS },
    ],

    ressource: [
      { key: "resourceType", label: "Type de ressource", kind: "text", placeholder: "Minéral, végétal, organique, ..." },
      { key: "rarity", label: "Rareté / Précieuseté", kind: "text", placeholder: "Commun, rare, précieux, ..." },
    ],
  };

  const TYPE_DEFAULTS: Record<NodeType, Record<string, FieldValue>> = {
    initial: {},
    event: { startDate: "", endDate: null, eventType: "" },
    character: { age: null, species: "", sex: "", role: "" },
    place: { climate: "", placeType: "", population: null },
    faction: { factionType: "", memberCount: null },
    item: { isMagical: false, itemType: "", isUnique: false, power: "commun" },
    creature: { creatureType: "", strategy: "", size: "M" },
    ressource: { resourceType: "", rarity: "" },
  };

  function asNodeType(t: string | null | undefined): NodeType {
    const v = (t || "initial") as NodeType;
    return (TYPE_FIELDS[v] ? v : "initial") as NodeType;
  }

  function ensureTypeData(n0: WBNode, t: NodeType): Record<string, FieldValue> {
    const n = asExt(n0);
    if (!n.typeData || typeof n.typeData !== "object") n.typeData = {};
    const base = { ...(TYPE_DEFAULTS[t] || {}) };
    const existing = (n.typeData[t] || {}) as Record<string, FieldValue>;
    n.typeData[t] = { ...base, ...existing };
    return n.typeData[t] as Record<string, FieldValue>;
  }

  const Modal: WBModalAPI = {
    open: () => undefined,
    close: () => undefined,
    init: () => undefined,
  };

  const els: {
    modalClose?: HTMLElement | null;
    modalTitle?: HTMLElement | null;
    modalTypeBadge?: HTMLElement | null;

    fType?: HTMLSelectElement | null;
    fName?: HTMLInputElement | null;
    fDesc?: HTMLTextAreaElement | null;
    fTags?: HTMLInputElement | null;

    fRef?: HTMLInputElement | null;

    fImg?: HTMLInputElement | null; // file input existant
    fImgUrl?: HTMLInputElement | null; // injecté
    imgPreview?: HTMLElement | null;

    typeFields?: HTMLElement | null;

    fRel?: HTMLInputElement | null;
    fTarget?: HTMLSelectElement | null;
    btnAddLink?: HTMLButtonElement | null;
    linksTable?: HTMLElement | null;

    btnSave?: HTMLButtonElement | null;
    btnDelete?: HTMLButtonElement | null;
    btnFocus?: HTMLButtonElement | null;
    btnDuplicate?: HTMLButtonElement | null;
  } = {};

  let modalNodeId: string | null = null;
  let stagedImage: string | null = null; // base64 ou URL

  function getNode(id: string | null): WBNode | null {
    if (!id) return null;
    return Store.state.nodes.find((n) => n.id === id) || null;
  }

  function toast(msg: string): void {
    window.WB?.Sidebar?.toast?.(msg);
  }

  function renderSuggestions(): void {
    const tagsDl = document.getElementById("tagsDatalist") as HTMLDataListElement | null;
    const relDl = document.getElementById("relationsDatalist") as HTMLDataListElement | null;
    if (!tagsDl || !relDl) return;

    const tags = Store.getTopKeys(Store.state.catalog.tags, 120);
    const rels = Store.getTopKeys(Store.state.catalog.relations, 120);

    tagsDl.innerHTML = tags.map((t) => `<option value="${Utils.escapeHtml(t)}"></option>`).join("");
    relDl.innerHTML = rels.map((r) => `<option value="${Utils.escapeHtml(r)}"></option>`).join("");
  }

  function renderImagePreview(src: string | null): void {
    if (!els.imgPreview) return;
    els.imgPreview.innerHTML = "";
    if (src) {
      const img = document.createElement("img");
      img.src = src;
      els.imgPreview.appendChild(img);
    } else {
      els.imgPreview.innerHTML = `<span class="muted">Aucune image</span>`;
    }
  }

  function getFicheCard(): HTMLElement | null {
    // on vise la 1ère card dans l'inspector (celle qui contient #fType)
    const panel = document.getElementById("inspector");
    if (!panel) return null;
    const fType = panel.querySelector("#fType");
    if (!fType) return null;
    return (fType.closest(".card") as HTMLElement | null) || null;
  }

  function ensureReferenceUI(): void {
    const card = getFicheCard();
    if (!card) return;

    const existing = card.querySelector("#fRef") as HTMLInputElement | null;
    if (existing) {
      els.fRef = existing;
      return;
    }

    const block = document.createElement("div");
    block.className = "field";

    const label = document.createElement("label");
    label.htmlFor = "fRef";
    label.textContent = "Référence (PDF)";

    const input = document.createElement("input");
    input.id = "fRef";
    input.type = "text";
    input.maxLength = 100;
    input.placeholder = "Ex: Tome 2 p.134 / Chapitre 3 / etc…";

    input.addEventListener("input", () => {
      if (input.value.length > 100) input.value = input.value.slice(0, 100);
    });

    block.appendChild(label);
    block.appendChild(input);

    const tagsField = card.querySelector("#fTags")?.closest(".field");
    if (tagsField) tagsField.insertAdjacentElement("afterend", block);
    else card.appendChild(block);

    els.fRef = input;
  }

  function ensureImageUrlUI(): void {
    const imgFile = document.getElementById("fImg") as HTMLInputElement | null;
    if (!imgFile) return;
    const card = imgFile.closest(".card") as HTMLElement | null;
    if (!card) return;

    const existing = card.querySelector("#fImgUrl") as HTMLInputElement | null;
    if (existing) {
      els.fImgUrl = existing;
      return;
    }

    // injecte un champ "Lien image" AU-DESSUS de l'upload (ou juste après le label)
    const block = document.createElement("div");
    block.className = "field";

    const label = document.createElement("label");
    label.htmlFor = "fImgUrl";
    label.textContent = "Lien d'image";

    const input = document.createElement("input");
    input.id = "fImgUrl";
    input.type = "text";
    input.placeholder = "https://... ou data:image/...";

    input.addEventListener("change", () => {
      const raw = (input.value || "").trim();
      if (!raw) {
        stagedImage = null;
        renderImagePreview(null);
        return;
      }
      const looksLikeUrl = /^https?:\/\//i.test(raw) || /^data:image\//i.test(raw);
      if (!looksLikeUrl) return;
      stagedImage = raw;
      renderImagePreview(stagedImage);
    });

    block.appendChild(label);
    block.appendChild(input);

    // insertion : juste avant le champ file (dans sa .field)
    const fileField = imgFile.closest(".field");
    if (fileField) fileField.insertAdjacentElement("beforebegin", block);
    else card.appendChild(block);

    els.fImgUrl = input;
  }

  function ensureTypeFieldsUI(): void {
    const card = getFicheCard();
    if (!card) return;

    const existing = card.querySelector("#typeFields") as HTMLElement | null;
    if (existing) {
      els.typeFields = existing;
      return;
    }

    const wrap = document.createElement("div");
    wrap.id = "typeFields";
    wrap.className = "type-fields";

    // insertion : après fRef si présent, sinon après tags
    const refField = card.querySelector("#fRef")?.closest(".field");
    const tagsField = card.querySelector("#fTags")?.closest(".field");

    if (refField) refField.insertAdjacentElement("afterend", wrap);
    else if (tagsField) tagsField.insertAdjacentElement("afterend", wrap);
    else card.appendChild(wrap);

    els.typeFields = wrap;
  }

  function renderTypeFields(nodeId: string): void {
    const n0 = getNode(nodeId);
    if (!n0 || !els.typeFields) return;

    const t = asNodeType(n0.type);
    const defs = TYPE_FIELDS[t] || [];
    const data = ensureTypeData(n0, t);

    els.typeFields.innerHTML = "";

    if (!defs.length) {
      els.typeFields.innerHTML = `<div class="mini muted">Aucun champ spécifique pour ce type.</div>`;
      return;
    }

    const title = document.createElement("div");
    title.className = "mini";
    title.style.marginTop = "8px";
    title.style.opacity = "0.85";
    title.textContent = "Champs spécifiques";
    els.typeFields.appendChild(title);

    for (const def of defs) {
      const row = document.createElement("div");
      row.className = "field";

      const label = document.createElement("label");
      label.htmlFor = `tf_${def.key}`;
      label.textContent = def.label;

      let input: HTMLElement;

      if (def.kind === "select") {
        const sel = document.createElement("select");
        sel.id = `tf_${def.key}`;
        sel.className = "input";
        for (const o of def.options || []) {
          const opt = document.createElement("option");
          opt.value = o.value;
          opt.textContent = o.label;
          sel.appendChild(opt);
        }
        sel.value = String((data[def.key] ?? "") as string);
        sel.addEventListener("change", () => {
          data[def.key] = sel.value;
          Store.save();
        });
        input = sel;
      } else if (def.kind === "checkbox") {
        const cb = document.createElement("input");
        cb.id = `tf_${def.key}`;
        cb.type = "checkbox";
        cb.checked = Boolean(data[def.key]);
        cb.addEventListener("change", () => {
          data[def.key] = cb.checked;
          Store.save();
        });
        input = cb;
      } else {
        const inp = document.createElement("input");
        inp.id = `tf_${def.key}`;
        inp.className = "input";
        inp.type = def.kind === "date" ? "date" : def.kind === "number" ? "number" : "text";
        if (def.placeholder) inp.placeholder = def.placeholder;
        if (def.min != null) inp.min = String(def.min);
        if (def.step != null) inp.step = String(def.step);

        const v = data[def.key];
        inp.value = v === null || v === undefined ? "" : String(v);

        inp.addEventListener("change", () => {
          if (def.kind === "number") {
            const raw = inp.value.trim();
            if (!raw) data[def.key] = null;
            else {
              const num = Number(raw);
              data[def.key] = Number.isFinite(num) ? num : null;
            }
          } else if (def.kind === "date") {
            const raw = inp.value.trim();
            data[def.key] = raw ? raw : null;
          } else {
            data[def.key] = inp.value;
          }
          Store.save();
        });

        input = inp;
      }

      row.appendChild(label);
      row.appendChild(input);
      els.typeFields.appendChild(row);
    }
  }

  function ensureTargetFilterUI(): void {
    if (!els.fTarget) return;

    const wrap = els.fTarget.parentElement;
    if (!wrap) return;

    if (document.getElementById("fTargetFilter")) return;

    const inp = document.createElement("input");
    inp.type = "text";
    inp.id = "fTargetFilter";
    inp.placeholder = "Filtrer les nœuds…";
    inp.autocomplete = "off";

    const label = wrap.querySelector("label");
    if (label && label.nextSibling) {
      wrap.insertBefore(inp, label.nextSibling);
    } else {
      wrap.insertBefore(inp, wrap.firstChild);
    }

    inp.addEventListener("input", () => {
      renderTargetOptions(modalNodeId, inp.value || "");
    });

    inp.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        inp.value = "";
        renderTargetOptions(modalNodeId, "");
        els.fTarget?.focus();
      }
    });
  }

  function renderTargetOptions(currentId: string | null, filterText = ""): void {
    if (!els.fTarget) return;

    const prevSelected = els.fTarget.value;
    els.fTarget.innerHTML = "";

    const q = (filterText || "").trim().toLowerCase();

    let opts = Store.state.nodes.filter((n) => n.id !== (currentId || ""));

    if (q) {
      opts = opts.filter((n) => {
        const name = (n.name || "Sans nom").toLowerCase();
        const type = (TYPE_LABEL[String(n.type)] || String(n.type) || "").toLowerCase();
        return name.includes(q) || type.includes(q);
      });
    }

    if (!opts.length) {
      const o = document.createElement("option");
      o.value = "";
      o.textContent = q ? "Aucun résultat" : "Aucun autre nœud";
      els.fTarget.appendChild(o);
      els.fTarget.disabled = true;
      return;
    }

    els.fTarget.disabled = false;

    opts.sort((a, b) => {
      const na = (a.name || "").toLowerCase();
      const nb = (b.name || "").toLowerCase();
      return na.localeCompare(nb, "fr");
    });

    for (const n of opts) {
      const o = document.createElement("option");
      o.value = n.id;
      o.textContent = `${n.name || "Sans nom"} — ${TYPE_LABEL[String(n.type)] || String(n.type)}`;
      els.fTarget.appendChild(o);
    }

    if (prevSelected && getNode(prevSelected)) {
      const stillExists = Array.from(els.fTarget.options).some((o) => o.value === prevSelected);
      if (stillExists) els.fTarget.value = prevSelected;
    }
  }

  function resetTargetFilter(): void {
    const inp = document.getElementById("fTargetFilter") as HTMLInputElement | null;
    if (inp) inp.value = "";
  }

  function renderLinksTable(nodeId: string): void {
    const n = getNode(nodeId);
    if (!els.linksTable) return;

    els.linksTable.innerHTML = "";
    if (!n) return;

    const links = n.links || [];
    if (!links.length) {
      els.linksTable.innerHTML = `<div class="mini muted">Aucun lien pour le moment.</div>`;
      return;
    }

    for (const [idx, l] of links.entries()) {
      const t = getNode(l.targetId);
      const chip = document.createElement("div");
      chip.className = "link-chip";

      chip.innerHTML = `
        <div class="txt">
          <div class="top">${Utils.escapeHtml(l.relation)}</div>
          <div class="bot">→ ${Utils.escapeHtml(t?.name || "Cible inconnue")} (${Utils.escapeHtml(
        TYPE_LABEL[String(t?.type || "")] || String(t?.type || "—")
      )})</div>
        </div>
      `;

      const actions = document.createElement("div");
      actions.className = "row";
      actions.style.gap = "8px";
      actions.style.flex = "0 0 auto";

      const btnGo = document.createElement("button");
      btnGo.className = "btn small";
      btnGo.textContent = "Aller";
      btnGo.addEventListener("click", () => {
        if (t) {
          Store.state.selectedId = t.id;
          window.WB?.Sidebar?.focusNode?.(t.id);
          Store.save();
          Renderer.draw();
          Modal.open(t.id);
        }
      });

      const btnRm = document.createElement("button");
      btnRm.className = "btn small danger";
      btnRm.textContent = "Retirer";
      btnRm.addEventListener("click", () => {
        const nn = getNode(nodeId);
        if (!nn) return;
        nn.links.splice(idx, 1);
        Store.cleanup();
        Store.rebuildCatalog();
        Store.save();
        renderSuggestions();
        renderLinksTable(nodeId);
        window.WB?.Sidebar?.render?.();
        toast("Lien retiré.");
      });

      actions.appendChild(btnGo);
      actions.appendChild(btnRm);
      chip.appendChild(actions);
      els.linksTable.appendChild(chip);
    }
  }

  function clearInspector(): void {
    modalNodeId = null;
    stagedImage = null;

    if (els.modalTitle) els.modalTitle.textContent = "Sélectionne un nœud";
    if (els.modalTypeBadge) els.modalTypeBadge.textContent = "—";

    if (els.fName) els.fName.value = "";
    if (els.fDesc) els.fDesc.value = "";
    if (els.fTags) els.fTags.value = "";
    if (els.fRef) els.fRef.value = "";
    if (els.fImgUrl) els.fImgUrl.value = "";

    if (els.fRel) els.fRel.value = "";

    resetTargetFilter();

    if (els.fTarget) {
      els.fTarget.innerHTML = "";
      els.fTarget.disabled = true;
    }

    if (els.linksTable) {
      els.linksTable.innerHTML = `<div class="mini muted">Aucun nœud sélectionné.</div>`;
    }

    if (els.typeFields) els.typeFields.innerHTML = "";

    renderImagePreview(null);

    if (els.fImg) els.fImg.value = "";
  }

  Modal.open = (nodeId: string): void => {
    const n0 = getNode(nodeId);
    if (!n0) return;
    const n = asExt(n0);

    modalNodeId = nodeId;
    stagedImage = null;

    if (els.modalTitle) els.modalTitle.textContent = n.name || "Sans nom";
    if (els.modalTypeBadge) els.modalTypeBadge.textContent = TYPE_LABEL[String(n.type)] || String(n.type);

    if (els.fType) els.fType.value = String(n.type);
    if (els.fName) els.fName.value = n.name || "";
    if (els.fDesc) els.fDesc.value = n.description || "";
    if (els.fTags) els.fTags.value = (n.tags || []).join(", ");
    if (els.fRef) els.fRef.value = (n.reference || "").slice(0, 100);

    // Image : si l'image est une URL http(s) ou data:image, on la reflète dans le champ URL
    if (els.fImgUrl) {
      const img = (n.image || "").trim();
      const isUrl = /^https?:\/\//i.test(img) || /^data:image\//i.test(img);
      els.fImgUrl.value = isUrl ? img : "";
    }

    ensureTypeFieldsUI();
    renderTypeFields(nodeId);

    renderSuggestions();
    renderImagePreview(n.image);

    ensureTargetFilterUI();
    resetTargetFilter();
    renderTargetOptions(nodeId, "");

    renderLinksTable(nodeId);
  };

  Modal.close = (): void => {
    const panel = document.getElementById("inspector");
    if (panel) panel.classList.toggle("is-collapsed");
  };

  Modal.init = (): void => {
    els.modalClose = document.getElementById("modalClose");
    els.modalTitle = document.getElementById("modalTitle");
    els.modalTypeBadge = document.getElementById("modalTypeBadge");

    els.fType = document.getElementById("fType") as HTMLSelectElement | null;
    els.fName = document.getElementById("fName") as HTMLInputElement | null;
    els.fDesc = document.getElementById("fDesc") as HTMLTextAreaElement | null;
    els.fTags = document.getElementById("fTags") as HTMLInputElement | null;

    els.fImg = document.getElementById("fImg") as HTMLInputElement | null;
    els.imgPreview = document.getElementById("imgPreview");

    els.fRel = document.getElementById("fRel") as HTMLInputElement | null;
    els.fTarget = document.getElementById("fTarget") as HTMLSelectElement | null;
    els.btnAddLink = document.getElementById("btnAddLink") as HTMLButtonElement | null;
    els.linksTable = document.getElementById("linksTable");

    els.btnSave = document.getElementById("btnSave") as HTMLButtonElement | null;
    els.btnDelete = document.getElementById("btnDelete") as HTMLButtonElement | null;
    els.btnFocus = document.getElementById("btnFocus") as HTMLButtonElement | null;
    els.btnDuplicate = document.getElementById("btnDuplicate") as HTMLButtonElement | null;

    // ✅ Ajoute tous les types dans le select Type sans modifier l'HTML
    if (els.fType) {
      const wanted: Array<{ value: NodeType; label: string }> = [
        { value: "initial", label: "Initial" },
        { value: "event", label: "Événement" },
        { value: "character", label: "Personnage" },
        { value: "place", label: "Lieu" },
        { value: "faction", label: "Faction" },
        { value: "item", label: "Objet" },
        { value: "creature", label: "Créature" },
        { value: "ressource", label: "Ressource" },
      ];

      for (const w of wanted) {
        if (!els.fType.querySelector(`option[value="${w.value}"]`)) {
          const opt = document.createElement("option");
          opt.value = w.value;
          opt.textContent = w.label;
          els.fType.appendChild(opt);
        }
      }
    }

    ensureTargetFilterUI();
    ensureReferenceUI();
    ensureTypeFieldsUI();
    ensureImageUrlUI();

    els.modalClose?.addEventListener("click", () => Modal.close());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") Modal.close();
    });

    els.fType?.addEventListener("change", () => {
      const n0 = getNode(modalNodeId);
      if (!n0 || !els.fType) return;

      n0.type = els.fType.value;
      if (els.modalTypeBadge) els.modalTypeBadge.textContent = TYPE_LABEL[String(n0.type)] || String(n0.type);

      ensureTypeData(n0, asNodeType(n0.type));
      renderTypeFields(modalNodeId!);

      Store.save();
    });

    // Upload fichier image => base64
    els.fImg?.addEventListener("change", async () => {
      if (!els.fImg) return;

      const file = els.fImg.files && els.fImg.files[0];
      if (file) {
        stagedImage = await Utils.fileToBase64(file);
        renderImagePreview(stagedImage);
      }
    });

    els.btnAddLink?.addEventListener("click", () => {
      const n = getNode(modalNodeId);
      if (!n) return toast("Aucun nœud sélectionné.");

      const rel = Utils.normalizeSpaces(els.fRel?.value || "");
      const tid = els.fTarget?.value || "";

      if (!rel) return toast("Relation vide.");
      if (!tid || !getNode(tid)) return toast("Cible introuvable.");

      n.links = n.links || [];
      n.links.push({ targetId: tid, relation: rel });

      Store.ensureCatalog();
      Store.bumpCatalog(Store.state.catalog.relations, rel);

      if (els.fRel) els.fRel.value = "";

      const q = (document.getElementById("fTargetFilter") as HTMLInputElement | null)?.value || "";
      renderTargetOptions(modalNodeId, q);

      Store.cleanup();
      Store.rebuildCatalog();
      Store.save();

      renderSuggestions();
      renderLinksTable(modalNodeId!);
      window.WB?.Sidebar?.render?.();
      toast("Lien ajouté.");
    });

    els.btnSave?.addEventListener("click", () => {
      const n0 = getNode(modalNodeId);
      if (!n0) return toast("Aucun nœud sélectionné.");
      const n = asExt(n0);

      if (els.fType) n.type = els.fType.value;
      n.name = Utils.normalizeSpaces(els.fName?.value || "");
      n.description = (els.fDesc?.value || "").trim();
      n.tags = Utils.normTags(els.fTags?.value || "");

      if (els.fRef) n.reference = (els.fRef.value || "").slice(0, 100) || "";

      // Image : priorité à stagedImage (upload ou url changée),
      // sinon si fImgUrl contient une URL, on la prend.
      const urlRaw = (els.fImgUrl?.value || "").trim();
      const urlLooksOk = /^https?:\/\//i.test(urlRaw) || /^data:image\//i.test(urlRaw);

      if (stagedImage !== null) n.image = stagedImage;
      else if (urlLooksOk) n.image = urlRaw;

      ensureTypeData(n, asNodeType(n.type));

      Store.ensureCatalog();
      for (const t of n.tags) Store.bumpCatalog(Store.state.catalog.tags, t);

      Store.cleanup();
      Store.rebuildCatalog();
      Store.save();

      renderSuggestions();

      const q = (document.getElementById("fTargetFilter") as HTMLInputElement | null)?.value || "";
      renderTargetOptions(modalNodeId, q);

      renderLinksTable(modalNodeId!);

      window.WB?.Sidebar?.render?.();
      toast("Nœud enregistré.");
    });

    els.btnDelete?.addEventListener("click", () => {
      const n = getNode(modalNodeId);
      if (!n) return toast("Aucun nœud sélectionné.");
      const id = n.id;

      Store.state.nodes = Store.state.nodes.filter((x) => x.id !== id);
      for (const other of Store.state.nodes) {
        other.links = (other.links || []).filter((l) => l.targetId !== id);
      }
      if (Store.state.selectedId === id) Store.state.selectedId = Store.state.nodes[0]?.id || null;

      Store.cleanup();
      Store.rebuildCatalog();
      Store.save();

      window.WB?.Sidebar?.render?.();
      toast("Nœud supprimé.");

      if (Store.state.selectedId) Modal.open(Store.state.selectedId);
      else clearInspector();
    });

    els.btnDuplicate?.addEventListener("click", () => {
      const n = getNode(modalNodeId);
      if (!n) return toast("Aucun nœud sélectionné.");

      const copy = JSON.parse(JSON.stringify(n)) as WBNodeExt;
      copy.id = Utils.uid();
      copy.name = copy.name ? `${copy.name} (copie)` : "Copie";
      copy.position = { x: n.position.x + 40, y: n.position.y + 40 };

      Store.state.nodes.push(copy);
      Store.state.selectedId = copy.id;

      Store.cleanup();
      Store.rebuildCatalog();
      Store.save();

      window.WB?.Sidebar?.render?.();
      window.WB?.Sidebar?.focusNode?.(copy.id);
      Modal.open(copy.id);
      toast("Nœud dupliqué.");
    });

    els.btnFocus?.addEventListener("click", () => {
      const n = getNode(modalNodeId);
      if (!n) return toast("Aucun nœud sélectionné.");

      window.WB?.Sidebar?.focusNode?.(n.id);
      Store.save();
      Renderer.draw();
      toast("Centré.");
    });

    clearInspector();
  };

  window.WB = window.WB || {};
  window.WB.Modal = Modal;
})();
