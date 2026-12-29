$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'MarahbeBik\MS3'
[IO.Directory]::CreateDirectory($dir) | Out-Null
$file = Join-Path $dir 'integrations.properties'
function Read-PrivateValue([string]$label) {
    $value = Read-Host $label -AsSecureString
    $plain = [Net.NetworkCredential]::new('', $value).Password.Trim()
    if ($plain -notmatch '^[A-Za-z0-9_-]+$') { throw "Valeur incorrecte pour $label" }
    return $plain
}
$groq = Read-PrivateValue 'Groq API key'
$cloud = Read-PrivateValue 'Cloudinary Cloud name'
$key = Read-PrivateValue 'Cloudinary API key'
$secret = Read-PrivateValue 'Cloudinary API secret'
if (!$groq.StartsWith('gsk_') -or $key -notmatch '^\d+$') { throw 'Verifier les champs Groq et Cloudinary.' }
if (!(Test-Path -LiteralPath $file)) { New-Item -ItemType File -Path $file | Out-Null }
$acl = New-Object System.Security.AccessControl.FileSecurity
$acl.SetAccessRuleProtection($true,$false)
$acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.WindowsIdentity]::GetCurrent().User,'FullControl','Allow'))
Set-Acl -LiteralPath $file -AclObject $acl
[IO.File]::WriteAllLines($file, [string[]]@("groq.api.key=$groq","cloudinary.cloud.name=$cloud","cloudinary.api.key=$key","cloudinary.api.secret=$secret"), [Text.UTF8Encoding]::new($false))
Write-Host 'Configuration locale enregistree. Redemarrer Prestations.'
