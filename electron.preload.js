const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  getTheme: () => ipcRenderer.invoke('get-theme'),
  runCommand: (id, payload) => ipcRenderer.invoke('run-command', id, payload),
  askAI: (prompt) => ipcRenderer.invoke('ask-ai', prompt),
  setGeminiApiKey: (apiKey) => ipcRenderer.invoke('set-gemini-api-key', apiKey),
  listGeminiModels: () => ipcRenderer.invoke('list-gemini-models'),
  getSystemLocale: () => ipcRenderer.invoke('get-system-locale'),
  // Currency Conversion API
  convertCurrency: (params) => ipcRenderer.invoke('convert-currency', params),
  // Clipboard History APIs
  getClipboardHistory: (limit) => ipcRenderer.invoke('get-clipboard-history', limit),
  searchClipboardHistory: (query) => ipcRenderer.invoke('search-clipboard-history', query),
  pasteClipboardItem: (id) => ipcRenderer.invoke('paste-clipboard-item', id),
  pinClipboardItem: (id) => ipcRenderer.invoke('pin-clipboard-item', id),
  unpinClipboardItem: (id) => ipcRenderer.invoke('unpin-clipboard-item', id),
  deleteClipboardItem: (id) => ipcRenderer.invoke('delete-clipboard-item', id),
  clearClipboardHistory: () => ipcRenderer.invoke('clear-clipboard-history'),
  // Window Management API
  resizeWindow: (preset) => ipcRenderer.invoke('resize-window', preset),
  // Snippets API
  getSnippets: () => ipcRenderer.invoke('get-snippets'),
  saveSnippet: (snippet) => ipcRenderer.invoke('save-snippet', snippet),
  updateSnippet: (id, updates) => ipcRenderer.invoke('update-snippet', id, updates),
  deleteSnippet: (id) => ipcRenderer.invoke('delete-snippet', id),
  searchSnippets: (query) => ipcRenderer.invoke('search-snippets', query),
  // File Search API
  searchFiles: (query) => ipcRenderer.invoke('search-files', query),
  getRecentFiles: () => ipcRenderer.invoke('get-recent-files'),
  openFile: (filePath) => ipcRenderer.invoke('open-file', filePath),
  openInExplorer: (filePath) => ipcRenderer.invoke('open-in-explorer', filePath),
  // App Search API
  searchApps: (query) => ipcRenderer.invoke('search-apps', query),
  getAllApps: () => ipcRenderer.invoke('get-all-apps'),
  launchApp: (appPath) => ipcRenderer.invoke('launch-app', appPath),
  reindexApps: () => ipcRenderer.invoke('reindex-apps')
})
