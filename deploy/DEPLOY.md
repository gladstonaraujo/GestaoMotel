# Como colocar o sistema no computador do cliente (Linux/Ubuntu, via SSH)

## Antes de ir

- [ ] Ubuntu ou Debian no computador escolhido (o "servidor" da unidade —
      fica ligado o dia todo)
- [ ] Acesso SSH com um usuário que tenha `sudo`
- [ ] Internet no computador durante a instalação (só nessa hora — depois o
      sistema roda sem internet, é tudo local)

## Passo a passo

1. Copie o projeto pro computador do cliente. Do seu computador, com o zip
   já em mãos (`GestaoMotel.zip` na raiz do projeto):
   ```bash
   scp GestaoMotel.zip usuario@IP-DO-CLIENTE:~/
   ssh usuario@IP-DO-CLIENTE
   ```
   Já dentro do SSH:
   ```bash
   sudo apt-get update && sudo apt-get install -y unzip   # se ainda não tiver
   unzip GestaoMotel.zip -d GestaoMotel
   cd GestaoMotel
   ```

2. Rode o instalador:
   ```bash
   sudo bash deploy/instalar.sh
   ```
   Isso vai (sozinho, sem precisar responder nada):
   - Instalar Node.js e PostgreSQL, se ainda não tiverem
   - Criar o banco de dados e as tabelas
   - Gerar as senhas de segurança (arquivo `.env`)
   - Instalar as dependências do sistema
   - Registrar o sistema como serviço do **systemd** (liga sozinho com a
     máquina e reinicia sozinho se travar)
   - Liberar a porta 3001 no firewall (`ufw`), se estiver ativo

   Leva uns 5-10 minutos, a maior parte é o download do Node/Postgres.

3. No final, o script mostra dois endereços:
   - `http://localhost:3001` — funciona só nesse computador
   - `http://<IP-da-máquina>:3001` — é esse que os outros
     computadores/tablets da rede vão usar

4. No navegador desse computador (ou pelo próprio terminal com `curl
   http://localhost:3001/api/saude`), confirme que responde. Se tiver um
   navegador disponível ali, abra `http://localhost:3001` e entre com
   `diretor` / `123`.

5. **Troque a senha do diretor imediatamente** (aba Usuários > editar o
   próprio usuário).

6. Em outro computador/tablet **da mesma rede** (Wi-Fi ou cabo), abra o
   navegador em `http://<IP-da-máquina>:3001` e confirme que também funciona.

## Depois de instalado

- **Deixe o IP fixo no roteador** (reserva de DHCP) — senão esse IP pode
  mudar depois de uma queda de energia ou reinício do roteador, e os
  atalhos salvos nos outros dispositivos param de funcionar.

- **Configure o backup diário** — sem isso, um problema no disco derruba
  todo o histórico financeiro:
  ```bash
  crontab -e
  ```
  Adicione a linha (ajustando o caminho pra onde você extraiu o projeto):
  ```
  0 3 * * * /usr/bin/bash /home/usuario/GestaoMotel/deploy/backup.sh
  ```
  Teste rodando `bash deploy/backup.sh` manualmente uma vez, pra confirmar
  que gera o arquivo em `deploy/backups/`.

  Se esquecer, a próxima atualização (`atualizar.sh`) confere o cron, ativa o
  serviço se estiver parado, agenda o backup das 03:00 quando faltar e avisa se
  o último backup diário tiver mais de 1 dia. Isso só gera avisos: nunca
  derruba uma atualização que deu certo.

- **Guarde a senha do banco em local seguro** — está em
  `deploy/.senha-postgres-gerada`. Não precisa decorar, só não apagar o
  arquivo nem deixar ele acessível pra qualquer um (já fica só com
  permissão de leitura do dono, `chmod 600`).

## Se algo der errado

- **Serviço não sobe**: `sudo systemctl status gestaomotel` — se tiver
  parado, veja o motivo com `journalctl -u gestaomotel -n 50`.
- **Não acessa de outro dispositivo**: confirme que os dois estão na mesma
  rede (mesmo Wi-Fi/roteador) e que a porta 3001 está liberada
  (`sudo ufw status`).
- **Esqueceu a senha do diretor**: rode de novo
  `cd backend && node seed.js` — ele recria o login `diretor` com senha
  `123` sem apagar mais nada (usuário atualiza, não duplica).
- **Precisa reiniciar o sistema manualmente**:
  ```bash
  sudo systemctl restart gestaomotel
  ```

## Atualizando o sistema depois (nova versão do código)

### Pelo painel (recomendado)

Dois cliques em `deploy/painel/abrir-painel.cmd` (no seu Windows; precisa do Node.js).
Abre uma página no navegador onde você informa o servidor, a senha do SSH e a pasta do
projeto, e clica em **Publicar no servidor**. A senha também é usada no `sudo` (há um
campo à parte se for diferente) e não é salva. O botão **Verificar servidor** mostra a
versão instalada, se o serviço está rodando e quais migrações vão ser aplicadas.
Desmarcando **Gerar o build agora**, aparecem os campos **Dist do backend** (pasta com o
`server.js`) e **Dist do frontend** (pasta com o `index.html`), para enviar um build já pronto.

O backup do banco é sempre feito no servidor (`deploy/backups/`). Com **Guardar uma cópia
neste computador** marcado, o painel baixa esse arquivo no fim da publicação para a pasta
escolhida (padrão: `Documentos\GestaoMotel-backups`). Se a atualização falhar depois do
backup, a cópia é baixada mesmo assim.

Com **Registrar a publicação no CHANGELOG** marcado, no fim de uma publicação bem-sucedida a
seção `## [Não publicado]` do `CHANGELOG.md` vira `## AAAA-MM-DD` (com `(2)`, `(3)`… se já houver
outra no mesmo dia), uma seção nova vazia é aberta e a mudança vira um commit. Com **Enviar esse
commit para o GitHub**, o painel também faz o `git push`; se o push falhar, a publicação continua
valendo e basta rodar `git push` depois.

Na primeira conexão o painel guarda a impressão digital do servidor em
`deploy/painel/.hosts-conhecidos.json`; se ela mudar, ele se recusa a conectar.

### Pelo terminal

Do seu computador (Windows, PowerShell 7), na raiz do projeto, com tudo commitado:

```powershell
.\deploy\atualizar-servidor.ps1
```

Ele roda os testes e o build, monta um pacote, envia por `scp` e roda
`deploy/atualizar.sh` no servidor, que:

1. Faz backup do banco em `deploy/backups/gestao_motel_antes-atualizacao_*.backup`
2. Aplica as migrações de `database/migracoes/` que ainda não rodaram
   (controle na tabela `migracoes_aplicadas`). Se uma falhar, para antes de
   mexer nos arquivos
3. Guarda a versão atual em `deploy/versoes-anteriores/` (as 3 últimas)
4. Copia os arquivos novos — não mexe em `backend/.env`, `backend/uploads`,
   `backend/node_modules`, backups nem `deploy/.senha-postgres-gerada`
5. Roda `npm install --omit=dev` se o `package-lock.json` mudou
6. Reinicia o serviço e confere `/api/saude`; se não responder, volta os
   arquivos da versão anterior sozinho (as migrações não são desfeitas)

Opções: `-Servidor` (padrão `anderson@38.246.78.129`), `-Porta` (4123),
`-Pasta` (`/home/anderson/GestaoMotel`), `-PularTestes`, `-PermitirAlteracoes`
(publica com alterações sem commit) e `-Sim` (não pede confirmação).
Se o PowerShell bloquear o script: `pwsh -ExecutionPolicy Bypass -File deploy\atualizar-servidor.ps1`.

Com chave SSH para o usuário do servidor, só a senha do `sudo` (para
reiniciar o serviço) é pedida. Sem chave, a senha do SSH é pedida duas vezes.

**Migrações novas** vão em `database/migracoes/AAAA-MM-DD-descricao.sql`
(rodam em ordem de nome) e devem poder rodar mais de uma vez
(`IF NOT EXISTS`, `ON CONFLICT DO NOTHING` etc.). Coloque a mesma mudança no
`schema.sql`, para instalações novas.
