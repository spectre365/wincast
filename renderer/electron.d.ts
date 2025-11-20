export interface ElectronAPI {
  getTheme: () => Promise<boolean>
  runCommand: (id: string, payload?: Record<string, any>) => Promise<{ success: boolean; error?: string }>
  askAI: (prompt: string) => Promise<{ success: boolean; response?: string; error?: string }>
  setGeminiApiKey: (apiKey: string) => Promise<{ success: boolean }>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

