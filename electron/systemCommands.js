const { exec } = require('child_process')
const { promisify } = require('util')
const execAsync = promisify(exec)

class SystemCommands {
    static async openCalculator() {
        return execAsync('calc.exe')
    }

    static async openNotepad() {
        return execAsync('notepad.exe')
    }

    static async openTerminal() {
        try {
            return await execAsync('wt.exe')
        } catch {
            return execAsync('start powershell')
        }
    }

    static async openExplorer(path = '') {
        return execAsync(`explorer.exe ${path}`)
    }

    static async openBrowser(url = '') {
        return execAsync(`start ${url || 'https://www.google.com'}`)
    }

    static async openVSCode(path = '') {
        return execAsync(`code ${path}`)
    }

    static async openSystemSettings() {
        return execAsync('start ms-settings:')
    }

    static async openControlPanel() {
        return execAsync('control.exe')
    }

    static async openTaskManager() {
        return execAsync('taskmgr.exe')
    }

    static async emptyRecycleBin() {
        const script = 'Clear-RecycleBin -Force -ErrorAction SilentlyContinue'
        return execAsync(`powershell -Command "${script}"`)
    }

    static async lockScreen() {
        return execAsync('rundll32.exe user32.dll,LockWorkStation')
    }

    static async sleep() {
        return execAsync('rundll32.exe powrprof.dll,SetSuspendState 0,1,0')
    }

    static async shutdown() {
        return execAsync('shutdown /s /t 0')
    }

    static async restart() {
        return execAsync('shutdown /r /t 0')
    }

    static async runCommand(command) {
        return execAsync(command)
    }

    static async searchWeb(query) {
        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`
        return execAsync(`start ${searchUrl}`)
    }

    static async searchFiles(query) {
        const searchQuery = `search-ms:query=${encodeURIComponent(query)}`
        return execAsync(`start "${searchQuery}"`)
    }

    static async openRecentFiles() {
        return execAsync('explorer.exe shell:Recent')
    }
}

module.exports = SystemCommands
