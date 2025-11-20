module.exports = {
  name: 'Sample Plugin',
  version: '1.0.0',
  init: () => {
    console.log('Sample Plugin initialized!')
  },
  commands: [
    {
      id: 'sample-command',
      name: 'Sample Command',
      description: 'A sample command from the plugin',
      handler: () => {
        console.log('Sample Command executed!')
        return { success: true, message: 'Sample Command executed!' }
      }
    }
  ]
}