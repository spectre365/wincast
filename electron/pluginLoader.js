const path = require('path')
const fs = require('fs')

const pluginsDir = path.join(__dirname, '..', 'plugins')

function loadPlugins() {
  if (!fs.existsSync(pluginsDir)) {
    console.log('Plugins directory not found.')
    return []
  }

  const pluginFiles = fs.readdirSync(pluginsDir).filter(file => file.endsWith('.js'))
  console.log(`Found ${pluginFiles.length} plugin(s): ${pluginFiles.join(', ')}`)

  const loadedPlugins = []
  for (const file of pluginFiles) {
    try {
      const pluginPath = path.join(pluginsDir, file)
      const plugin = require(pluginPath)
      loadedPlugins.push(plugin)
      console.log(`Plugin ${file} loaded successfully.`)
    } catch (error) {
      console.error(`Failed to load plugin ${file}:`, error)
    }
  }
  return loadedPlugins
}

module.exports = { loadPlugins }