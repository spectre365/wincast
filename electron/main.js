// Load environment variables from .env file
require('dotenv').config()

const { app, BrowserWindow, globalShortcut, ipcMain, nativeTheme, shell } = require('electron')
const path = require('path')
const isDev = require('electron-is-dev')
const { GoogleGenerativeAI } = require('@google/generative-ai')
const { registerIpcHandlers } = require('./ipcHandlers')
const ClipboardManager = require('./clipboardManager')
const WindowManager = require('./windowManager')
const SnippetsManager = require('./snippetsManager')
const FileSearcher = require('./fileSearcher')
const AppSearcher = require('./appSearcher')

// Initialize clipboard manager
const clipboardStorageDir = path.join(app.getPath('userData'), 'clipboard')
const clipboardManager = new ClipboardManager(clipboardStorageDir)

// Initialize window manager
const windowManager = new WindowManager()

// Initialize snippets manager
const snippetsManager = new SnippetsManager()

// Initialize file searcher
const fileSearcher = new FileSearcher()

// Initialize app searcher
const appSearcher = new AppSearcher()

// ============================================================================
// CONFIGURATION - Gemini API key from environment variables
// ============================================================================
const GEMINI_API_KEY = process.env.GEMINI_API_KEY
// ============================================================================

// Fix cache and GPU errors on Windows
if (process.platform === 'win32') {
  app.commandLine.appendSwitch('disable-gpu')
  app.commandLine.appendSwitch('disable-gpu-sandbox')
  app.commandLine.appendSwitch('disable-software-rasterizer')
  app.commandLine.appendSwitch('disable-gpu-compositing')
  app.commandLine.appendSwitch('disable-features', 'UseChromeOSDirectVideoDecoder')
}

// Suppress GPU process errors
app.commandLine.appendSwitch('disable-gpu-process-crash-limit')
app.commandLine.appendSwitch('disable-background-networking')

let mainWindow
function createWindow() {
  const { screen } = require('electron')
  const primaryDisplay = screen.getPrimaryDisplay()
  const { height: screenHeight } = primaryDisplay.workAreaSize
  const windowHeight = screenHeight - 80

  mainWindow = new BrowserWindow({
    width: 680,
    height: windowHeight,
    minWidth: 500,
    minHeight: 400,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, '..', 'electron.preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  const url = isDev ? 'http://localhost:5173' : `file://${path.join(__dirname, '..', 'dist/renderer/index.html')}`

  mainWindow.loadURL(url).catch((error) => {
    console.error('Failed to load URL:', error)
    if (isDev) {
      console.error('Make sure Vite dev server is running')
    }
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    if (isDev && errorCode === -106) {
      console.error('Connection refused. Please run "npm run dev"')
    }
  })
}

app.whenReady().then(() => {
  createWindow()

  try {
    const { loadPlugins } = require('./pluginLoader')
    const loadedPlugins = loadPlugins()
    console.log('Loaded Plugins:', loadedPlugins)
  } catch (error) {
    console.log('Plugin loader not found:', error.message)
  }

  clipboardManager.startMonitoring()
  console.log('Clipboard monitoring started')

  registerIpcHandlers({
    ipcMain,
    nativeTheme,
    shell,
    initialGeminiApiKey: GEMINI_API_KEY,
    GoogleGenerativeAI,
    clipboardManager,
    windowManager,
    snippetsManager,
    fileSearcher,
    appSearcher
  })

  const accelerator = process.platform === 'darwin' ? 'Command+Space' : 'Control+Space'
  globalShortcut.register(accelerator, () => {
    if (!mainWindow) return
    if (mainWindow.isVisible()) mainWindow.hide()
    else mainWindow.show()
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  clipboardManager.stopMonitoring()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})