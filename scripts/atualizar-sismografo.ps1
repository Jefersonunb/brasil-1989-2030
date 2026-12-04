# Este script foi substituído por atualizar-siec.ps1 (a aplicação agora se chama SIEC).
# Ao rodar, ele baixa o script novo para a pasta C:\SIEC e o executa; o novo migra contêiner, volume e tarefa agendada.
New-Item -ItemType Directory -Force -Path 'C:\SIEC' | Out-Null
Invoke-WebRequest 'https://raw.githubusercontent.com/Jefersonunb/brasil-1989-2030/main/scripts/atualizar-siec.ps1' -OutFile 'C:\SIEC\atualizar-siec.ps1' -UseBasicParsing
if (Test-Path (Join-Path $PSScriptRoot 'sismografo.env')) { if (-not (Test-Path 'C:\SIEC\siec.env')) { Copy-Item (Join-Path $PSScriptRoot 'sismografo.env') 'C:\SIEC\siec.env' } }
powershell -NoProfile -ExecutionPolicy Bypass -File 'C:\SIEC\atualizar-siec.ps1'
