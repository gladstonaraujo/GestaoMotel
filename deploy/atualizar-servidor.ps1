<#
.SYNOPSIS
  Atalho: abre o painel de publicação (deploy\painel).

.DESCRIPTION
  A publicação é feita só pelo painel, que gera o build, envia o pacote, roda
  deploy/atualizar.sh no servidor e registra a publicação no CHANGELOG.
  Este arquivo existe apenas para quem ainda roda o antigo
  .\deploy\atualizar-servidor.ps1: ele abre o painel e não publica nada sozinho.
#>
$painel = Join-Path $PSScriptRoot 'painel\abrir-painel.cmd'
Write-Host 'A publicação agora é feita pelo painel. Abrindo...' -ForegroundColor Cyan
& $painel
