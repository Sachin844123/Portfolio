@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1

set "APP_URL=http://127.0.0.1:3000"
set "APP_PROJECT=demo-sachin"

where node.exe >nul 2>&1 || goto missing_node
where npm.cmd >nul 2>&1 || goto missing_node
node --env-file-if-exists=.env.local -e "" >nul 2>&1 || goto missing_node

rem Firebase calls this branch after the emulators are ready.
if /i "%~1"=="--serve" goto validate_env

call :port_open 3000
if not errorlevel 1 goto app_running

if not exist .env.local (
    echo Creating .env.local with a generated demo admin password...
    node -e "const fs = require('node:fs'); const password = require('node:crypto').randomBytes(18).toString('hex'); const env = fs.readFileSync('.env.example', 'utf8').replace(/^SEED_ADMIN_PASSWORD=$/m, 'SEED_ADMIN_PASSWORD=' + password); fs.writeFileSync('.env.local', env, { flag: 'wx' });"
    if errorlevel 1 goto failed
)

:validate_env
rem Keep every seed and dev operation on the local demo project.
node --env-file=.env.local -e "const e = process.env; const db = new URL(e.FIREBASE_DATABASE_URL); process.exitCode = Number(!(e.FIREBASE_PROJECT_ID === e.APP_PROJECT && e.FIREBASE_AUTH_EMULATOR_HOST === '127.0.0.1:9099' && e.FIREBASE_DATABASE_EMULATOR_HOST === '127.0.0.1:9000' && db.origin === 'http://127.0.0.1:9000' && db.searchParams.get('ns') === e.APP_PROJECT + '-default-rtdb'));" >nul 2>&1
if errorlevel 1 goto invalid_env
if /i "%~1"=="--serve" goto serve

if not exist "node_modules\.bin\next.cmd" goto install
if not exist "node_modules\.bin\firebase.cmd" goto install
node -e "require('firebase-admin/app'); const next = require('./node_modules/next/package.json'); const lock = require('./package-lock.json'); if (next.version !== lock.packages['node_modules/next'].version) process.exitCode = 1;" >nul 2>&1
if not errorlevel 1 goto check_emulators

:install
echo Installing project dependencies from package-lock.json...
rem npm ci replaces node_modules. Reject a node_modules link outside the checkout.
node -e "const fs = require('node:fs'); const path = require('node:path'); if (fs.existsSync('node_modules') && fs.realpathSync('node_modules') !== path.join(fs.realpathSync('.'), 'node_modules')) process.exitCode = 1;"
if errorlevel 1 goto failed
call npm.cmd ci --include=dev --prefer-offline --no-audit --no-fund
if errorlevel 1 goto failed

:check_emulators
node -e "fetch('http://127.0.0.1:4400/emulators', {signal: AbortSignal.timeout(3000)}).then(r => r.json()).then(e => { process.exitCode = Number(!(e.auth?.port === 9099 && e.database?.port === 9000)); }).catch(() => { process.exitCode = 1; });" >nul 2>&1
if not errorlevel 1 (
    echo Reusing the running Firebase emulators...
    goto serve
)

call :port_open 9000
if not errorlevel 1 goto emulator_ports_busy
call :port_open 9099
if not errorlevel 1 goto emulator_ports_busy

where java.exe >nul 2>&1 || goto missing_java
echo Starting the Firebase Auth and Realtime Database emulators...
call "node_modules\.bin\firebase.cmd" emulators:exec --project "%APP_PROJECT%" --only auth,database "run.bat --serve"
if errorlevel 1 goto failed
goto success

:serve
set "FIREBASE_PROJECT_ID=%APP_PROJECT%"
set "FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099"
set "FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000"
set "FIREBASE_DATABASE_URL=http://127.0.0.1:9000/?ns=%APP_PROJECT%-default-rtdb"
echo Preparing the demo portfolio data...
call npm.cmd run seed
if errorlevel 1 goto failed
echo.
echo Portfolio  %APP_URL%
echo Admin      %APP_URL%/user/who/admin
echo Admin credentials are in .env.local.
echo Press Ctrl+C to stop the local server.
echo.
call npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
if errorlevel 1 goto failed
goto success

:app_running
node -e "fetch(process.env.APP_URL + '/icon.svg', {signal: AbortSignal.timeout(15000)}).then(async r => { const icon = require('node:fs').readFileSync('src/app/icon.svg', 'utf8').trim(); process.exitCode = Number(!(r.ok && (await r.text()).trim() === icon)); }).catch(() => { process.exitCode = 1; });" >nul 2>&1
if errorlevel 1 (
    echo Port 3000 is in use. Close the other server before running this file again.
    goto failed
)
echo The portfolio is already running at %APP_URL%.
pause
goto success

:missing_node
echo Install Node.js 24 with npm, then open run.bat again.
goto failed

:missing_java
echo Install a Java runtime for the Firebase emulators and add java.exe to PATH.
goto failed

:invalid_env
echo Configure .env.local for demo-sachin using the emulator values in .env.example.
goto failed

:emulator_ports_busy
echo Port 9000 or 9099 is in use. Start the emulator pair together or free both ports.
goto failed

:failed
if /i "%~1"=="--serve" goto exit_failure
echo.
echo The launcher stopped. Review the message above.
pause

:exit_failure
popd
exit /b 1

:success
popd
exit /b 0

:port_open
node -e "const s = require('node:net').connect(Number(process.argv[1]), '127.0.0.1'); const fail = () => { process.exitCode = 1; s.destroy(); }; s.setTimeout(1500); s.once('error', fail); s.once('timeout', fail); s.once('connect', () => s.destroy());" %~1 >nul 2>&1
exit /b %errorlevel%
