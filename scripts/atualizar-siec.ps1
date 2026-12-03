# Mantém o SIEC (Sistema de Inteligência Estratégica da Conjuntura) do Docker Desktop igual ao GitHub.
# Baixa a imagem mais recente publicada pelo GitHub Actions e, se ela mudou, recria o contêiner "siec"
# com a mesma porta, o volume de dados "siec-dados" e as variáveis de siec.env.
# Na primeira execução migra a instalação antiga (Sismógrafo): copia sismografo.env para siec.env,
# copia o histórico do volume "sismografo-dados" para "siec-dados", remove o contêiner "brasil-1989-2030"
# e troca a tarefa agendada "Sismografo - atualizar" por "SIEC - atualizar". O volume antigo é mantido.
# Uso manual:   powershell -ExecutionPolicy Bypass -File .\atualizar-siec.ps1
param(
  [string]$Nome = 'siec',
  [int]$Porta = 18090,
  [string]$Imagem = 'ghcr.io/jefersonunb/brasil-1989-2030:latest',
  [string]$Volume = 'siec-dados',
  [string]$EnvFile = (Join-Path $PSScriptRoot 'siec.env')
)
$ErrorActionPreference = 'Continue'
$log = Join-Path $PSScriptRoot 'atualizar-siec.log'
function Registrar($msg) { $linha = "$(Get-Date -Format s)  $msg"; Write-Output $linha; Add-Content -Path $log -Value $linha }

# configuração: aproveita o sismografo.env da instalação antiga
if (-not (Test-Path $EnvFile)) {
  foreach ($c in @((Join-Path $PSScriptRoot 'sismografo.env'), 'C:\Sismografo\sismografo.env')) {
    if (Test-Path $c) { Copy-Item $c $EnvFile; Registrar "Configuração copiada de $c para $EnvFile"; break }
  }
}

docker info *> $null
if ($LASTEXITCODE -ne 0) { Registrar 'Docker Desktop não está em execução; nada a fazer.'; exit 0 }

docker pull $Imagem *> $null
if ($LASTEXITCODE -ne 0) { Registrar 'Não foi possível baixar a imagem (sem internet?).'; exit 1 }

# histórico: copia o volume antigo para o novo uma única vez
$temNovo = "$(docker volume ls -q --filter "name=^$Volume$")".Trim()
if (-not $temNovo) {
  docker volume create $Volume *> $null
  $temVelho = "$(docker volume ls -q --filter 'name=^sismografo-dados$')".Trim()
  if ($temVelho) {
    docker run --rm --user 0 --entrypoint cp -v sismografo-dados:/de -v "$($Volume):/para" $Imagem -a /de/. /para/ *> $null
    if ($LASTEXITCODE -eq 0) { Registrar "Histórico copiado do volume sismografo-dados para $Volume (o antigo foi mantido)." }
    else { Registrar 'Aviso: não foi possível copiar o histórico antigo; o SIEC começa a coletar do zero.' }
  }
}

# contêiner antigo (nome anterior) sai para liberar a porta
$velho = "$(docker ps -a -q --filter 'name=^brasil-1989-2030$')".Trim()
if ($velho -and $Nome -ne 'brasil-1989-2030') { docker rm -f brasil-1989-2030 *> $null; Registrar 'Contêiner antigo brasil-1989-2030 removido.' }

$nova = "$(docker image inspect $Imagem --format '{{.Id}}')".Trim()
$atual = "$(docker inspect $Nome --format '{{.Image}}' 2> $null)".Trim()
if ($atual -and $atual -eq $nova) { Registrar 'Já está na versão mais recente.' }
else {
  docker rm -f $Nome *> $null
  $parametros = @('run', '-d', '--name', $Nome, '-p', "$($Porta):8080", '-v', "$($Volume):/app/dados-monitor", '--restart', 'unless-stopped')
  if (Test-Path $EnvFile) { $parametros += @('--env-file', $EnvFile) }
  $parametros += $Imagem
  docker @parametros *> $null
  if ($LASTEXITCODE -ne 0) { Registrar 'Falha ao iniciar o contêiner novo.'; exit 1 }
  docker image prune -f *> $null
  $rotulos = docker inspect $Nome --format '{{json .Config.Labels}}' | ConvertFrom-Json
  $versao = "$($rotulos.'org.opencontainers.image.revision')"
  if ($versao.Length -gt 7) { $versao = $versao.Substring(0, 7) }
  Registrar "SIEC atualizado para a versão $versao em http://localhost:$Porta"
}

# tarefa agendada: "SIEC - atualizar" aponta para este script; a antiga é removida
schtasks /Query /TN 'SIEC - atualizar' *> $null
if ($LASTEXITCODE -ne 0) {
  # sem aspas internas: o PowerShell 5 as remove ao chamar programas externos (use uma pasta sem espaços, como C:\SIEC)
  $cmd = "powershell -NoProfile -ExecutionPolicy Bypass -File $PSCommandPath"
  schtasks /Create /TN 'SIEC - atualizar' /SC MINUTE /MO 15 /TR $cmd /F *> $null
  if ($LASTEXITCODE -eq 0) { Registrar 'Tarefa agendada "SIEC - atualizar" criada (a cada 15 minutos).' }
}
schtasks /Query /TN 'Sismografo - atualizar' *> $null
if ($LASTEXITCODE -eq 0) { schtasks /Delete /TN 'Sismografo - atualizar' /F *> $null; Registrar 'Tarefa antiga "Sismografo - atualizar" removida.' }
