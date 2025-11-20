const { clipboard, nativeImage } = require('electron')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

class ClipboardManager {
    constructor(storageDir) {
        this.storageDir = storageDir
        this.historyFile = path.join(storageDir, 'clipboard-history.json')
        this.history = []
        this.maxItems = 100
        this.checkInterval = null
        this.lastClipboardText = ''
        this.lastClipboardImage = null
        this.pinnedItems = new Set()

        // Sensitive patterns to ignore (passwords, credit cards, etc.)
        this.sensitivePatterns = [
            /^[0-9]{13,19}$/, // Credit card numbers
            /^[A-Z0-9]{20,}$/, // API keys
            /password/i,
            /secret/i,
            /token/i
        ]

        this.ensureStorageDir()
        this.loadHistory()
    }

    ensureStorageDir() {
        if (!fs.existsSync(this.storageDir)) {
            fs.mkdirSync(this.storageDir, { recursive: true })
        }
    }

    loadHistory() {
        try {
            if (fs.existsSync(this.historyFile)) {
                const data = fs.readFileSync(this.historyFile, 'utf8')
                const parsed = JSON.parse(data)
                this.history = parsed.history || []
                this.pinnedItems = new Set(parsed.pinnedItems || [])
                console.log(`Loaded ${this.history.length} clipboard items`)
            }
        } catch (error) {
            console.error('Failed to load clipboard history:', error)
            this.history = []
        }
    }

    saveHistory() {
        try {
            const data = {
                history: this.history,
                pinnedItems: Array.from(this.pinnedItems)
            }
            fs.writeFileSync(this.historyFile, JSON.stringify(data, null, 2))
        } catch (error) {
            console.error('Failed to save clipboard history:', error)
        }
    }

    isSensitive(text) {
        if (!text || typeof text !== 'string') return false

        // Check against sensitive patterns
        for (const pattern of this.sensitivePatterns) {
            if (pattern.test(text)) {
                return true
            }
        }

        return false
    }

    generateId() {
        return crypto.randomBytes(16).toString('hex')
    }

    startMonitoring() {
        console.log('Starting clipboard monitoring...')

        // Check clipboard every 500ms
        this.checkInterval = setInterval(() => {
            this.checkClipboard()
        }, 500)
    }

    stopMonitoring() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval)
            this.checkInterval = null
            console.log('Stopped clipboard monitoring')
        }
    }

    checkClipboard() {
        try {
            const formats = clipboard.availableFormats()

            // Check for text
            if (formats.includes('text/plain')) {
                const text = clipboard.readText()
                if (text && text !== this.lastClipboardText) {
                    this.lastClipboardText = text

                    // Don't save if sensitive
                    if (!this.isSensitive(text)) {
                        this.addItem({
                            type: 'text',
                            content: text,
                            preview: text.substring(0, 200),
                            timestamp: Date.now()
                        })
                    } else {
                        console.log('Skipped sensitive clipboard content')
                    }
                }
            }

            // Check for images
            if (formats.includes('image/png') || formats.includes('image/jpeg')) {
                const image = clipboard.readImage()
                if (!image.isEmpty()) {
                    const imageDataUrl = image.toDataURL()

                    // Only add if different from last image
                    if (imageDataUrl !== this.lastClipboardImage) {
                        this.lastClipboardImage = imageDataUrl

                        const size = image.getSize()
                        this.addItem({
                            type: 'image',
                            content: imageDataUrl,
                            preview: `Image ${size.width}x${size.height}`,
                            width: size.width,
                            height: size.height,
                            timestamp: Date.now()
                        })
                    }
                }
            }

            // Check for HTML
            if (formats.includes('text/html')) {
                const html = clipboard.readHTML()
                if (html && html !== this.lastClipboardText) {
                    const text = clipboard.readText() // Also get plain text version
                    if (text !== this.lastClipboardText) {
                        this.lastClipboardText = text

                        if (!this.isSensitive(text)) {
                            this.addItem({
                                type: 'html',
                                content: html,
                                plainText: text,
                                preview: text.substring(0, 200),
                                timestamp: Date.now()
                            })
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Error checking clipboard:', error)
        }
    }

    addItem(item) {
        // Generate unique ID
        item.id = this.generateId()

        // Check if item already exists (avoid duplicates)
        const exists = this.history.some(h =>
            h.type === item.type && h.content === item.content
        )

        if (exists) {
            // Move to top if it exists
            this.history = this.history.filter(h =>
                !(h.type === item.type && h.content === item.content)
            )
        }

        // Add to beginning
        this.history.unshift(item)

        // Limit history size (but keep pinned items)
        const pinnedItems = this.history.filter(h => this.pinnedItems.has(h.id))
        const unpinnedItems = this.history.filter(h => !this.pinnedItems.has(h.id))

        if (unpinnedItems.length > this.maxItems) {
            this.history = [
                ...pinnedItems,
                ...unpinnedItems.slice(0, this.maxItems)
            ]
        }

        this.saveHistory()
    }

    getHistory(limit = 50) {
        return this.history.slice(0, limit).map(item => ({
            ...item,
            isPinned: this.pinnedItems.has(item.id)
        }))
    }

    getItem(id) {
        return this.history.find(item => item.id === id)
    }

    pinItem(id) {
        this.pinnedItems.add(id)
        this.saveHistory()
        return true
    }

    unpinItem(id) {
        this.pinnedItems.delete(id)
        this.saveHistory()
        return true
    }

    deleteItem(id) {
        this.history = this.history.filter(item => item.id !== id)
        this.pinnedItems.delete(id)
        this.saveHistory()
        return true
    }

    clearHistory() {
        // Keep pinned items
        this.history = this.history.filter(item => this.pinnedItems.has(item.id))
        this.saveHistory()
        return true
    }

    pasteItem(id) {
        const item = this.getItem(id)
        if (!item) return false

        try {
            if (item.type === 'text' || item.type === 'html') {
                clipboard.writeText(item.plainText || item.content)
            } else if (item.type === 'image') {
                const image = nativeImage.createFromDataURL(item.content)
                clipboard.writeImage(image)
            }

            return true
        } catch (error) {
            console.error('Failed to paste item:', error)
            return false
        }
    }

    searchHistory(query) {
        const lowerQuery = query.toLowerCase()
        return this.history.filter(item => {
            if (item.type === 'text' || item.type === 'html') {
                return item.preview.toLowerCase().includes(lowerQuery)
            }
            return false
        }).slice(0, 20)
    }
}

module.exports = ClipboardManager
