import React, { useEffect, useMemo, useState, useCallback } from 'react'
import Fuse from 'fuse.js'
import ReactMarkdown from 'react-markdown'



const commands = [
  {
    id: 'continue-conversation',
    title: 'Continue Conversation',
    subtitle: 'Resume your previous AI conversation',
    keywords: ['continue', 'conversation', 'chat', 'resume', 'ai'],
    icon: '💬',
    action: 'Enter'
  },
  {
    id: 'ask-ai',
    title: 'Ask AI',
    subtitle: 'Ask anything to Gemini AI',
    keywords: ['ai', 'ask', 'gemini', 'chat', 'question'],
    icon: '🤖',
    action: 'Enter'
  },
  {
    id: 'search-programs',
    title: 'Search Programs',
    subtitle: 'Search and launch installed programs',
    keywords: ['search', 'programs', 'apps', 'applications', 'find', 'open'],
    icon: '🔍',
    action: 'Enter'
  },
  // Clipboard & Snippets
  {
    id: 'clipboard-history',
    title: 'Clipboard History',
    subtitle: 'View and paste from clipboard history',
    keywords: ['clipboard', 'copy', 'paste', 'history'],
    icon: '📋',
    action: 'Enter'
  },
  {
    id: 'snippets',
    title: 'Snippets',
    subtitle: 'Manage and insert text snippets',
    keywords: ['snippets', 'text', 'templates', 'shortcuts'],
    icon: '✂️',
    action: 'Enter'
  },
  // Apps & Programs
  {
    id: 'open-calculator',
    title: 'Calculator',
    subtitle: 'Open system calculator',
    keywords: ['calc', 'calculator', 'math'],
    icon: '🔢',
    action: 'Enter'
  },
  {
    id: 'open-notes',
    title: 'Notepad',
    subtitle: 'Open notepad',
    keywords: ['note', 'notepad', 'text', 'editor'],
    icon: '📝',
    action: 'Enter'
  },
  {
    id: 'open-terminal',
    title: 'Terminal',
    subtitle: 'Open Windows Terminal or PowerShell',
    keywords: ['term', 'terminal', 'cmd', 'shell', 'powershell'],
    icon: '💻',
    action: 'Enter'
  },
  {
    id: 'open-explorer',
    title: 'File Explorer',
    subtitle: 'Open Windows File Explorer',
    keywords: ['explorer', 'files', 'folders', 'browse'],
    icon: '📁',
    action: 'Enter'
  },
  {
    id: 'open-browser',
    title: 'Browser',
    subtitle: 'Open default web browser',
    keywords: ['browser', 'chrome', 'edge', 'firefox', 'web'],
    icon: '🌐',
    action: 'Enter'
  },
  {
    id: 'open-vscode',
    title: 'VS Code',
    subtitle: 'Open Visual Studio Code',
    keywords: ['vscode', 'code', 'editor', 'ide'],
    icon: '💙',
    action: 'Enter'
  },
  // System Settings
  {
    id: 'system-settings',
    title: 'System Settings',
    subtitle: 'Open Windows Settings',
    keywords: ['settings', 'preferences', 'config', 'system'],
    icon: '⚙️',
    action: 'Enter'
  },
  {
    id: 'control-panel',
    title: 'Control Panel',
    subtitle: 'Open Windows Control Panel',
    keywords: ['control', 'panel', 'settings'],
    icon: '🎛️',
    action: 'Enter'
  },
  {
    id: 'task-manager',
    title: 'Task Manager',
    subtitle: 'Open Windows Task Manager',
    keywords: ['task', 'manager', 'processes', 'performance'],
    icon: '📊',
    action: 'Enter'
  },
  // Scripts & Commands
  {
    id: 'run-command',
    title: 'Run Command',
    subtitle: 'Execute a custom command or script',
    keywords: ['run', 'command', 'execute', 'script', 'shell'],
    icon: '⚡',
    action: 'Enter'
  },
  {
    id: 'search-web',
    title: 'Search Web',
    subtitle: 'Search with default browser',
    keywords: ['search', 'web', 'google', 'browser'],
    icon: '�',
    action: 'Enter'
  },
  // Window Management
  {
    id: 'window-left-half',
    title: 'Window: Left Half',
    subtitle: 'Move window to left half of screen',
    keywords: ['window', 'left', 'half', 'resize'],
    icon: '◧',
    action: 'Enter'
  },
  {
    id: 'window-right-half',
    title: 'Window: Right Half',
    subtitle: 'Move window to right half of screen',
    keywords: ['window', 'right', 'half', 'resize'],
    icon: '◨',
    action: 'Enter'
  },
  {
    id: 'window-maximize',
    title: 'Window: Maximize',
    subtitle: 'Maximize current window',
    keywords: ['window', 'maximize', 'full'],
    icon: '⬜',
    action: 'Enter'
  },
  {
    id: 'window-center',
    title: 'Window: Center',
    subtitle: 'Center window on screen',
    keywords: ['window', 'center'],
    icon: '⊡',
    action: 'Enter'
  },
  // Quick Actions
  {
    id: 'empty-trash',
    title: 'Empty Recycle Bin',
    subtitle: 'Empty the Windows Recycle Bin',
    keywords: ['empty', 'trash', 'recycle', 'bin', 'delete'],
    icon: '🗑️',
    action: 'Enter'
  },
  {
    id: 'lock-screen',
    title: 'Lock Screen',
    subtitle: 'Lock your computer',
    keywords: ['lock', 'screen', 'security'],
    icon: '🔒',
    action: 'Enter'
  },
  {
    id: 'sleep',
    title: 'Sleep',
    subtitle: 'Put computer to sleep',
    keywords: ['sleep', 'suspend', 'standby'],
    icon: '😴',
    action: 'Enter'
  },
  {
    id: 'shutdown',
    title: 'Shutdown',
    subtitle: 'Shutdown computer',
    keywords: ['shutdown', 'power', 'off', 'turn off'],
    icon: '⏻',
    action: 'Enter'
  },
  {
    id: 'restart',
    title: 'Restart',
    subtitle: 'Restart computer',
    keywords: ['restart', 'reboot', 'reset'],
    icon: '🔄',
    action: 'Enter'
  }
]

// Helper function to safely evaluate mathematical expressions
const evaluateMath = (expression) => {
  try {
    // Remove any non-math characters except numbers, operators, and spaces
    const cleanExpr = expression.replace(/[^0-9+\-*/().\s]/g, '')
    if (!cleanExpr.trim()) return null

    // Use Function constructor for safe evaluation
    const result = Function(`"use strict"; return (${cleanExpr})`)()
    return typeof result === 'number' && !isNaN(result) ? result : null
  } catch {
    return null
  }
}

// Helper function to format numbers
const formatNumber = (num) => {
  if (num % 1 === 0) return num.toString()
  return parseFloat(num.toFixed(10)).toString()
}

// Helper function to detect currency conversion queries
const detectCurrencyConversion = (query, userCurrency = 'BRL') => {
  const trimmedQuery = query.trim().toLowerCase()

  // Patterns to match currency conversions - more flexible
  const patterns = [
    // "4 dolares", "4 dólares", "4 dollars", "4 dollar"
    /^(\d+(?:[.,]\d+)?)\s*(dolares?|dólares?|dollars?|dollar|usd)$/i,
    // "4 eur", "4 euros", "4 euro"
    /^(\d+(?:[.,]\d+)?)\s*(euros?|euro|eur)$/i,
    // "4 gbp", "4 pounds", "4 pound", "4 libras"
    /^(\d+(?:[.,]\d+)?)\s*(pounds?|pound|libras?|gbp)$/i,
    // "4 jpy", "4 yen", "4 ienes"
    /^(\d+(?:[.,]\d+)?)\s*(yen|ienes?|jpy)$/i,
    // Generic currency codes
    /^(\d+(?:[.,]\d+)?)\s*(usd|eur|gbp|jpy|cad|aud|chf|mxn|ars|cny|krw|rub|inr|brl|clp|cop|pen)$/i,
  ]

  for (const pattern of patterns) {
    const match = trimmedQuery.match(pattern)
    if (match) {
      let amountStr = match[1].replace(',', '.')
      const amount = parseFloat(amountStr)
      const currency = match[2]?.toLowerCase()

      // Map common currency names to codes
      const currencyMap = {
        'dolares': 'USD', 'dollars': 'USD', 'dólares': 'USD', 'dólar': 'USD', 'dollar': 'USD', 'usd': 'USD',
        'euros': 'EUR', 'euro': 'EUR', 'eur': 'EUR',
        'reais': 'BRL', 'real': 'BRL', 'brl': 'BRL',
        'pounds': 'GBP', 'pound': 'GBP', 'libras': 'GBP', 'libra': 'GBP', 'gbp': 'GBP',
        'yen': 'JPY', 'ienes': 'JPY', 'iene': 'JPY', 'jpy': 'JPY',
        'cad': 'CAD', 'aud': 'AUD', 'chf': 'CHF',
        'pesos': 'MXN', 'peso': 'MXN', 'mxn': 'MXN',
        'ars': 'ARS', 'cny': 'CNY', 'yuan': 'CNY',
        'krw': 'KRW', 'won': 'KRW',
        'rub': 'RUB', 'rublo': 'RUB', 'rublos': 'RUB',
        'inr': 'INR', 'rupia': 'INR', 'rupias': 'INR',
        'clp': 'CLP', 'cop': 'COP', 'pen': 'PEN'
      }

      const fromCurrency = currencyMap[currency] || currency.toUpperCase()
      const toCurrency = userCurrency // Use system locale currency

      if (!isNaN(amount) && amount > 0 && fromCurrency !== toCurrency) {
        return { amount, fromCurrency, toCurrency, originalQuery: query.trim() }
      }
    }
  }

  return null
}

export default function App() {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [aiResponse, setAiResponse] = useState('')
  const [isAiLoading, setIsAiLoading] = useState(false)
  const [showAiResponse, setShowAiResponse] = useState(false)
  const [quickAnswer, setQuickAnswer] = useState(null)
  const [quickAnswerTime, setQuickAnswerTime] = useState(null)
  const [timeAgo, setTimeAgo] = useState('')
  const [isQuickAnswerLoading, setIsQuickAnswerLoading] = useState(false)
  const [userCurrency, setUserCurrency] = useState('BRL') // Default to BRL
  const [showClipboardHistory, setShowClipboardHistory] = useState(false)
  const [clipboardHistory, setClipboardHistory] = useState([])
  const [clipboardSearchQuery, setClipboardSearchQuery] = useState('')
  const [conversationHistory, setConversationHistory] = useState([]) // Chat history
  const [autoSubmitTimeout, setAutoSubmitTimeout] = useState(null) // Auto-submit timer
  const [conversationInput, setConversationInput] = useState('') // Input for follow-up questions
  const [installedApps, setInstalledApps] = useState([]) // Installed applications
  const [showProgramSearch, setShowProgramSearch] = useState(false) // Show program search view
  const [programSearchQuery, setProgramSearchQuery] = useState('') // Program search query

  // Filter commands based on conversation history
  const availableCommands = useMemo(() => {
    return commands.filter(cmd => {
      // Only show "Continue Conversation" if there's history
      if (cmd.id === 'continue-conversation') {
        return conversationHistory.length > 0
      }
      return true
    })
  }, [conversationHistory.length])

  const [results, setResults] = useState(availableCommands)

  const fuse = useMemo(() => new Fuse(availableCommands, {
    keys: ['title', 'subtitle', 'keywords'],
    threshold: 0.4,
    includeScore: true
  }), [availableCommands])

  // Load installed apps on mount with debounce
  useEffect(() => {
    let isMounted = true
    const loadApps = async () => {
      console.log('🔍 Attempting to load apps...')
      console.log('getAllApps available?', !!window.electronAPI?.getAllApps)

      if (!window.electronAPI?.getAllApps) {
        console.warn('❌ App search API not available')
        return
      }

      try {
        console.log('📡 Calling getAllApps...')
        const result = await window.electronAPI.getAllApps()
        console.log('📦 getAllApps result:', result)

        if (isMounted && result?.success && Array.isArray(result.apps)) {
          console.log(`✅ Setting ${result.apps.length} apps to state`)
          setInstalledApps(result.apps)
          console.log(`✅ Loaded ${result.apps.length} applications into UI`)
        } else {
          console.error('❌ Failed to load apps:', result)
        }
      } catch (error) {
        console.error('❌ Error loading apps:', error)
        setInstalledApps([]) // Set empty array on error
      }
    }

    // Debounce app loading to avoid blocking UI
    const timeoutId = setTimeout(loadApps, 100)

    return () => {
      isMounted = false
      clearTimeout(timeoutId)
    }
  }, [])

  // Fetch system locale and currency on mount
  useEffect(() => {
    const fetchLocale = async () => {
      if (window.electronAPI && window.electronAPI.getSystemLocale) {
        try {
          const localeInfo = await window.electronAPI.getSystemLocale()
          if (localeInfo && localeInfo.currency) {
            setUserCurrency(localeInfo.currency)
            console.log('System locale:', localeInfo.locale, 'Currency:', localeInfo.currency)
          }
        } catch (error) {
          console.error('Failed to fetch system locale:', error)
        }
      }
    }
    fetchLocale()
  }, [])


  // Debounced effect for quick AI answers
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setQuickAnswer(null)
      setQuickAnswerTime(null)
      setIsQuickAnswerLoading(false)
      return
    }

    // Check for currency conversion FIRST - before math evaluation
    const currencyConversion = detectCurrencyConversion(query.trim(), userCurrency)
    if (currencyConversion) {
      // Mostra loading imediatamente
      setIsQuickAnswerLoading(true)

      // Mostra o input enquanto carrega
      setQuickAnswer({
        type: 'currency',
        input: `${currencyConversion.amount} ${currencyConversion.fromCurrency}`,
        result: '...',
        label: 'CALCULATOR',
        fromCurrency: currencyConversion.fromCurrency,
        toCurrency: currencyConversion.toCurrency
      })
      setQuickAnswerTime(Date.now())

      const timeoutId = setTimeout(async () => {
        if (!window.electronAPI) {
          setIsQuickAnswerLoading(false)
          setQuickAnswer(null)
          return
        }

        try {
          console.log('Calling convertCurrency API with:', {
            amount: currencyConversion.amount,
            fromCurrency: currencyConversion.fromCurrency,
            toCurrency: currencyConversion.toCurrency
          })

          // Call the new currency conversion API
          const result = await window.electronAPI.convertCurrency({
            amount: currencyConversion.amount,
            fromCurrency: currencyConversion.fromCurrency,
            toCurrency: currencyConversion.toCurrency
          })

          console.log('Currency conversion result:', result)

          if (result.success && result.convertedAmount) {
            // Format as Brazilian Real (R$XX,XX)
            const formatted = result.convertedAmount.toFixed(2).replace('.', ',')

            console.log('Setting quick answer with value:', formatted)

            setQuickAnswer({
              type: 'currency',
              input: `${currencyConversion.amount} ${currencyConversion.fromCurrency}`,
              result: `R$${formatted}`,
              label: 'CALCULATOR',
              fromCurrency: currencyConversion.fromCurrency,
              toCurrency: currencyConversion.toCurrency
            })
            setQuickAnswerTime(Date.now())
          } else {
            console.log('API call failed:', result.error || result)
            setQuickAnswer({
              type: 'currency',
              input: `${currencyConversion.amount} ${currencyConversion.fromCurrency}`,
              result: 'Erro',
              label: 'CALCULATOR',
              fromCurrency: currencyConversion.fromCurrency,
              toCurrency: currencyConversion.toCurrency
            })
          }
        } catch (error) {
          console.error('Currency conversion error:', error)
          setQuickAnswer({
            type: 'currency',
            input: `${currencyConversion.amount} ${currencyConversion.fromCurrency}`,
            result: 'Erro',
            label: 'CALCULATOR',
            fromCurrency: currencyConversion.fromCurrency,
            toCurrency: currencyConversion.toCurrency
          })
        } finally {
          setIsQuickAnswerLoading(false)
        }
      }, 300) // Reduced debounce to 300ms for faster response

      return () => clearTimeout(timeoutId)
    }

    // Check for quick answers (calculations) - AFTER currency check
    const mathResult = evaluateMath(query.trim())
    if (mathResult !== null) {
      setQuickAnswer({
        type: 'calculator',
        input: query.trim(),
        result: formatNumber(mathResult),
        label: 'Calculator'
      })
      setQuickAnswerTime(Date.now())
      setIsQuickAnswerLoading(false)
      return
    }

    // For other queries, fetch quick AI answer with debounce
    setIsQuickAnswerLoading(true)
    const timeoutId = setTimeout(async () => {
      if (!window.electronAPI) {
        setIsQuickAnswerLoading(false)
        return
      }

      try {
        // Create a prompt that asks for a short, concise answer in Portuguese
        const quickPrompt = `Responda esta pergunta de forma breve e concisa, em no máximo 1-2 frases: ${query.trim()}`
        const result = await window.electronAPI.askAI(quickPrompt)

        if (result.success && result.response) {
          setQuickAnswer({
            type: 'ai',
            input: query.trim(),
            result: result.response.trim(),
            label: 'AI Answer'
          })
          setQuickAnswerTime(Date.now())
        } else {
          setQuickAnswer(null)
        }
      } catch (error) {
        console.error('Quick answer error:', error)
        setQuickAnswer(null)
      } finally {
        setIsQuickAnswerLoading(false)
      }
    }, 500) // 500ms debounce

    return () => clearTimeout(timeoutId)
  }, [query, userCurrency])

  // Memoize app search results for better performance
  const searchApps = useCallback((query) => {
    if (!query || !installedApps.length) {
      console.log('searchApps: No query or no apps loaded', { query, appsCount: installedApps.length })
      return []
    }

    const lowerQuery = query.toLowerCase()
    const filtered = installedApps
      .filter(app => {
        if (!app || !app.name) return false
        const lowerName = app.name.toLowerCase()
        const matches = lowerName.includes(lowerQuery) ||
          (app.keywords && app.keywords.some(k => k.includes(lowerQuery)))
        if (matches) {
          console.log('App matched:', app.name, 'for query:', query)
        }
        return matches
      })
      .slice(0, 8)
      .map(app => ({
        id: `app-${app.name}`,
        title: app.name,
        subtitle: `Launch ${app.name}`,
        icon: app.icon || '📦',
        action: 'Enter',
        isApp: true,
        appPath: app.path
      }))

    console.log('searchApps results:', filtered.length, 'apps found for query:', query)
    return filtered
  }, [installedApps])

  useEffect(() => {
    if (!query) {
      setResults(availableCommands)
      // Only close AI response if there's no conversation history
      if (conversationHistory.length === 0) {
        setShowAiResponse(false)
        setAiResponse('')
      }
      return
    }

    // Check if query looks like an AI question (starts with question words or is long)
    const isAiQuery = query.length > 10 || /^(what|how|why|when|where|who|can|could|should|would|is|are|do|does|did|tell|explain|help|show)/i.test(query)

    // Search in commands
    const commandResults = fuse.search(query).map(x => x.item)

    // Search in installed apps
    const appResults = searchApps(query)

    // Combine results: commands first, then apps
    let combinedResults = [...commandResults, ...appResults]

    if (isAiQuery && combinedResults.length > 0 && combinedResults[0].id === 'ask-ai') {
      // Keep AI as first result for natural queries
      const askAiCmd = availableCommands.find(c => c.id === 'ask-ai')
      const otherResults = combinedResults.filter(item => item.id !== 'ask-ai')
      setResults(askAiCmd ? [askAiCmd, ...otherResults] : otherResults)
    } else {
      const askAiCmd = availableCommands.find(c => c.id === 'ask-ai')
      setResults(combinedResults.length > 0 ? combinedResults : (askAiCmd ? [askAiCmd] : []))
    }

    setSelectedIndex(0)
  }, [query, fuse, availableCommands, searchApps, conversationHistory.length])

  useEffect(() => {
    const input = document.getElementById('global-input')
    if (input) {
      input.focus()
      // Move cursor to end
      input.setSelectionRange(input.value.length, input.value.length)
    }
  }, [])

  // Auto-submit AI queries after 650ms of inactivity
  useEffect(() => {
    // Clear existing timeout
    if (autoSubmitTimeout) {
      clearTimeout(autoSubmitTimeout)
    }

    // Only auto-submit if:
    // 1. Query is not empty
    // 2. Query length > 3 characters
    // 3. Not showing quick answer (calculator/currency)
    // 4. Not already showing AI response
    if (query.trim().length > 3 && !quickAnswer && !showAiResponse) {
      const timeout = setTimeout(() => {
        // Check if query looks like an AI question
        const isAiQuery = query.length > 10 || /^(what|how|why|when|where|who|can|could|should|would|is|are|do|does|did|tell|explain|help|show|qual|como|porque|quando|onde|quem|pode|deve|é|são|faça|faz|ajuda|mostre)/i.test(query)

        if (isAiQuery) {
          const askAiCommand = commands.find(c => c.id === 'ask-ai')
          if (askAiCommand) {
            run(askAiCommand)
          }
        }
      }, 650)

      setAutoSubmitTimeout(timeout)
    }

    return () => {
      if (autoSubmitTimeout) {
        clearTimeout(autoSubmitTimeout)
      }
    }
  }, [query, quickAnswer, showAiResponse])

  const run = useCallback(async (command) => {
    try {
      if (!window.electronAPI) {
        console.error('Electron API not available')
        return
      }

      // Handle launching installed apps
      if (command.isApp && command.appPath) {
        try {
          await window.electronAPI.launchApp(command.appPath)
          // Hide window after launching app
          if (window.electronAPI && typeof window.electronAPI.hideWindow === 'function') {
            window.electronAPI.hideWindow()
          }
        } catch (error) {
          console.error('Error launching app:', error)
        }
        return
      }

      // Handle search programs
      if (command.id === 'search-programs') {
        setShowProgramSearch(true)
        setShowClipboardHistory(false)
        setShowAiResponse(false)
        setQuery('')
        setProgramSearchQuery('')
        // Auto-focus program search input
        setTimeout(() => {
          const programInput = document.getElementById('program-search-input')
          if (programInput) {
            programInput.focus()
          }
        }, 100)
        return
      }

      // Handle continue conversation
      if (command.id === 'continue-conversation') {
        setShowAiResponse(true)
        setShowClipboardHistory(false)
        setQuery('')
        // Auto-focus conversation input
        setTimeout(() => {
          const conversationInput = document.getElementById('conversation-input')
          if (conversationInput) {
            conversationInput.focus()
          }
        }, 100)
        return
      }

      if (command.id === 'ask-ai') {
        if (!query.trim()) {
          setShowAiResponse(true)
          setAiResponse('Please enter a question or prompt.')
          return
        }

        const userMessage = query.trim()

        // Add user message to conversation history
        setConversationHistory(prev => [...prev, {
          role: 'user',
          content: userMessage,
          timestamp: Date.now()
        }])

        setIsAiLoading(true)
        setShowAiResponse(true)
        setAiResponse('')
        setQuickAnswer(null) // Hide quick answer when showing full response
        setQuery('') // Clear input after sending

        // Use the original query for a full, detailed response in Portuguese
        const fullPrompt = `Responda esta pergunta de forma breve e concisa, em no máximo 1-2 frases ${userMessage}`
        const result = await window.electronAPI.askAI(fullPrompt)

        setIsAiLoading(false)

        if (result.success) {
          // Add AI response to conversation history
          setConversationHistory(prev => [...prev, {
            role: 'assistant',
            content: result.response,
            timestamp: Date.now()
          }])
          setAiResponse(result.response)
        } else {
          const errorMsg = `Error: ${result.error}\n\nPlease set your Gemini API key using the GEMINI_API_KEY environment variable or configure it in the app.`
          setConversationHistory(prev => [...prev, {
            role: 'assistant',
            content: errorMsg,
            timestamp: Date.now(),
            isError: true
          }])
          setAiResponse(errorMsg)
        }
        return
      }

      if (command.id === 'continue-conversation') {
        // Only show if there's conversation history
        if (conversationHistory.length > 0) {
          setShowAiResponse(true)
          setShowClipboardHistory(false)
          setQuickAnswer(null)
          // Focus the conversation input
          setTimeout(() => {
            const input = document.getElementById('conversation-input')
            if (input) input.focus()
          }, 100)
        }
        return
      }

      if (command.id === 'clipboard-history') {
        setShowClipboardHistory(true)
        setShowAiResponse(false)
        setQuickAnswer(null)

        // Fetch clipboard history
        const result = await window.electronAPI.getClipboardHistory(50)
        if (result.success) {
          setClipboardHistory(result.history)
        } else {
          console.error('Failed to fetch clipboard history:', result.error)
        }
        return
      }

      // Handle window management commands
      if (command.id.startsWith('window-')) {
        const preset = command.id.replace('window-', '')
        const result = await window.electronAPI.resizeWindow(preset)
        if (!result.success) {
          console.error('Window resize failed:', result.error)
        }
        return
      }

      const payload = command.id === 'search-web' && query ? { query } : {}
      const result = await window.electronAPI.runCommand(command.id, payload)

      if (!result.success) {
        console.error('Command failed:', result.error)
      } else {
        // Hide window after successful command (except AI)
        if (window.electronAPI && typeof window.electronAPI.hideWindow === 'function') {
          window.electronAPI.hideWindow()
        }
      }
    } catch (error) {
      console.error('Error executing command:', error)
    }
  }, [query])

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't handle keys when typing in input
      if (e.target.tagName === 'INPUT' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Enter' && e.key !== 'Escape') {
        return
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex(prev => Math.min(prev + 1, results.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex(prev => Math.max(prev - 1, 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        // If there's a quick answer showing, show full AI response
        if (quickAnswer && quickAnswer.type === 'ai') {
          const askAiCommand = commands.find(c => c.id === 'ask-ai')
          if (askAiCommand) {
            run(askAiCommand)
          }
        } else if (results[selectedIndex]) {
          run(results[selectedIndex])
        }
      } else if (e.key === 'Escape') {
        if (showProgramSearch) {
          setShowProgramSearch(false)
          setProgramSearchQuery('')
          setQuery('')
          setTimeout(() => {
            const input = document.getElementById('global-input')
            if (input) input.focus()
          }, 50)
        } else if (showClipboardHistory) {
          setShowClipboardHistory(false)
          setQuery('')
          // Refocus main input
          setTimeout(() => {
            const input = document.getElementById('global-input')
            if (input) input.focus()
          }, 100)
        } else if (showAiResponse) {
          setShowAiResponse(false)
          setAiResponse('')
          setQuery('')
          // Refocus main input
          setTimeout(() => {
            const input = document.getElementById('global-input')
            if (input) input.focus()
          }, 100)
        } else {
          setQuery('')
          setSelectedIndex(0)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [results, selectedIndex, run, showAiResponse, quickAnswer, showClipboardHistory])

  // Update time ago text every second
  useEffect(() => {
    if (!quickAnswerTime) {
      setTimeAgo('')
      return
    }

    const updateTime = () => {
      const seconds = Math.floor((Date.now() - quickAnswerTime) / 1000)
      if (seconds < 1) {
        setTimeAgo('Just now')
      } else if (seconds === 1) {
        setTimeAgo('Updated 1 second ago')
      } else {
        setTimeAgo(`Updated ${seconds} seconds ago`)
      }
    }

    updateTime()
    const interval = setInterval(updateTime, 1000)

    return () => clearInterval(interval)
  }, [quickAnswerTime])

  // Auto-scroll to latest message
  useEffect(() => {
    const messagesContainer = document.getElementById('conversation-messages')
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight
    }
  }, [conversationHistory, isAiLoading])

  // Auto-focus conversation input when conversation opens
  useEffect(() => {
    if (showAiResponse && conversationHistory.length > 0) {
      setTimeout(() => {
        const input = document.getElementById('conversation-input')
        if (input) input.focus()
      }, 100)
    }
  }, [showAiResponse, conversationHistory.length])

  return (
    <div className="app">
      <div className="panel">
        <div className="input-container">
          <div className="input-wrapper">
            <input
              id="global-input"
              className="input"
              placeholder="Search commands or ask AI anything..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              autoFocus
            />
            {quickAnswer && (
              <div className="input-actions">
                <button className="action-btn" onClick={() => run(commands.find(c => c.id === 'ask-ai'))}>
                  Ask AI
                </button>
                <button className="action-btn">Tab</button>
              </div>
            )}
          </div>
        </div>

        {quickAnswer && !showAiResponse && (
          <div className="quick-answer">
            <div className="quick-answer-label">
              {quickAnswer.type === 'currency' ? 'CALCULATOR' : quickAnswer.label}
            </div>
            {isQuickAnswerLoading ? (
              <div className="quick-answer-loading">Thinking...</div>
            ) : (
              <>
                {quickAnswer.type === 'calculator' || quickAnswer.type === 'currency' ? (
                  <div className="quick-answer-content">
                    <div className="quick-answer-left">
                      <div className="quick-answer-value">{quickAnswer.input}</div>
                      <button className="quick-answer-tag">
                        {quickAnswer.type === 'currency' ? quickAnswer.fromCurrency : 'Input'}
                      </button>
                    </div>
                    <div className="quick-answer-arrow">→</div>
                    <div className="quick-answer-right">
                      <div className="quick-answer-value">{quickAnswer.result}</div>
                      <button className="quick-answer-tag">
                        {quickAnswer.type === 'currency' ? quickAnswer.toCurrency : 'Result'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="quick-answer-content-ai">
                    <div className="quick-answer-ai-text">
                      <ReactMarkdown>{quickAnswer.result}</ReactMarkdown>
                    </div>
                  </div>
                )}
                <div className="quick-answer-footer">{timeAgo}</div>
              </>
            )}
          </div>
        )}

        {!showAiResponse && !quickAnswer && (
          <div className="list">
            {results.length > 0 ? (
              results.map((r, index) => (
                <div
                  key={r.id}
                  className={`item ${index === selectedIndex ? 'selected' : ''}`}
                  onClick={() => run(r)}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <div className="item-icon">{r.icon}</div>
                  <div className="item-content">
                    <div className="title">{r.title}</div>
                    <div className="subtitle">{r.subtitle}</div>
                  </div>
                  <div className="item-action">{r.action}</div>
                </div>
              ))
            ) : (
              <div className="empty-state">No results found</div>
            )}
          </div>
        )}

        {showAiResponse && (
          <div className="ai-conversation">
            <div className="conversation-header">
              <h3>💬 Conversation</h3>
              <button
                className="clear-btn"
                onClick={() => {
                  setConversationHistory([])
                  setShowAiResponse(false)
                  setAiResponse('')
                }}
              >
                Clear Chat
              </button>
            </div>
            <div className="conversation-messages" id="conversation-messages">
              {conversationHistory.map((message, index) => (
                <div key={index} className={`message ${message.role}`}>
                  <div className="message-header">
                    <span className="message-role">
                      {message.role === 'user' ? 'You' : 'AI Response'}
                    </span>
                    <span className="message-time">
                      {new Date(message.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className={`message-content ${message.isError ? 'error' : ''}`}>
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                </div>
              ))}
              {isAiLoading && (
                <div className="message assistant">
                  <div className="message-header">
                    <span className="message-role">AI Response</span>
                  </div>
                  <div className="message-content">
                    <div className="ai-loading">Thinking...</div>
                  </div>
                </div>
              )}
            </div>
            <div className="conversation-input-container">
              <input
                id="conversation-input"
                className="conversation-input"
                placeholder="Ask a follow-up question..."
                value={conversationInput}
                onChange={(e) => setConversationInput(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter' && conversationInput.trim()) {
                    e.preventDefault()
                    const userMessage = conversationInput.trim()

                    // Add user message to conversation history
                    setConversationHistory(prev => [...prev, {
                      role: 'user',
                      content: userMessage,
                      timestamp: Date.now()
                    }])

                    setIsAiLoading(true)
                    setConversationInput('') // Clear input

                    // Send to AI
                    const fullPrompt = `Responda esta pergunta de forma breve e concisa, em no máximo 1-2 frases ${userMessage}`
                    const result = await window.electronAPI.askAI(fullPrompt)

                    setIsAiLoading(false)

                    if (result.success) {
                      setConversationHistory(prev => [...prev, {
                        role: 'assistant',
                        content: result.response,
                        timestamp: Date.now()
                      }])
                    } else {
                      const errorMsg = `Error: ${result.error}\n\nPlease set your Gemini API key.`
                      setConversationHistory(prev => [...prev, {
                        role: 'assistant',
                        content: errorMsg,
                        timestamp: Date.now(),
                        isError: true
                      }])
                    }

                    // Refocus the input
                    setTimeout(() => {
                      const input = document.getElementById('conversation-input')
                      if (input) input.focus()
                    }, 100)
                  }
                }}
              />
            </div>
          </div>
        )}

        {showProgramSearch && (
          <div className="program-search">
            <div className="program-search-header">
              <h3>🔍 Search Programs</h3>
              <div className="program-count">{installedApps.length} programs indexed</div>
            </div>
            <div className="program-search-input-container">
              <input
                id="program-search-input"
                type="text"
                className="program-search-input"
                placeholder="Type to search programs..."
                value={programSearchQuery}
                onChange={(e) => setProgramSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && programSearchQuery.trim()) {
                    const filtered = installedApps.filter(app =>
                      app.name.toLowerCase().includes(programSearchQuery.toLowerCase())
                    )
                    if (filtered.length > 0) {
                      window.electronAPI.launchApp(filtered[0].path)
                      setShowProgramSearch(false)
                      setProgramSearchQuery('')
                    }
                  }
                }}
              />
            </div>
            <div className="program-list">
              {installedApps
                .filter(app => {
                  if (!programSearchQuery) return true
                  const query = programSearchQuery.toLowerCase()
                  return app.name.toLowerCase().includes(query) ||
                    (app.keywords && app.keywords.some(k => k.includes(query)))
                })
                .slice(0, 50)
                .map((app, index) => (
                  <div
                    key={index}
                    className="program-item"
                    onClick={() => {
                      window.electronAPI.launchApp(app.path)
                      setShowProgramSearch(false)
                      setProgramSearchQuery('')
                    }}
                  >
                    <span className="program-icon">{app.icon}</span>
                    <div className="program-info">
                      <div className="program-name">{app.name}</div>
                      <div className="program-path">{app.path}</div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {showClipboardHistory && (
          <div className="clipboard-history">
            <div className="clipboard-header">
              <h3>📋 Clipboard History</h3>
              <button
                className="clear-btn"
                onClick={async () => {
                  if (window.confirm('Clear all clipboard history (except pinned items)?')) {
                    await window.electronAPI.clearClipboardHistory()
                    const result = await window.electronAPI.getClipboardHistory(50)
                    if (result.success) setClipboardHistory(result.history)
                  }
                }}
              >
                Clear
              </button>
            </div>
            <div className="clipboard-grid">
              {clipboardHistory.length > 0 ? (
                clipboardHistory.map((item, index) => (
                  <div
                    key={item.id}
                    className={`clipboard-item ${item.isPinned ? 'pinned' : ''}`}
                    onClick={async () => {
                      await window.electronAPI.pasteClipboardItem(item.id)
                      setShowClipboardHistory(false)
                      setQuery('')
                    }}
                  >
                    <div className="clipboard-item-header">
                      <span className="clipboard-type">{item.type === 'image' ? '🖼️' : '📝'}</span>
                      {item.isPinned && <span className="pin-indicator">📌</span>}
                      <button
                        className="pin-btn"
                        onClick={async (e) => {
                          e.stopPropagation()
                          if (item.isPinned) {
                            await window.electronAPI.unpinClipboardItem(item.id)
                          } else {
                            await window.electronAPI.pinClipboardItem(item.id)
                          }
                          const result = await window.electronAPI.getClipboardHistory(50)
                          if (result.success) setClipboardHistory(result.history)
                        }}
                      >
                        {item.isPinned ? 'Unpin' : 'Pin'}
                      </button>
                      <button
                        className="delete-btn"
                        onClick={async (e) => {
                          e.stopPropagation()
                          await window.electronAPI.deleteClipboardItem(item.id)
                          const result = await window.electronAPI.getClipboardHistory(50)
                          if (result.success) setClipboardHistory(result.history)
                        }}
                      >
                        ×
                      </button>
                    </div>
                    <div className="clipboard-item-content">
                      {item.type === 'image' ? (
                        <img src={item.content} alt="Clipboard" style={{ maxWidth: '100%', maxHeight: '100px' }} />
                      ) : (
                        <div className="clipboard-text">{item.preview}</div>
                      )}
                    </div>
                    <div className="clipboard-item-footer">
                      {new Date(item.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">No clipboard history yet. Copy something to get started!</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
