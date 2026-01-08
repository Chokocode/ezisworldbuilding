// entry.ts - point d'entrée build (ordre important)
import "./data";
import "./physics";

import "./ts/utils";
import "./ts/store";
import "./ts/filters";
import "./ts/renderer";
import "./ts/interaction";
import "./ts/modal";
import "./ts/sidebar";
import "./ts/main";

// rien d'autre : tout s'attache à window.WB via tes IIFE
