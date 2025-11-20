const { exec } = require('child_process')
const { promisify } = require('util')
const execAsync = promisify(exec)
const fs = require('fs').promises
const path = require('path')
const os = require('os')

class FileSearcher {
    constructor() {
        this.recentFilesCache = []
        this.updateRecentFiles()
    }

    // Search files using PowerShell
    async searchFiles(query, limit = 20) {
        if (!query || query.trim().length < 2) {
            return []
        }

        try {
            // Search in common directories
            const searchPaths = [
                path.join(os.homedir(), 'Documents'),
                path.join(os.homedir(), 'Downloads'),
                path.join(os.homedir(), 'Desktop'),
                path.join(os.homedir(), 'Pictures'),
                path.join(os.homedir(), 'Videos')
            ]

            const results = []

            for (const searchPath of searchPaths) {
                try {
                    const files = await this.searchInDirectory(searchPath, query, 5)
                    results.push(...files)
                    if (results.length >= limit) break
                } catch (error) {
                    // Directory might not exist or no permission
                    continue
                }
            }

            return results.slice(0, limit)
        } catch (error) {
            console.error('Error searching files:', error)
            return []
        }
    }

    async searchInDirectory(dir, query, limit) {
        const results = []
        const lowerQuery = query.toLowerCase()

        try {
            const entries = await fs.readdir(dir, { withFileTypes: true })

            for (const entry of entries) {
                if (results.length >= limit) break

                const fullPath = path.join(dir, entry.name)

                // Skip system/hidden files
                if (entry.name.startsWith('.') || entry.name.startsWith('$')) continue

                // Check if name matches query
                if (entry.name.toLowerCase().includes(lowerQuery)) {
                    try {
                        const stats = await fs.stat(fullPath)
                        results.push({
                            name: entry.name,
                            path: fullPath,
                            isDirectory: entry.isDirectory(),
                            size: stats.size,
                            modified: stats.mtime,
                            icon: this.getFileIcon(entry.name, entry.isDirectory())
                        })
                    } catch (error) {
                        // Skip files we can't access
                        continue
                    }
                }
            }
        } catch (error) {
            // Can't read directory
        }

        return results
    }

    async updateRecentFiles() {
        try {
            const recentPath = path.join(os.homedir(), 'AppData', 'Roaming', 'Microsoft', 'Windows', 'Recent')
            const entries = await fs.readdir(recentPath, { withFileTypes: true })

            const files = []
            for (const entry of entries.slice(0, 20)) {
                if (entry.name.endsWith('.lnk')) continue // Skip shortcuts for now

                const fullPath = path.join(recentPath, entry.name)
                try {
                    const stats = await fs.stat(fullPath)
                    files.push({
                        name: entry.name,
                        path: fullPath,
                        isDirectory: entry.isDirectory(),
                        size: stats.size,
                        modified: stats.mtime,
                        icon: this.getFileIcon(entry.name, entry.isDirectory())
                    })
                } catch (error) {
                    continue
                }
            }

            this.recentFilesCache = files.sort((a, b) => b.modified - a.modified)
        } catch (error) {
            console.error('Error getting recent files:', error)
        }
    }

    getRecentFiles(limit = 20) {
        return this.recentFilesCache.slice(0, limit)
    }

    getFileIcon(filename, isDirectory) {
        if (isDirectory) return '📁'

        const ext = path.extname(filename).toLowerCase()
        const iconMap = {
            '.txt': '📄',
            '.doc': '📝',
            '.docx': '📝',
            '.pdf': '📕',
            '.xls': '📊',
            '.xlsx': '📊',
            '.ppt': '📊',
            '.pptx': '📊',
            '.jpg': '🖼️',
            '.jpeg': '🖼️',
            '.png': '🖼️',
            '.gif': '🖼️',
            '.mp4': '🎥',
            '.avi': '🎥',
            '.mov': '🎥',
            '.mp3': '🎵',
            '.wav': '🎵',
            '.zip': '📦',
            '.rar': '📦',
            '.7z': '📦',
            '.js': '💻',
            '.ts': '💻',
            '.py': '🐍',
            '.java': '☕',
            '.cpp': '⚙️',
            '.html': '🌐',
            '.css': '🎨',
            '.json': '📋'
        }

        return iconMap[ext] || '📄'
    }

    async openFile(filePath) {
        try {
            await execAsync(`start "" "${filePath}"`)
            return true
        } catch (error) {
            console.error('Error opening file:', error)
            return false
        }
    }

    async openInExplorer(filePath) {
        try {
            await execAsync(`explorer /select,"${filePath}"`)
            return true
        } catch (error) {
            console.error('Error opening in explorer:', error)
            return false
        }
    }
}

module.exports = FileSearcher
