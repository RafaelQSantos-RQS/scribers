# ScribeRS

ScribeRS é um editor de documentos técnicos escritos em Typst. Este glossário fixa a linguagem do produto: as palavras aqui têm sentido específico e devem ser usadas consistentemente.

## Language

**Projeto**:
Um conjunto de **Arquivos de origem** que compõem um único **Documento**. É a unidade que se cria, abre e apaga.
_Avoid_: workspace, pasta, caderno

**Arquivo de origem**:
Um arquivo que pertence a um **Projeto** e é usado pela **Compilação**, contendo texto Typst ou uma imagem.
_Avoid_: fonte, documento, arquivo final

**Arquivo principal**:
O **Arquivo de origem** pelo qual uma **Compilação** começa; cada **Projeto** tem exatamente um.
_Avoid_: entrypoint, arquivo raiz, índice

**Compilação**:
O processo que transforma os **Arquivos de origem** de um **Projeto** em um **Documento** e produz **Diagnóstico**s.
_Avoid_: build, renderização, exportação

**Documento**:
O resultado paginado de uma **Compilação**, passível de download em PDF.
_Avoid_: PDF, saída, artefato

**Diagnóstico**:
Um erro ou aviso de uma **Compilação**, localizado em um **Arquivo de origem** por posição no texto.
_Avoid_: erro, aviso (como sinônimos genéricos)

**Pré-visualização**:
As páginas do **Documento** exibidas ao lado do editor após uma **Compilação**.
_Avoid_: preview, visualizador, canvas
