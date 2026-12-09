# Sem autenticação, apenas localhost

O MVP é para uso individual numa única máquina. Decidimos escutar somente em `127.0.0.1`, sem login, contas, permissões ou acesso pela rede. Isso elimina toda a superfície de segurança e o estado de sessão nesta versão.

_Consequences_: expor o servidor em outra interface sem antes adicionar autenticação daria acesso a todos os projetos locais.
