const fs = require('fs').promises
const path = require('path')
const { app } = require('electron')

class SnippetsManager {
    constructor() {
        this.snippetsFile = path.join(app.getPath('userData'), 'snippets.json')
        this.snippets = []
        this.loadSnippets()
    }

    async loadSnippets() {
        try {
            const data = await fs.readFile(this.snippetsFile, 'utf8')
            this.snippets = JSON.parse(data)
        } catch (error) {
            // File doesn't exist yet, create with default snippets
            this.snippets = [
                {
                    id: '1',
                    name: 'Email Signature',
                    content: 'Atenciosamente,\n[Seu Nome]\n[Seu Email]\n[Seu Telefone]',
                    shortcut: 'assinatura',
                    createdAt: Date.now()
                },
                {
                    id: '2',
                    name: 'Meeting Template',
                    content: '📅 Reunião: [Assunto]\n⏰ Data/Hora: [Data]\n👥 Participantes: [Nomes]\n📝 Pauta:\n- \n- \n- ',
                    shortcut: 'reuniao',
                    createdAt: Date.now()
                },
                {
                    id: '3',
                    name: 'Code Block',
                    content: '```javascript\n// Your code here\n```',
                    shortcut: 'code',
                    createdAt: Date.now()
                }
            ]
            await this.saveSnippets()
        }
    }

    async saveSnippets() {
        try {
            await fs.writeFile(this.snippetsFile, JSON.stringify(this.snippets, null, 2))
            return true
        } catch (error) {
            console.error('Error saving snippets:', error)
            return false
        }
    }

    getAll() {
        return this.snippets
    }

    async add(snippet) {
        const newSnippet = {
            id: Date.now().toString(),
            name: snippet.name,
            content: snippet.content,
            shortcut: snippet.shortcut || '',
            createdAt: Date.now()
        }
        this.snippets.push(newSnippet)
        await this.saveSnippets()
        return newSnippet
    }

    async update(id, updates) {
        const index = this.snippets.findIndex(s => s.id === id)
        if (index !== -1) {
            this.snippets[index] = { ...this.snippets[index], ...updates }
            await this.saveSnippets()
            return this.snippets[index]
        }
        return null
    }

    async delete(id) {
        const index = this.snippets.findIndex(s => s.id === id)
        if (index !== -1) {
            this.snippets.splice(index, 1)
            await this.saveSnippets()
            return true
        }
        return false
    }

    search(query) {
        const lowerQuery = query.toLowerCase()
        return this.snippets.filter(s =>
            s.name.toLowerCase().includes(lowerQuery) ||
            s.shortcut.toLowerCase().includes(lowerQuery) ||
            s.content.toLowerCase().includes(lowerQuery)
        )
    }
}

module.exports = SnippetsManager
