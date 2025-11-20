const { exec } = require('child_process')

let geminiApiKey

const registerIpcHandlers = ({ ipcMain, nativeTheme, shell, initialGeminiApiKey, GoogleGenerativeAI, clipboardManager, windowManager, snippetsManager, fileSearcher, appSearcher }) => {
  geminiApiKey = initialGeminiApiKey

  ipcMain.handle('get-theme', () => nativeTheme.shouldUseDarkColors)

  ipcMain.handle('set-gemini-api-key', (event, apiKey) => {
    geminiApiKey = apiKey
    return { success: true }
  })

  ipcMain.handle('get-system-locale', () => {
    const { app } = require('electron')
    const locale = app.getLocale() // e.g., 'pt-BR', 'en-US', 'es-ES'

    // Map locale to currency code
    const localeToCurrency = {
      'pt-BR': 'BRL',
      'pt-PT': 'EUR',
      'en-US': 'USD',
      'en-GB': 'GBP',
      'en-CA': 'CAD',
      'en-AU': 'AUD',
      'es-ES': 'EUR',
      'es-MX': 'MXN',
      'es-AR': 'ARS',
      'fr-FR': 'EUR',
      'de-DE': 'EUR',
      'it-IT': 'EUR',
      'ja-JP': 'JPY',
      'zh-CN': 'CNY',
      'ko-KR': 'KRW',
      'ru-RU': 'RUB',
      'in-ID': 'IDR',
      'th-TH': 'THB',
      'vi-VN': 'VND',
      'tr-TR': 'TRY',
      'pl-PL': 'PLN',
      'nl-NL': 'EUR',
      'sv-SE': 'SEK',
      'no-NO': 'NOK',
      'da-DK': 'DKK',
      'fi-FI': 'EUR'
    }

    const currency = localeToCurrency[locale] || 'USD'

    return { locale, currency }
  })


  ipcMain.handle('list-gemini-models', async (event) => {
    try {
      if (!geminiApiKey) {
        return { success: false, error: 'Gemini API key not set' }
      }

      // Fetch available models using REST API
      const https = require('https')
      const url = `https://generativelanguage.googleapis.com/v1/models?key=${geminiApiKey}`

      return new Promise((resolve) => {
        https.get(url, (res) => {
          let data = ''
          res.on('data', (chunk) => { data += chunk })
          res.on('end', () => {
            try {
              const json = JSON.parse(data)
              if (json.models) {
                const modelNames = json.models
                  .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
                  .map(m => m.name.replace('models/', ''))
                resolve({ success: true, models: modelNames })
              } else {
                resolve({ success: false, error: json.error?.message || 'Failed to fetch models' })
              }
            } catch (e) {
              resolve({ success: false, error: e.message })
            }
          })
        }).on('error', (err) => {
          resolve({ success: false, error: err.message })
        })
      })
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('ask-ai', async (event, prompt) => {
    try {
      if (!geminiApiKey) {
        return { success: false, error: 'Gemini API key not set. Please set GEMINI_API_KEY environment variable or configure it in settings.' }
      }

      const genAI = new GoogleGenerativeAI(geminiApiKey)

      // Helper function to generate content with retry logic
      const generateWithRetry = async (modelName, maxRetries = 3) => {
        // Remove 'models/' prefix if present
        const cleanModelName = modelName.replace(/^models\//, '')
        const model = genAI.getGenerativeModel({ model: cleanModelName })

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          try {
            const result = await model.generateContent(prompt)
            const response = await result.response
            const text = response.text()
            return { success: true, response: text }
          } catch (error) {
            const isServiceUnavailable = error.message && (
              error.message.includes('503') ||
              error.message.includes('Service Unavailable') ||
              error.message.includes('overloaded')
            )

            if (isServiceUnavailable && attempt < maxRetries) {
              // Wait before retrying (exponential backoff)
              const waitTime = Math.min(1000 * Math.pow(2, attempt - 1), 5000)
              await new Promise(resolve => setTimeout(resolve, waitTime))
              continue
            }

            throw error
          }
        }
      }

      // First, try to fetch available models
      let availableModels = []
      try {
        const https = require('https')
        const url = `https://generativelanguage.googleapis.com/v1/models?key=${geminiApiKey}`

        const modelsData = await new Promise((resolve, reject) => {
          https.get(url, (res) => {
            let data = ''
            res.on('data', (chunk) => { data += chunk })
            res.on('end', () => {
              try {
                const json = JSON.parse(data)
                if (json.models) {
                  const modelNames = json.models
                    .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
                    .map(m => m.name.replace('models/', ''))
                  resolve(modelNames)
                } else {
                  reject(new Error(json.error?.message || 'Failed to fetch models'))
                }
              } catch (e) {
                reject(e)
              }
            })
          }).on('error', reject)
        })

        availableModels = modelsData
        console.log('Available models:', availableModels)
      } catch (fetchError) {
        console.log('Could not fetch model list, using defaults:', fetchError.message)
      }

      // Use available models if fetched, otherwise use defaults
      const modelsToTry = availableModels.length > 0
        ? availableModels
        : [
          'gemini-pro',
          'gemini-1.5-flash',
          'gemini-1.5-pro',
          'gemini-1.0-pro'
        ]

      let lastError = null
      let triedModels = []

      for (const modelName of modelsToTry) {
        triedModels.push(modelName)
        console.log(`Trying model: ${modelName}`)

        try {
          const result = await generateWithRetry(modelName)
          console.log(`Successfully used model: ${modelName}`)
          return result
        } catch (error) {
          lastError = error
          console.log(`Model ${modelName} failed:`, error.message)

          // If model not found, try next one
          if (error.message && (error.message.includes('not found') || error.message.includes('404'))) {
            continue
          }

          // If it's a service error, provide user-friendly message
          if (error.message && (error.message.includes('503') || error.message.includes('overloaded'))) {
            return {
              success: false,
              error: 'The AI service is currently overloaded. Please try again in a few moments.'
            }
          }

          // For other errors, break and return the error
          break
        }
      }

      // If all models failed, provide detailed error
      const errorMsg = lastError ? lastError.message : 'Unknown error'
      return {
        success: false,
        error: `All models failed. Tried: ${triedModels.join(', ')}. Last error: ${errorMsg}. Please check your API key is valid and has access to Gemini models.`
      }
    } catch (error) {
      console.error('Gemini API error:', error)

      // Provide user-friendly error messages
      let errorMessage = error.message || 'An unknown error occurred'

      if (errorMessage.includes('503') || errorMessage.includes('overloaded')) {
        errorMessage = 'The AI service is currently overloaded. Please try again in a few moments.'
      } else if (errorMessage.includes('401') || errorMessage.includes('API key')) {
        errorMessage = 'Invalid API key. Please check your GEMINI_API_KEY environment variable.'
      } else if (errorMessage.includes('429')) {
        errorMessage = 'Rate limit exceeded. Please wait a moment before trying again.'
      }

      return { success: false, error: errorMessage }
    }
  })

  // Currency Conversion Handler
  const currencyCache = new Map()
  const CACHE_DURATION = 60 * 60 * 1000 // 1 hour in milliseconds

  ipcMain.handle('convert-currency', async (event, { amount, fromCurrency, toCurrency }) => {
    try {
      // Validate inputs
      if (!amount || !fromCurrency || !toCurrency) {
        return { success: false, error: 'Missing required parameters' }
      }

      if (isNaN(amount) || amount <= 0) {
        return { success: false, error: 'Invalid amount' }
      }

      // Check cache first
      const cacheKey = `${fromCurrency}_${toCurrency}`
      const cached = currencyCache.get(cacheKey)

      if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
        const convertedAmount = amount * cached.rate
        console.log(`Using cached rate for ${cacheKey}: ${cached.rate}`)
        return {
          success: true,
          amount: amount,
          fromCurrency: fromCurrency,
          toCurrency: toCurrency,
          convertedAmount: convertedAmount,
          rate: cached.rate,
          cached: true
        }
      }

      // Make API call to Frankfurter
      const https = require('https')
      const url = `https://api.frankfurter.app/latest?amount=${amount}&from=${fromCurrency}&to=${toCurrency}`

      return new Promise((resolve) => {
        https.get(url, (res) => {
          let data = ''

          res.on('data', (chunk) => {
            data += chunk
          })

          res.on('end', () => {
            try {
              const json = JSON.parse(data)

              if (json.rates && json.rates[toCurrency]) {
                const convertedAmount = json.rates[toCurrency]
                const rate = convertedAmount / amount

                // Cache the exchange rate
                currencyCache.set(cacheKey, {
                  rate: rate,
                  timestamp: Date.now()
                })

                console.log(`Currency conversion: ${amount} ${fromCurrency} = ${convertedAmount} ${toCurrency}`)

                resolve({
                  success: true,
                  amount: amount,
                  fromCurrency: fromCurrency,
                  toCurrency: toCurrency,
                  convertedAmount: convertedAmount,
                  rate: rate,
                  cached: false
                })
              } else if (json.message) {
                // API returned an error message
                resolve({ success: false, error: json.message })
              } else {
                resolve({ success: false, error: 'Invalid response from currency API' })
              }
            } catch (e) {
              resolve({ success: false, error: `Failed to parse response: ${e.message}` })
            }
          })
        }).on('error', (err) => {
          resolve({ success: false, error: `Network error: ${err.message}` })
        })
      })
    } catch (error) {
      console.error('Currency conversion error:', error)
      return { success: false, error: error.message }
    }
  })

  // Clipboard History Handlers
  ipcMain.handle('get-clipboard-history', (event, limit) => {
    try {
      if (!clipboardManager) {
        return { success: false, error: 'Clipboard manager not initialized' }
      }
      const history = clipboardManager.getHistory(limit)
      return { success: true, history }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('search-clipboard-history', (event, query) => {
    try {
      if (!clipboardManager) {
        return { success: false, error: 'Clipboard manager not initialized' }
      }
      const results = clipboardManager.searchHistory(query)
      return { success: true, results }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('paste-clipboard-item', (event, id) => {
    try {
      if (!clipboardManager) {
        return { success: false, error: 'Clipboard manager not initialized' }
      }
      const result = clipboardManager.pasteItem(id)
      return { success: result }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('pin-clipboard-item', (event, id) => {
    try {
      if (!clipboardManager) {
        return { success: false, error: 'Clipboard manager not initialized' }
      }
      clipboardManager.pinItem(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('unpin-clipboard-item', (event, id) => {
    try {
      if (!clipboardManager) {
        return { success: false, error: 'Clipboard manager not initialized' }
      }
      clipboardManager.unpinItem(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('delete-clipboard-item', (event, id) => {
    try {
      if (!clipboardManager) {
        return { success: false, error: 'Clipboard manager not initialized' }
      }
      clipboardManager.deleteItem(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('clear-clipboard-history', () => {
    try {
      if (!clipboardManager) {
        return { success: false, error: 'Clipboard manager not initialized' }
      }
      clipboardManager.clearHistory()
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  // Window Management Handler
  ipcMain.handle('resize-window', async (event, preset) => {
    try {
      if (!windowManager) {
        return { success: false, error: 'Window manager not initialized' }
      }
      const result = await windowManager.resizeWindow(preset)
      return result
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('run-command', async (event, id, payload) => {
    try {
      switch (id) {
        case 'open-calculator':
          if (process.platform === 'win32') {
            exec('calc')
          } else if (process.platform === 'darwin') {
            exec('open -a Calculator')
          } else {
            exec('gnome-calculator || kcalc || galculator')
          }
          break

        case 'open-notes':
          if (process.platform === 'win32') {
            exec('notepad')
          } else if (process.platform === 'darwin') {
            exec('open -a Notes')
          } else {
            exec('gedit || kate || nano')
          }
          break

        case 'search-web':
          if (payload && payload.query) {
            shell.openExternal(`https://www.google.com/search?q=${encodeURIComponent(payload.query)}`)
          } else {
            shell.openExternal('https://www.google.com')
          }
          break

        case 'open-terminal':
          if (process.platform === 'win32') {
            exec('start cmd')
          } else if (process.platform === 'darwin') {
            exec('open -a Terminal')
          } else {
            exec('gnome-terminal || xterm || konsole')
          }
          break

        // New system commands
        case 'open-explorer':
          exec('explorer.exe')
          break

        case 'open-browser':
          exec('start https://www.google.com')
          break

        case 'open-vscode':
          exec('code .')
          break

        case 'system-settings':
          exec('start ms-settings:')
          break

        case 'control-panel':
          exec('control.exe')
          break

        case 'task-manager':
          exec('taskmgr.exe')
          break

        case 'run-command':
          if (payload) {
            exec(payload)
          }
          break

        case 'empty-trash':
          exec('powershell -Command "Clear-RecycleBin -Force -ErrorAction SilentlyContinue"')
          break

        case 'lock-screen':
          exec('rundll32.exe user32.dll,LockWorkStation')
          break

        case 'sleep':
          exec('rundll32.exe powrprof.dll,SetSuspendState 0,1,0')
          break

        case 'shutdown':
          exec('shutdown /s /t 5')
          break

        case 'restart':
          exec('shutdown /r /t 5')
          break

        default:
          throw new Error(`Unknown command: ${id}`)
      }
      return { success: true }
    } catch (error) {
      console.error('Error running command:', error)
      return { success: false, error: error.message }
    }
  })

  // Snippets management - REAL IMPLEMENTATION
  ipcMain.handle('get-snippets', () => {
    try {
      const snippets = snippetsManager.getAll()
      return { success: true, snippets }
    } catch (error) {
      return { success: false, error: error.message, snippets: [] }
    }
  })

  ipcMain.handle('save-snippet', async (event, snippet) => {
    try {
      const saved = await snippetsManager.add(snippet)
      return { success: true, snippet: saved }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('update-snippet', async (event, id, updates) => {
    try {
      const updated = await snippetsManager.update(id, updates)
      return { success: true, snippet: updated }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('delete-snippet', async (event, id) => {
    try {
      await snippetsManager.delete(id)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('search-snippets', (event, query) => {
    try {
      const results = snippetsManager.search(query)
      return { success: true, snippets: results }
    } catch (error) {
      return { success: false, error: error.message, snippets: [] }
    }
  })

  // File search - REAL IMPLEMENTATION
  ipcMain.handle('search-files', async (event, query) => {
    try {
      const files = await fileSearcher.searchFiles(query, 20)
      return { success: true, files }
    } catch (error) {
      return { success: false, error: error.message, files: [] }
    }
  })

  ipcMain.handle('get-recent-files', async () => {
    try {
      await fileSearcher.updateRecentFiles()
      const files = fileSearcher.getRecentFiles(20)
      return { success: true, files }
    } catch (error) {
      return { success: false, error: error.message, files: [] }
    }
  })

  ipcMain.handle('open-file', async (event, filePath) => {
    try {
      await fileSearcher.openFile(filePath)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('open-in-explorer', async (event, filePath) => {
    try {
      await fileSearcher.openInExplorer(filePath)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  // App search - REAL IMPLEMENTATION
  ipcMain.handle('search-apps', (event, query) => {
    try {
      const apps = appSearcher.search(query)
      return { success: true, apps }
    } catch (error) {
      return { success: false, error: error.message, apps: [] }
    }
  })

  ipcMain.handle('get-all-apps', () => {
    try {
      const apps = appSearcher.getAll()
      return { success: true, apps }
    } catch (error) {
      return { success: false, error: error.message, apps: [] }
    }
  })

  ipcMain.handle('launch-app', async (event, appPath) => {
    try {
      await appSearcher.launchApp(appPath)
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('reindex-apps', async () => {
    try {
      await appSearcher.indexApps()
      return { success: true }
    } catch (error) {
      return { success: false, error: error.message }
    }
  })
}

module.exports = { registerIpcHandlers }