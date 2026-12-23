# Prepara o banco da nuvem de homologação (Fatia 4.2, passo 5 do docs/guia-da-nuvem.md):
#   1. roda os testes do banco (pgTAP) na nuvem, entrando como o postgres;
#   2. carrega países, cidades e lugares de JF;
#   3. carrega as cidades do mundo, para o "Já estive" (Fatia 6).
#
# Como rodar (no PowerShell, na raiz do repositório, com o Docker aberto):
#   powershell -ExecutionPolicy Bypass -File pipelines\preparar-nuvem.ps1
#
# Com a nuvem já carregada, use -SoCidadesDoMundo: roda os testes e só o passo 3. Os contornos do
# passo 2 são pesados, e enviá-los de novo passaria do limite de 500 MB do plano grátis.
#   powershell -ExecutionPolicy Bypass -File pipelines\preparar-nuvem.ps1 -SoCidadesDoMundo
#
# Atualização mensal (Fatia 10): -Atualizar com a release leva a base de lugares para ela, sem testes
# e sem Docker. -Simular só mostra o que faria; -Completo compara o snapshot inteiro (para pular releases).
#   powershell -ExecutionPolicy Bypass -File pipelines\preparar-nuvem.ps1 -Atualizar 2026-11-18.0 -Simular
#
# Se o PowerShell não acha o "python" (aviso da Microsoft Store), passe o caminho dele em -Python.
#
# A senha do banco é digitada aqui, escondida. Ela vai só na variável PGPASSWORD deste processo,
# que a CLI do Supabase e o DuckDB leem: fica fora do endereço do banco e da linha de comando, não
# é salva em arquivo nenhum e é apagada no fim. A conexão exige criptografia (sslmode=require).
# Por garantia, tudo o que o script imprime passa por um filtro que troca a senha por ****.

param([switch]$SoCidadesDoMundo, [string]$Atualizar, [switch]$Simular, [switch]$Completo, [string]$Python = "python")

$projeto = "jawfgzqqxoyrpyqtpfow"
$servidor = "aws-1-sa-east-1.pooler.supabase.com"
$raiz = Split-Path -Parent $PSScriptRoot
$pipelines = Join-Path $raiz "pipelines\overture"
$script:segredos = @()

function Write-Etapa($texto) {
    Write-Host ""
    Write-Host "=== $texto ===" -ForegroundColor Cyan
}

# Roda um comando e imprime a saída sem a senha. Devolve true se o comando terminou sem erro.
function Invoke-SemSenha([scriptblock]$comando) {
    & $comando 2>&1 | ForEach-Object {
        $linha = "$_"
        foreach ($segredo in $script:segredos) { $linha = $linha.Replace($segredo, "****") }
        Write-Host $linha
    }
    return ($LASTEXITCODE -eq 0)
}

# Acentos certos na saída do Python e da CLI.
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$env:PYTHONIOENCODING = "utf-8"

# O Docker roda os testes do banco. A CLI do Supabase às vezes não o acha sem esta pasta no PATH.
# A atualização mensal não roda testes, então dispensa o Docker.
if (-not $Atualizar) {
    $env:Path = "C:\Program Files\Docker\Docker\resources\bin;" + $env:Path
    docker info *> $null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "O Docker não está aberto. Abra o Docker Desktop, espere ele ficar pronto e rode de novo." -ForegroundColor Yellow
        exit 1
    }
}

# Os pacotes dos pipelines são instalados antes de a senha existir neste processo.
Write-Etapa "Preparando os pacotes do Python"
Set-Location $pipelines
& $Python -m pip install -q -r requirements.txt
if ($LASTEXITCODE -ne 0) {
    Write-Host "Não consegui instalar os pacotes do Python. Nada foi feito na nuvem." -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "Senha do banco da nuvem (lugora-homologacao)."
Write-Host "Não lembra? No painel do Supabase: botão Connect > Reset database password."
$senhaSegura = Read-Host "Digite a senha (ela não aparece enquanto você digita)" -AsSecureString
$ponteiro = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($senhaSegura)
$senha = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ponteiro)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ponteiro)
if (-not $senha) {
    Write-Host "Senha vazia. Nada foi feito." -ForegroundColor Yellow
    exit 1
}

$testes = $false
$divisoes = $false
$lugares = $false
$mundo = $false
$atualizacao = $false
try {
    $script:segredos = @($senha, [Uri]::EscapeDataString($senha)) | Select-Object -Unique
    $env:PGPASSWORD = $senha
    $env:LUGORA_DB_URL = "postgresql://postgres.${projeto}@${servidor}:5432/postgres?sslmode=require"

    if ($Atualizar) {
        Write-Etapa "Atualização da base de lugares para a release $Atualizar"
        $argumentos = @("atualizar_lugares.py", "--release", $Atualizar)
        if ($Simular) { $argumentos += "--simular" }
        if ($Completo) { $argumentos += "--completo" }
        $atualizacao = Invoke-SemSenha { & $Python @argumentos }
        Write-Etapa "Resumo (mande estas linhas e as de cima para o Claude)"
        Write-Host "Atualização $($Atualizar): $(if ($atualizacao) { 'ok' } else { 'FALHOU' })$(if ($Simular) { ' (simulação, nada gravado)' })"
        exit $(if ($atualizacao) { 0 } else { 1 })
    }

    Set-Location $raiz
    Write-Etapa "1. Testes do banco na nuvem (cada teste desfaz o que fez)"
    $testes = Invoke-SemSenha { npx supabase test db --remote="$env:LUGORA_DB_URL" --yes }

    Set-Location $pipelines
    if (-not $SoCidadesDoMundo) {
        Write-Etapa "2. Países e cidades do Brasil"
        $divisoes = Invoke-SemSenha { & $Python importar_divisoes.py }

        if ($divisoes) {
            Write-Etapa "3. Lugares de Juiz de Fora"
            $lugares = Invoke-SemSenha { & $Python importar_lugares.py }
        }
    }

    if ($SoCidadesDoMundo -or $divisoes) {
        Write-Etapa "Cidades do mundo"
        $mundo = Invoke-SemSenha { & $Python importar_cidades_mundo.py }
    }
}
finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:LUGORA_DB_URL -ErrorAction SilentlyContinue
    $senha = $null
    $script:segredos = @()
    Set-Location $raiz
}

function Format-Resultado($ok) { if ($ok) { "ok" } else { "FALHOU" } }
Write-Etapa "Resumo (mande estas linhas para o Claude)"
Write-Host "Testes do banco:   $(Format-Resultado $testes)"
if (-not $SoCidadesDoMundo) {
    Write-Host "Países e cidades:  $(Format-Resultado $divisoes)"
    if ($divisoes) {
        Write-Host "Lugares de JF:     $(Format-Resultado $lugares)"
    } else {
        Write-Host "Lugares de JF:     não rodou (precisa das cidades)"
    }
}
if ($SoCidadesDoMundo -or $divisoes) {
    Write-Host "Cidades do mundo:  $(Format-Resultado $mundo)"
} else {
    Write-Host "Cidades do mundo:  não rodou (precisa dos países)"
}
