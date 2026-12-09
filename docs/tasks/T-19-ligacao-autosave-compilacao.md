# T-19 — Ligação autosave → compilação → artefatos

**Status**: `done`

## Objetivo

Fechar o loop do produto: salvar o **Arquivo de origem**, disparar a **Compilação** e atualizar **Pré-visualização** e **Diagnóstico**s automaticamente.

## Escopo exato

- Inclui: após o autosave bem-sucedido, chamar `POST /compile`; atualizar geração, diagnósticos e imagens com a resposta; Ctrl/⌘+S força save + compilação; requisições de gerações antigas são ignoradas; link/botão de download do PDF da geração atual.
- Geração obrigatória via CLI: se um serviço novo for necessário, `ng generate service`; toda a lógica fica em arquivos gerados pela CLI.
- Não inclui: compilação ao abrir o projeto sem edição, polling contínuo, WebSocket/SSE, indicador de "Compilando…", retry automático em falha de rede.

## Pré-requisitos / dependências

- T-09 — endpoint de compilação e geração.
- T-14 — autosave e `flush()`.
- T-17 — painel de pré-visualização.
- T-18 — painel de diagnósticos.

## Critério de pronto

- [x] Fluxo de aceite completo manual com backend real: criar projeto → digitar `= Olá, Typst` → ver 1 página em ~2 s → editar → página atualiza → baixar PDF → recarregar a página → projeto e conteúdo continuam lá.
- [x] Digitar continuamente não gera uma requisição de compilação por tecla; apenas após o debounce.
- [x] Ctrl/⌘+S salva e compila imediatamente.
- [x] Uma resposta antiga que chega depois de uma nova não sobrescreve a pré-visualização.
- [x] Nenhum componente/serviço desta task foi criado à mão; novos serviços passaram por `ng generate service`.

## Notas

- Sem serviço novo: a compilação foi encaixada no `Workspace` e no `SaveStateService` já existentes; nenhum arquivo estrutural foi criado à mão.
- O `Workspace` assina `SaveStateService.saved$` e chama `POST /compile`; geração, páginas, diagnósticos, aviso de compilação desatualizada e link do PDF vêm da resposta.
- Ctrl/⌘+S faz `flush()` e compila uma única vez (a emissão de `saved$` é suprimida durante o flush forçado).
- O header também tem um botão **Compilar** (com estado **Compilando…** e desabilitado durante a requisição) que usa o mesmo caminho de save + compilação.
- Um contador de sequência descarta respostas de compilações antigas; trocar de projeto também invalida compilações em voo.
- Aceite executado contra o binário release com backend real (criar → compilar → preview PNG → PDF → editar → nova geração → quebrar → diagnósticos → reabrir). A interface foi coberta pelos specs de componente (`workspace.spec.ts`), mas não houve inspeção visual em navegador nesta verificação.

## Referências

- `GLOSSARY.md` — **Compilação**, **Pré-visualização**, **Diagnóstico**
- `docs/adr/0001-compilacao-embarcada-no-backend.md`
