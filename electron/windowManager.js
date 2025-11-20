// Simple window management for Windows using PowerShell commands
const { exec } = require('child_process')
const util = require('util')
const execPromise = util.promisify(exec)

class WindowManager {
    constructor() {
        this.isWindows = process.platform === 'win32'
    }

    async getActiveWindow() {
        if (!this.isWindows) {
            return { success: false, error: 'Window management only supported on Windows' }
        }

        try {
            // Get active window using PowerShell
            const script = `
        Add-Type @"
          using System;
          using System.Runtime.InteropServices;
          public class Win32 {
            [DllImport("user32.dll")]
            public static extern IntPtr GetForegroundWindow();
            [DllImport("user32.dll")]
            public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
            [DllImport("user32.dll")]
            public static extern bool MoveWindow(IntPtr hWnd, int X, int Y, int nWidth, int nHeight, bool bRepaint);
          }
          public struct RECT {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
          }
"@
        $hwnd = [Win32]::GetForegroundWindow()
        $rect = New-Object RECT
        [Win32]::GetWindowRect($hwnd, [ref]$rect) | Out-Null
        Write-Output "$($rect.Left),$($rect.Top),$($rect.Right),$($rect.Bottom)"
      `

            const { stdout } = await execPromise(`powershell -Command "${script.replace(/"/g, '\\"')}"`)
            const [left, top, right, bottom] = stdout.trim().split(',').map(Number)

            return {
                success: true,
                window: {
                    x: left,
                    y: top,
                    width: right - left,
                    height: bottom - top
                }
            }
        } catch (error) {
            return { success: false, error: error.message }
        }
    }

    async resizeWindow(preset) {
        if (!this.isWindows) {
            return { success: false, error: 'Window management only supported on Windows' }
        }

        try {
            // Get screen dimensions
            const screenScript = `
        Add-Type -AssemblyName System.Windows.Forms
        $screen = [System.Windows.Forms.Screen]::PrimaryScreen
        Write-Output "$($screen.WorkingArea.Width),$($screen.WorkingArea.Height)"
      `

            const { stdout } = await execPromise(`powershell -Command "${screenScript}"`)
            const [screenWidth, screenHeight] = stdout.trim().split(',').map(Number)

            let x, y, width, height

            switch (preset) {
                case 'maximize':
                    x = 0
                    y = 0
                    width = screenWidth
                    height = screenHeight
                    break
                case 'left-half':
                    x = 0
                    y = 0
                    width = Math.floor(screenWidth / 2)
                    height = screenHeight
                    break
                case 'right-half':
                    x = Math.floor(screenWidth / 2)
                    y = 0
                    width = Math.floor(screenWidth / 2)
                    height = screenHeight
                    break
                case 'top-half':
                    x = 0
                    y = 0
                    width = screenWidth
                    height = Math.floor(screenHeight / 2)
                    break
                case 'bottom-half':
                    x = 0
                    y = Math.floor(screenHeight / 2)
                    width = screenWidth
                    height = Math.floor(screenHeight / 2)
                    break
                case 'top-left':
                    x = 0
                    y = 0
                    width = Math.floor(screenWidth / 2)
                    height = Math.floor(screenHeight / 2)
                    break
                case 'top-right':
                    x = Math.floor(screenWidth / 2)
                    y = 0
                    width = Math.floor(screenWidth / 2)
                    height = Math.floor(screenHeight / 2)
                    break
                case 'bottom-left':
                    x = 0
                    y = Math.floor(screenHeight / 2)
                    width = Math.floor(screenWidth / 2)
                    height = Math.floor(screenHeight / 2)
                    break
                case 'bottom-right':
                    x = Math.floor(screenWidth / 2)
                    y = Math.floor(screenHeight / 2)
                    width = Math.floor(screenWidth / 2)
                    height = Math.floor(screenHeight / 2)
                    break
                case 'center':
                    width = Math.floor(screenWidth * 0.7)
                    height = Math.floor(screenHeight * 0.7)
                    x = Math.floor((screenWidth - width) / 2)
                    y = Math.floor((screenHeight - height) / 2)
                    break
                default:
                    return { success: false, error: 'Unknown preset' }
            }

            // Move and resize window using PowerShell
            const moveScript = `
        Add-Type @"
          using System;
          using System.Runtime.InteropServices;
          public class Win32 {
            [DllImport("user32.dll")]
            public static extern IntPtr GetForegroundWindow();
            [DllImport("user32.dll")]
            public static extern bool MoveWindow(IntPtr hWnd, int X, int Y, int nWidth, int nHeight, bool bRepaint);
          }
"@
        $hwnd = [Win32]::GetForegroundWindow()
        [Win32]::MoveWindow($hwnd, ${x}, ${y}, ${width}, ${height}, $true)
      `

            await execPromise(`powershell -Command "${moveScript}"`)

            return { success: true }
        } catch (error) {
            return { success: false, error: error.message }
        }
    }
}

module.exports = WindowManager
