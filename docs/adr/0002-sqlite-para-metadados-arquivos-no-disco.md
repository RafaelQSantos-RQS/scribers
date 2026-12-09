# SQLite para metadados, arquivos no disco

Um **Projeto** contém textos e imagens que precisam ser editados, renomeados e excluídos com frequência. Decidimos guardar no SQLite apenas a identidade e os metadados do projeto; o conteúdo vive como arquivos reais em `data/projects/<id>/`, e a listagem deriva do disco. Isso mantém a edição simples e permite inspecionar ou editar os arquivos com ferramentas externas.

_Considered Options_: guardar tudo no SQLite como BLOBs — rejeitado porque transformaria cada salvamento em transação e esconderia os arquivos do sistema de arquivos.
