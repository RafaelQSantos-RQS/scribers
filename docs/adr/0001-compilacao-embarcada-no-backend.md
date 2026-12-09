# Compilação embarcada no backend Rust

O ScribeRS precisa transformar os arquivos de um **Projeto** em um **Documento** e devolver diagnósticos e páginas ao navegador. Decidimos usar o crate `typst` dentro do backend Axum, e não compilar no navegador via WASM: assim há uma única implementação de compilação, acesso direto aos arquivos e às fontes disponíveis na máquina, sem rede. O custo é exigir o servidor rodando mesmo para uso individual.

_Considered Options_: compilar em WASM no navegador — rejeitado porque exigiria carregar o motor no cliente e replicar a resolução de arquivos e fontes.
