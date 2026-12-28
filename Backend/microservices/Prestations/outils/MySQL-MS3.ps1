# Windows PowerShell 5.1 ou PowerShell 7. MySQL local pour le module Prestations.
[CmdletBinding()]
param([ValidateSet('Demarrer','Etat','Arreter')][string]$Action = 'Demarrer')
$ErrorActionPreference = 'Stop'
$version = '8.4.13.1'
$nom = "mysql-$version-winx64"
$empreinte = 'B96B13299BD0E74DEAF543AE77D7AEA5DAC57BFAE24AE30902D8899912A43382'
$base = Join-Path $env:LOCALAPPDATA 'MarahbeBik\MS3'
$installation = Join-Path $base $nom
$serveur = Join-Path $installation 'bin\mysqld.exe'
$client = Join-Path $installation 'bin\mysql.exe'
$donnees = Join-Path $base 'data'
$journal = Join-Path $base 'mysql.log'
$admin = Join-Path $base 'admin.cnf'
$local = Join-Path $base 'connexion.properties'
$init = Join-Path $base 'provision.sql'
$port = 3307

function Test-PortMS3 {
    $tcp = New-Object Net.Sockets.TcpClient
    try { $tcp.Connect('127.0.0.1',$port); return $true }
    catch { return $false }
    finally { $tcp.Dispose() }
}
function New-SecretMS3 {
    $octets = New-Object byte[] 32
    $alea = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $alea.GetBytes($octets) } finally { $alea.Dispose() }
    return [BitConverter]::ToString($octets).Replace('-','')
}
function Confirm-ServeurMS3 {
    if (!(Test-Path -LiteralPath $admin) -or !(Test-Path -LiteralPath $client)) {
        throw 'Port 3307 occupe. Aucun changement effectue. Verifier le serveur deja installe.'
    }
    $etat = & $client "--defaults-file=$admin" --batch --raw --skip-column-names --connect-timeout=3 -e 'SELECT VERSION(), @@port, @@datadir' 2>$null
    if ($LASTEXITCODE -ne 0 -or !$etat) { throw 'Impossible de confirmer cette instance MySQL. Voir le journal local.' }
    $infos = $etat -split "\t"
    if ($infos[0] -notlike '8.4.*' -or $infos[0] -like '*MariaDB*' -or $infos[1] -ne '3307' -or
        $infos[2].TrimEnd('\','/') -ne $donnees) { throw 'Instance MySQL inattendue sur le port 3307.' }
    if ((Test-Path -LiteralPath $init) -and ((Get-Item -LiteralPath $init).Length -gt 0)) {
        $verif = & $client "--defaults-file=$admin" --batch --skip-column-names -e "SELECT COUNT(*) FROM mysql.user WHERE user='prestations_app' AND host='127.0.0.1'" prestations_db
        if ($LASTEXITCODE -ne 0 -or $verif -ne '1') { throw 'Creation du compte MS3 incomplete.' }
        [IO.File]::WriteAllText($init,'')
    }
    Write-Host "MySQL $($infos[0]) sur 127.0.0.1:$port - prestations_db"
}

if (Test-PortMS3) {
    Confirm-ServeurMS3
    if ($Action -eq 'Arreter') {
        & (Join-Path $installation 'bin\mysqladmin.exe') "--defaults-file=$admin" shutdown
        if ($LASTEXITCODE -ne 0) { throw 'Arret MySQL impossible.' }
        Write-Host 'MySQL MS3 arrete.'
    }
    return
}
if ($Action -ne 'Demarrer') { Write-Host 'MySQL MS3 est arrete.'; return }

if (!(Test-Path -LiteralPath $base)) {
    [IO.Directory]::CreateDirectory($base) | Out-Null
    $acl = Get-Acl -LiteralPath $base
    $acl.SetAccessRuleProtection($true,$false)
    $utilisateur = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $regle = New-Object Security.AccessControl.FileSystemAccessRule($utilisateur,'FullControl','ContainerInherit,ObjectInherit','None','Allow')
    $acl.SetAccessRule($regle)
    Set-Acl -LiteralPath $base -AclObject $acl
}

if (!(Test-Path -LiteralPath $serveur)) {
    $archive = Join-Path $env:TEMP "$nom-marhbams3.zip"
    if (!(Test-Path -LiteralPath $archive) -or (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $empreinte) {
        Write-Host 'Telechargement de MySQL Community Server 8.4 pour Windows...'
        & curl.exe --fail --silent --show-error --location --proto '=https' --max-time 900 --retry 2 -o $archive "https://cdn.mysql.com/Downloads/MySQL-8.4/$nom.zip"
        if ($LASTEXITCODE -ne 0) { throw 'Telechargement MySQL interrompu.' }
    }
    if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $empreinte) { throw 'Archive MySQL non conforme.' }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::ExtractToDirectory($archive,$base)
}

$arguments = @('--no-defaults', "--basedir=`"$installation`"", "--datadir=`"$donnees`"",
    "--log-error=`"$journal`"", '--bind-address=127.0.0.1', "--port=$port", '--mysqlx=OFF',
    '--character-set-server=utf8mb4','--collation-server=utf8mb4_general_ci')
if (!(Test-Path -LiteralPath $donnees)) {
    if ((Test-Path -LiteralPath $admin) -or (Test-Path -LiteralPath $local)) { throw 'Fichiers de connexion existants sans repertoire data. Verifier le dossier MS3.' }
    $secretAdmin = New-SecretMS3
    $secretApp = New-SecretMS3
    $enc = [Text.UTF8Encoding]::new($false)
    [IO.File]::WriteAllLines($admin,[string[]]@('[client]','user=root',"password=$secretAdmin",'host=127.0.0.1','protocol=tcp',"port=$port"),$enc)
    [IO.File]::WriteAllText($local,"ms3.local.password=$secretApp",$enc)
    [IO.File]::WriteAllLines($init,[string[]]@(
        "ALTER USER 'root'@'localhost' IDENTIFIED BY '$secretAdmin';",
        'CREATE DATABASE IF NOT EXISTS prestations_db CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;',
        "CREATE USER IF NOT EXISTS 'prestations_app'@'127.0.0.1' IDENTIFIED BY '$secretApp';",
        "GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,ALTER,INDEX,REFERENCES ON prestations_db.* TO 'prestations_app'@'127.0.0.1';"
    ),$enc)
    Write-Host 'Initialisation de MySQL pour Prestations...'
    $processus = Start-Process -FilePath $serveur -ArgumentList ($arguments + '--initialize') -WindowStyle Hidden -Wait -PassThru
    if ($processus.ExitCode -ne 0) { throw "Initialisation impossible. Voir $journal" }
}
if (!(Test-Path -LiteralPath $admin) -or !(Test-Path -LiteralPath $local)) {
    throw 'Donnees existantes sans fichiers de connexion. Aucun compte modifie.'
}
$premier = (Test-Path -LiteralPath $init) -and ((Get-Item -LiteralPath $init).Length -gt 0)
if ($premier) { $arguments += "--init-file=`"$init`"" }
$mysql = Start-Process -FilePath $serveur -ArgumentList $arguments -WindowStyle Hidden -PassThru
for ($i = 0; $i -lt 90; $i++) {
    Start-Sleep -Seconds 1
    if ($mysql.HasExited) { throw "MySQL n'a pas demarre. Voir $journal" }
    if (Test-PortMS3) {
        Confirm-ServeurMS3
        return
    }
}
throw "Demarrage trop long. Voir $journal"
