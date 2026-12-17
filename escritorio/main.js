// Versión de escritorio: abre el mismo index.html del juego en su propia ventana.
// En línea sigue usando Firebase por internet; jugar solo funciona sin internet.
const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); // las canelas y los sonidos sin tocar antes

function crear() {
  const v = new BrowserWindow({
    width: 1280, height: 900, minWidth: 360, minHeight: 600,
    title: '40 Caída y Limpia', icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true, backgroundColor: '#0b1a4a',
  });
  v.removeMenu();
  // Enlaces externos en el navegador, no dentro del juego.
  v.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  v.loadFile(path.join(__dirname, '..', 'index.html'));
}

app.whenReady().then(crear);
app.on('window-all-closed', () => app.quit());
