# KShare

Local LAN file sharing app for PC and mobile devices.

## Requirements

- Node.js
- npm
- A web browser

## Quick start

1. Open a terminal or shell.
2. Change to the project folder:

```bash
cd /home/blacksnowmartin/KShare
```

3. Install dependencies:

```bash
npm install
```

4. Start the server:

```bash
npm start
```

5. Open your browser and go to:

```text
http://localhost:5050
```

The app will also print a LAN URL such as `http://192.168.x.x:5050` if your machine is connected to a local network.

## Ubuntu / Linux setup

### Install Node.js and npm

Open a terminal and run:

```bash
sudo apt update
sudo apt install nodejs npm
```

If you need a newer Node.js version, use NodeSource:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install nodejs
```

### Install dependencies

From the project folder:

```bash
cd /home/blacksnowmartin/KShare
npm install
```

### Start the app

```bash
npm start
```

### Open the app

Open a browser and visit:

```text
http://localhost:5050
```

### Create a desktop shortcut

Create a file at `~/Desktop/KShare.desktop` with the following content:

```ini
[Desktop Entry]
Type=Application
Name=KShare
Comment=Start the KShare local file sharing server
Exec=gnome-terminal -- bash -lc "cd /home/blacksnowmartin/KShare && npm start; exec bash"
Icon=utilities-terminal
Terminal=false
Categories=Network;
```

Then make it executable:

```bash
chmod +x ~/Desktop/KShare.desktop
```

This allows you to double-click the shortcut to launch the server.

## Windows setup

### Install Node.js and npm

1. Download and install Node.js from https://nodejs.org/en/download/.
2. During installation, enable the `npm` option.

### Install dependencies

Open PowerShell or Command Prompt and run:

```powershell
cd C:\path\to\KShare
npm install
```

### Start the app

```powershell
npm start
```

### Open the app

Open a browser and go to:

```text
http://localhost:5050
```

### Create a Windows shortcut

1. Right-click on your Desktop and choose `New` → `Shortcut`.
2. For the location, enter:

```text
C:\Windows\System32\cmd.exe /k "cd /d C:\path\to\KShare && npm start"
```

3. Name the shortcut `KShare`.
4. Optionally, right-click the shortcut, choose `Properties`, and set `Start in` to `C:\path\to\KShare`.

Now double-click the shortcut to open a command window and run the app.

## Notes

- The app listens on port `5050`.
- If port `5050` is already in use, stop the conflicting service or change the port in `server.js`.
- If you want to access the server from another device on the same network, use the LAN URL printed by the app.
