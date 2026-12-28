# Verification locale en lecture seule. Aucune connexion utilisateur necessaire.
[CmdletBinding()]
param(
    [ValidateRange(1,65535)]
    [int]$PortMySQL = $(if ($env:MS3_MYSQL_PORT) { [int]$env:MS3_MYSQL_PORT } else { 3307 }),
    [ValidateRange(1,65535)]
    [int]$PortHebergement = 3306
)
$ErrorActionPreference = 'Stop'
function Test-EcouteLocale {
    param([int]$Port)
    $tcp = New-Object Net.Sockets.TcpClient
    try {
        $test = $tcp.BeginConnect('127.0.0.1',$Port,$null,$null)
        if (!$test.AsyncWaitHandle.WaitOne(450)) { return $false }
        $tcp.EndConnect($test)
        return $true
    } catch { return $false } finally { $tcp.Dispose() }
}
function Get-ReponseLocale {
    param([string]$Adresse)
    $accept = if ($Adresse.EndsWith('/eureka/apps')) { 'application/xml' } else { '*/*' }
    $reponse = Invoke-WebRequest -UseBasicParsing -Uri $Adresse -TimeoutSec 6 -MaximumRedirection 0 -Headers @{Accept=$accept}
    if ($reponse.Content -is [byte[]]) { return [Text.Encoding]::UTF8.GetString($reponse.Content) }
    return $reponse.Content
}

$services = [ordered]@{
    'XAMPP - Hebergement et Avis'=$PortHebergement
    'MySQL - Prestations'=$PortMySQL
    'PostgreSQL - Reservations'=5432
    'RabbitMQ'=5672
    'Keycloak'=8099
    'Eureka'=8761
    'Hebergement'=8082
    'Reservation'=8084
    'Prestations'=8083
    'Avis'=8085
    'Gateway'=8089
    'Angular'=4200
}
$manquants = 0
foreach ($service in $services.GetEnumerator()) {
    $port = $service.Value
    $etat = 'OK'
    try {
        # Angular peut ecouter uniquement sur ::1. Le test HTTP de localhost suffit.
        if ($port -ne 4200 -and !(Test-EcouteLocale $port)) { throw 'arrete ou port inaccessible' }
        if ($service.Key -eq 'MySQL - Prestations') {
            $tcp = [Net.Sockets.TcpClient]::new('127.0.0.1',$PortMySQL)
            try {
                $tcp.ReceiveTimeout = 2500
                $lecteur = [IO.BinaryReader]::new($tcp.GetStream())
                $entete = $lecteur.ReadBytes(5)
                if ($entete.Length -ne 5 -or $entete[4] -ne 10) { throw 'protocole MySQL absent' }
                $version=''
                while ($version.Length -lt 100 -and ($octet = $lecteur.ReadByte()) -ne 0) { $version += [char]$octet }
                if ($version -match 'MariaDB' -or $version -notmatch '^\d+\.\d+') { throw "serveur MySQL attendu sur $PortMySQL" }
                $etat = "OK version $version"
            } finally { $tcp.Dispose() }
        }
        if ($port -eq 8099) {
            $realm = Get-ReponseLocale 'http://localhost:8099/realms/MarhbaBiik/.well-known/openid-configuration' | ConvertFrom-Json
            if ($realm.issuer -ne 'http://localhost:8099/realms/MarhbaBiik') { throw 'realm MarhbaBiik a verifier' }
        }
        if ($port -eq 8083) {
            $doc = Get-ReponseLocale 'http://localhost:8083/v3/api-docs'
            if ($doc -notmatch '/mes-sejours' -or $doc -notmatch '/options-modification') { throw 'ancienne version de Prestations' }
            $sante = Get-ReponseLocale 'http://localhost:8083/actuator/health' | ConvertFrom-Json
            if ($sante.status -ne 'UP' -or $sante.components.db.status -ne 'UP') { throw 'verifier MySQL, RabbitMQ et Eureka' }
        }
        if ($port -eq 8761) {
            [xml]$registre = Get-ReponseLocale 'http://localhost:8761/eureka/apps'
            $actifs = @($registre.applications.application | Where-Object { $_.instance.status -contains 'UP' } | ForEach-Object { $_.name })
            $attente = @('MS1-HEBERGEMENT','MS2-RESERVATION','PRESTATIONS','GATEWAY') | Where-Object { $_ -notin $actifs }
            if ($attente) { throw ('en attente de ' + ($attente -join ', ')) }
        }
        if ($port -eq 8089) {
            $doc = Get-ReponseLocale 'http://localhost:8089/ms3/v3/api-docs'
            if ($doc -notmatch '/options-modification') { throw 'route de Prestations a verifier' }
        }
        if ($port -eq 4200) {
            if ((Get-ReponseLocale 'http://localhost:4200/prestations') -notmatch '<app-root') { throw 'application Angular introuvable' }
        }
    } catch {
        $manquants++
        $etat = if ($_.Exception -is [Net.WebException]) { 'service en attente, verifier les journaux' } else { $_.Exception.Message }
    }
    '{0,-31} {1,5}  {2}' -f $service.Key,$port,$etat
}
if ($manquants) { Write-Host "Controles a revoir : $manquants. Relancer apres le demarrage." }
else { Write-Host 'Services prets. Ouvrir http://localhost:4200/prestations' }
