((): void => {
  const KEY_INDEX = "wb_projects_index";
  const KEY_ACTIVE = "wb_active_project_id";
  const projectKey = (id: string): string => `wb_project_${id}`;

  type ProjectIndexItem = Record<string, unknown>;
  type ProjectData = unknown;

  function uid(): string {
    return `p_${Math.random().toString(16).slice(2)}${Date.now().toString(16)}`;
  }

  function readIndex(): ProjectIndexItem[] {
    try {
      const raw = localStorage.getItem(KEY_INDEX) || "[]";
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as ProjectIndexItem[]) : [];
    } catch {
      return [];
    }
  }

  function writeIndex(list: ProjectIndexItem[]): void {
    localStorage.setItem(KEY_INDEX, JSON.stringify(list));
  }

  function saveProjectData(id: string, data: ProjectData): void {
    localStorage.setItem(projectKey(id), JSON.stringify(data));
  }

  function loadProjectData(id: string): ProjectData | null {
    const raw = localStorage.getItem(projectKey(id));
    if (!raw) return null;
    try {
      return JSON.parse(raw) as ProjectData;
    } catch {
      return null;
    }
  }

  function setActiveProjectId(id: string): void {
    localStorage.setItem(KEY_ACTIVE, id);
  }

  function getActiveProjectId(): string | null {
    return localStorage.getItem(KEY_ACTIVE) || null;
  }

  interface WBProjectsAPI {
    uid: () => string;
    readIndex: () => ProjectIndexItem[];
    writeIndex: (list: ProjectIndexItem[]) => void;
    saveProjectData: (id: string, data: ProjectData) => void;
    loadProjectData: (id: string) => ProjectData | null;
    setActiveProjectId: (id: string) => void;
    getActiveProjectId: () => string | null;
  }

  interface WBGlobal extends Window {
    WBProjects?: WBProjectsAPI;
  }

  const w = window as unknown as WBGlobal;

  // Expose
  w.WBProjects = {
    uid,
    readIndex,
    writeIndex,
    saveProjectData,
    loadProjectData,
    setActiveProjectId,
    getActiveProjectId,
  };
})();
