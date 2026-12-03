# Mantém o Sismógrafo do Docker Desktop igual ao GitHub.
# Baixa a imagem mais recente publicada pelo GitHub Actions e, se ela mudou, recria o contêiner
# com o mesmo nome, a mesma porta, o mesmo volume de dados e as variáveis de sismografo.env.
# Uso manual:   powershell -ExecutionPolicy Bypass -File .\atualizar-sismografo.ps1
# Automático:   veja "Trabalhar só no contêiner" no README.
param(
  [string]$Nome = 'brasil-1989-2030',
  [int]$Porta = 18090,
  [string]$Imagem = 'ghcr.io/jefersonunb/brasil-1989-2030:latest',
  [string]$EnvFile = (Join-Path $PSScriptRoot 'sismografo.env')
)
$ErrorActionPreference = 'Continue'
$log = Join-Path $PSScriptRoot 'atualizar-sismografo.log'
function Registrar($msg) { $linha = "$(Get-Date -Format s)  $msg"; Write-Output $linha; Add-Content -Path $log -Value $linha }

docker info *> $null
if ($LASTEXITCODE -ne 0) { Registrar 'Docker Desktop não está em execução; nada a fazer.'; exit 0 }

docker pull $Imagem *> $null
if ($LASTEXITCODE -ne 0) { Registrar 'Não foi possível baixar a imagem (sem internet?).'; exit 1 }
$nova = "$(docker image inspect $Imagem --format '{{.Id}}')".Trim()
$atual = "$(docker inspect $Nome --format '{{.Image}}' 2> $null)".Trim()
if ($atual -and $atual -eq $nova) { Registrar 'Já está na versão mais recente.'; exit 0 }

docker rm -f $Nome *> $null
$parametros = @('run', '-d', '--name', $Nome, '-p', "$($Porta):8080", '-v', 'sismografo-dados:/app/dados-monitor', '--restart', 'unless-stopped')
if (Test-Path $EnvFile) { $parametros += @('--env-file', $EnvFile) }
$parametros += $Imagem
docker @parametros *> $null
if ($LASTEXITCODE -ne 0) { Registrar 'Falha ao iniciar o contêiner novo.'; exit 1 }
docker image prune -f *> $null
# lê a etiqueta com o commit sem aspas no modelo (o PowerShell 5 remove aspas passadas a programas externos)
$rotulos = docker inspect $Nome --format '{{json .Config.Labels}}' | ConvertFrom-Json
$versao = "$($rotulos.'org.opencontainers.image.revision')"
if ($versao.Length -gt 7) { $versao = $versao.Substring(0, 7) }
Registrar "Atualizado para a versão $versao em http://localhost:$Porta"
