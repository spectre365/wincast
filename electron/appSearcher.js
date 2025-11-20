const { exec } = require('child_process')
const { promisify } = require('util')
const execAsync = promisify(exec)
const fs = require('fs').promises
const path = require('path')
const os = require('os')

class AppSearcher {
    constructor() {
        this.apps = []
        this.isIndexing = false
        this.indexApps()
    }

    async indexApps() {
        if (this.isIndexing) return
        this.isIndexing = true

        try {
            const apps = []

            const searchPaths = [
                { path: 'C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs', depth: 3 },
                { path: path.join(os.homedir(), 'AppData\\Roaming\\Microsoft\\Windows\\Start Menu\\Programs'), depth: 3 },
                { path: 'C:\\Program Files', depth: 3 },
                { path: 'C:\\Program Files (x86)', depth: 3 },
                { path: path.join(os.homedir(), 'AppData\\Local\\Programs'), depth: 2 }
            ]

            const builtInApps = [
                { name: 'Calculator', path: 'calc.exe', icon: '🔢', keywords: ['calc', 'calculator', 'math'] },
                { name: 'Notepad', path: 'notepad.exe', icon: '📝', keywords: ['notepad', 'text', 'editor'] },
                { name: 'Paint', path: 'mspaint.exe', icon: '🎨', keywords: ['paint', 'draw', 'image'] },
                { name: 'File Explorer', path: 'explorer.exe', icon: '📁', keywords: ['explorer', 'files', 'folders'] },
                { name: 'Task Manager', path: 'taskmgr.exe', icon: '📊', keywords: ['task', 'manager', 'processes'] },
                { name: 'Control Panel', path: 'control.exe', icon: '⚙️', keywords: ['control', 'panel', 'settings'] },
                { name: 'Command Prompt', path: 'cmd.exe', icon: '💻', keywords: ['cmd', 'command', 'terminal'] },
                { name: 'PowerShell', path: 'powershell.exe', icon: '💙', keywords: ['powershell', 'ps', 'terminal'] },
                { name: 'Settings', path: 'ms-settings:', icon: '⚙️', keywords: ['settings', 'preferences', 'config'] }
            ]

            apps.push(...builtInApps)

            for (const { path: searchPath, depth } of searchPaths) {
                try {
                    console.log(`Scanning ${searchPath}...`)
                    const foundApps = await this.scanDirectory(searchPath, depth)
                    apps.push(...foundApps)
                    console.log(`Found ${foundApps.length} apps`)
                } catch (error) {
                    continue
                }
            }

            const uniqueApps = []
            const seen = new Set()
            for (const app of apps) {
                const key = app.name.toLowerCase()
                if (!seen.has(key)) {
                    seen.add(key)
                    uniqueApps.push(app)
                }
            }

            uniqueApps.sort((a, b) => a.name.localeCompare(b.name))

            this.apps = uniqueApps
            console.log(`✅ Indexed ${this.apps.length} applications`)
        } catch (error) {
            console.error('Error indexing apps:', error)
        } finally {
            this.isIndexing = false
        }
    }

    async scanDirectory(dir, maxDepth, currentDepth = 0) {
        if (currentDepth >= maxDepth) return []

        const apps = []
        try {
            const entries = await fs.readdir(dir, { withFileTypes: true })

            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name)

                if (entry.isDirectory()) {
                    const subApps = await this.scanDirectory(fullPath, maxDepth, currentDepth + 1)
                    apps.push(...subApps)
                } else if (entry.name.endsWith('.lnk')) {
                    try {
                        const appName = entry.name.replace('.lnk', '')
                        const targetPath = await this.resolveShortcut(fullPath)

                        if (targetPath && targetPath.endsWith('.exe')) {
                            apps.push({
                                name: appName,
                                path: targetPath,
                                icon: this.getAppIcon(appName),
                                keywords: [appName.toLowerCase()]
                            })
                        }
                    } catch (error) {
                        // Skip invalid shortcuts
                    }
                } else if (entry.name.endsWith('.exe')) {
                    const appName = entry.name.replace('.exe', '')
                    apps.push({
                        name: appName,
                        path: fullPath,
                        icon: this.getAppIcon(appName),
                        keywords: [appName.toLowerCase()]
                    })
                }
            }
        } catch (error) {
            // Can't read directory
        }

        return apps
    }

    async resolveShortcut(lnkPath) {
        try {
            const { stdout } = await execAsync(
                `powershell -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('${lnkPath}'); $s.TargetPath"`,
                { timeout: 1000 }
            )
            return stdout.trim()
        } catch (error) {
            return null
        }
    }

    getAppIcon(appName) {
        const lowerName = appName.toLowerCase()

        const iconMap = {
            'chrome': '🌐',
            'firefox': '🦊',
            'edge': '🌊',
            'brave': '🦁',
            'code': '💙',
            'vscode': '💙',
            'visual studio': '💜',
            'discord': '💬',
            'slack': '💼',
            'teams': '👥',
            'zoom': '📹',
            'spotify': '🎵',
            'steam': '🎮',
            'obs': '🎥',
            'photoshop': '🎨',
            'excel': '📊',
            'word': '📝',
            'powerpoint': '📊',
            'outlook': '📧'
        }

        for (const [key, icon] of Object.entries(iconMap)) {
            if (lowerName.includes(key)) {
                return icon
            }
        }

        return '📦'
    }

    search(query) {
        if (!query || query.length < 2) {
            return this.apps.slice(0, 50)
        }

        const lowerQuery = query.toLowerCase()
        const results = []

        for (const app of this.apps) {
            let score = 0
            const lowerName = app.name.toLowerCase()

            // Exact match
            if (lowerName === lowerQuery) {
                score = 1000
            }
            // Starts with query
            else if (lowerName.startsWith(lowerQuery)) {
                score = 500
            }
            // Contains query
            else if (lowerName.includes(lowerQuery)) {
                score = 100
            }
            // Keyword match
            else if (app.keywords && app.keywords.some(k => k.includes(lowerQuery))) {
                score = 50
            }
            // Fuzzy character match
            else if (this.fuzzyMatch(lowerName, lowerQuery)) {
                score = 25
            }
            // Levenshtein distance (typo tolerance)
            else {
                const distance = this.levenshteinDistance(lowerName, lowerQuery)
                const maxLength = Math.max(lowerName.length, lowerQuery.length)
                const similarity = 1 - (distance / maxLength)

                // Accept if similarity is above 60%
                if (similarity > 0.6) {
                    score = Math.floor(similarity * 20)
                }

                // Also check individual words
                const words = lowerName.split(/[\s-_]+/)
                for (const word of words) {
                    const wordDistance = this.levenshteinDistance(word, lowerQuery)
                    const wordMaxLength = Math.max(word.length, lowerQuery.length)
                    const wordSimilarity = 1 - (wordDistance / wordMaxLength)

                    if (wordSimilarity > 0.7) {
                        score = Math.max(score, Math.floor(wordSimilarity * 30))
                    }
                }
            }

            if (score > 0) {
                results.push({ ...app, score })
            }
        }

        results.sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score
            return a.name.localeCompare(b.name)
        })

        return results
    }

    fuzzyMatch(str, pattern) {
        let patternIdx = 0
        let strIdx = 0

        while (patternIdx < pattern.length && strIdx < str.length) {
            if (pattern[patternIdx] === str[strIdx]) {
                patternIdx++
            }
            strIdx++
        }

        return patternIdx === pattern.length
    }

    levenshteinDistance(str1, str2) {
        const len1 = str1.length
        const len2 = str2.length
        const matrix = []

        for (let i = 0; i <= len1; i++) {
            matrix[i] = [i]
        }
        for (let j = 0; j <= len2; j++) {
            matrix[0][j] = j
        }

        for (let i = 1; i <= len1; i++) {
            for (let j = 1; j <= len2; j++) {
                const cost = str1[i - 1] === str2[j - 1] ? 0 : 1
                matrix[i][j] = Math.min(
                    matrix[i - 1][j] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j - 1] + cost
                )
            }
        }

        return matrix[len1][len2]
    }

    async launchApp(appPath) {
        try {
            if (appPath.startsWith('ms-')) {
                await execAsync(`start ${appPath}`)
            } else {
                await execAsync(`start "" "${appPath}"`)
            }
            return true
        } catch (error) {
            console.error('Error launching app:', error)
            return false
        }
    }

    getAll() {
        return this.apps
    }
}

module.exports = AppSearcher
