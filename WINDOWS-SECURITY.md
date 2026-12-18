# Secure the existing Windows installation

These steps target the local standalone MongoDB 8.3 service and the existing
`test` database on 127.0.0.1 port 27017. Hishob uses the collections `users`
and `transctions` (the spelling is intentional). Check that the database is
dedicated to Hishob. The application account gets read/write access to that
database. Other programs using this MongoDB service will also need credentials
once authorization is enabled.

Use Windows PowerShell and your usual Windows account for the setup, checks,
backups and build. Elevate only for the service configuration. You need Node.js,
MongoDB Shell (`mongosh`) and the existing project dependencies. Keep the
original project folder in place for the scheduled backup. Never share old
installers or old unpacked builds because they included the original .env.

## 1. Prepare

Export transactions from History as an extra precaution. Secure the exported
JSON because it contains plaintext data. Close Hishob and any other apps using
MongoDB. Keep the database local and avoid concurrent writes during migration.
Check the active service configuration before proceeding.

```powershell
cd C:\Users\devdn\dev0\finance\Hishob
Get-CimInstance Win32_Service -Filter "Name='MongoDB'" | Select-Object State,PathName
mongosh "mongodb://127.0.0.1:27017/admin"
```

In the MongoDB shell, run `db.getUsers()`. If an administrator already exists,
verify you have its credentials and skip creating another. For a new administrator,
save a strong unique password in a password manager and enter it at the prompt.

```javascript
db.createUser({
  user: "hishob_admin",
  pwd: passwordPrompt(),
  roles: [{ role: "userAdminAnyDatabase", db: "admin" }]
})
```

Exit with `exit`. Test the administrator password before continuing.

```powershell
mongosh "mongodb://127.0.0.1:27017/admin" --username hishob_admin --authenticationDatabase admin --eval "db.runCommand({connectionStatus:1}).authInfo.authenticatedUsers" --password
```

Confirm the output includes the administrator. This is a privileged account
for managing users. Hishob will use a separate database login.

## 2. Prepare the application and backups

```powershell
npm.cmd run security:setup
```

This reads the existing local database, saves and verifies an AES-256-GCM
backup, creates a Windows DPAPI profile in
`%LOCALAPPDATA%\Hishob\security.dat`, and creates and tests the `hishobApp`
account. Confirm the printed collection counts match your expectations.
The default backup directory is `%LOCALAPPDATA%\Hishob\Backups`. To choose a
different directory, supply it on the **first** setup run, for example
`npm.cmd run security:setup -- "D:\HishobBackups"`. Use a dedicated folder.
Keep another encrypted copy on a separate drive.

Export the recovery key to a secure removable drive. Replace E with the
actual drive letter. The key file is plaintext and must be kept offline,
separate from the encrypted backups. Anyone with both can read all records.

```powershell
npm.cmd run backup:key -- "E:\Hishob.hishob-key"
npm.cmd run backup
```

Do not continue on errors, unexpected counts, or a missing key. Setup never
overwrites an existing profile or database account. If interrupted after
profile creation, keep the profile and backups. Check the app login with
`npm.cmd run backup` before proceeding. The password and signing key are
protected for the current Windows user. Software running as that same user
can also access them.

## 3. Enable authorization

Open an **administrator** PowerShell. Confirm the configuration path matches
the service command in step 1. Keep the backup file for rollback.

```powershell
$cfg = 'C:\Program Files\MongoDB\Server\8.3\bin\mongod.cfg'
Copy-Item $cfg "$cfg.before-hishob" -ErrorAction Stop -Confirm
notepad.exe $cfg
```

Replace the commented `#security:` line with this block. Use spaces for
indentation. Keep `net.bindIp` set to `127.0.0.1`. Keep all other settings.

```yaml
security:
  authorization: enabled
```

Save the file, then run in the administrator window.

```powershell
Restart-Service MongoDB
Get-Service MongoDB
```

Return to the original non-elevated project window.

```powershell
npm.cmd run security:check
npm.cmd run backup
npm.cmd run desktop
```

The check must report an authenticated application login and blocked anonymous
reads. Sign in again with your existing Hishob email and password. The new
signing key invalidates old sessions. Check History, dashboards and totals.
Close the app after testing.

## 4. Schedule and install

```powershell
npm.cmd run backup:schedule
npm.cmd run desktop:dist
```

After a successful build, confirm the new unpacked app has no bundled .env.
Only launch the new installer if the check returns False.

```powershell
Test-Path '.\dist\win-unpacked\resources\.env'
Start-Process '.\dist\Hishob Setup 1.0.0.exe'
```

The task runs at 7 PM local time while you are signed in and requests a
catch-up after missed runs. It needs the project files, Node.js, MongoDB
and the backup drive. Check Task Scheduler for **Hishob encrypted backup**.
A successful task has LastTaskResult 0. Successful backups prune matching
archives older than 30 days using the same key. Retain a separate offline
copy. Backups cover user and transaction documents, including password
hashes. They do not include MongoDB roles, indexes or service configuration.
The two collections are read sequentially, so use a quiet time.

## Recovery

If the service fails or the app cannot log in after step 3, verify the
configuration and service log first. To temporarily revert the authorization
change on this isolated local machine, use the administrator window.

```powershell
Copy-Item "$cfg.before-hishob" $cfg -Force
Restart-Service MongoDB
```

This reopens unauthenticated local access. Correct the problem and re-enable
authorization promptly. Do not delete the profile or database.

To recover data, extract an archive into a **new**, private directory on an
encrypted drive. Substitute the real archive, destination and key paths.
The key argument can be omitted on the original Windows account with its profile.

```powershell
npm.cmd run backup:extract -- "D:\HishobBackups\ARCHIVE.hbk" "D:\Private\HishobRestore" "E:\Hishob.hishob-key"
```

Extraction authenticates the archive and writes plaintext `users.bson` and
`transctions.bson`. To test restoration, create a separate empty recovery
database and account using the administrator in mongosh.

```javascript
use hishobRecovery
db.createUser({user:"recovery", pwd:passwordPrompt(), roles:[{role:"readWrite",db:"hishobRecovery"}]})
```

Use MongoDB Database Tools in PowerShell. Enter the recovery account password
when prompted. Never use the production database for a restore test.

```powershell
mongorestore --host 127.0.0.1 --username recovery --authenticationDatabase hishobRecovery --db hishobRecovery --collection users "D:\Private\HishobRestore\users.bson"
mongorestore --host 127.0.0.1 --username recovery --authenticationDatabase hishobRecovery --db hishobRecovery --collection transctions "D:\Private\HishobRestore\transctions.bson"
```

Verify document counts and sample records before planning any replacement.
Remove plaintext recovery copies when finished. Use Windows drive encryption
to protect MongoDB data files at rest. The app does not change BitLocker.
