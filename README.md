# EditQ — plataforma web (protótipo avançado)

Aplicação estática para ferramentas de imagem, áudio e vídeo. O processamento é feito no navegador; o projeto não envia arquivos de mídia para um backend próprio.

## O que está incluído nesta versão

- Imagem: comprimir, redimensionar, converter JPG/PNG/WEBP e cortar.
- Áudio: cortar, ajustar volume, alterar velocidade, juntar e exportar WAV.
- Vídeo: cortar, comprimir, converter para MP4, redimensionar e extrair áudio M4A com FFmpeg.wasm.
- Firebase Authentication preparado para Google e e-mail/senha.
- Download protegido por login: depois da autenticação, o download pendente é iniciado automaticamente.

## O que ainda não está pronto

As opções que aparecem na vitrine mas não têm implementação real incluem remoção de fundo/IA, colagem, imagem para PDF, GIF, junção de vídeos, legendas, remoção de ruído, transcrição e gravação de áudio. Não anuncie essas ferramentas como disponíveis até implementar e testar.

## Rodar localmente

É necessário servir os arquivos por HTTP (não abra `index.html` diretamente como `file://`, pois os módulos ES e FFmpeg precisam de servidor).

Com Python:
```bash
python -m http.server 8000
```
Abra `http://localhost:8000`.

Ou use a extensão Live Server do VS Code.

## Configurar Firebase (gratuito dentro dos limites do Spark)

1. Acesse https://console.firebase.google.com/ e crie um projeto.
2. Adicione um aplicativo Web e copie a configuração.
3. Preencha `firebase-config.js` com `apiKey`, `authDomain`, `projectId` e `appId`.
4. Em Authentication → Sign-in method, habilite **Google** e **E-mail/Senha**.
5. Em Authentication → Settings → Authorized domains, adicione `localhost` para testes e o domínio publicado.
6. Teste cadastro, login Google, login por e-mail, logout/retorno e download após autenticação.

A configuração do Firebase Web é pública por desenho; não coloque senhas, service-account JSON ou chaves privadas no frontend. Configure regras e restrições de API no console. Este protótipo não usa Firestore nem armazena arquivos dos usuários.

## Publicar no Cloudflare Pages (plano gratuito)

1. Crie um repositório GitHub e envie o conteúdo desta pasta.
2. No Cloudflare Dashboard, abra Workers & Pages → Create → Pages → Connect to Git.
3. Escolha o repositório.
4. Framework preset: **None**. Build command: deixe vazio. Build output directory: `/` (ou a raiz do projeto, conforme a interface atual).
5. Faça o deploy.
6. Copie o domínio `*.pages.dev` e adicione-o aos Authorized domains do Firebase.
7. Teste o login e processamento em Chrome, Edge e Firefox.

Também é possível fazer deploy direto por upload dos arquivos estáticos, conforme as opções disponíveis na conta.

## Limitações técnicas importantes

- FFmpeg.wasm é pesado: o núcleo WebAssembly é baixado sob demanda e pode consumir bastante RAM/CPU. Comece testando com vídeos pequenos (ex.: até 50–100 MB); isso é uma orientação de teste, não um limite garantido.
- A compatibilidade de codecs depende do build FFmpeg e do navegador. MP4 com H.264/AAC é o formato de saída previsto, mas deve ser testado em dispositivos reais.
- A versão usa processamento no navegador, sem custo por minuto de servidor. Ainda há custos indiretos de internet, energia, tráfego e eventuais limites dos serviços gratuitos.
- Antes de produção: adicionar limites de tamanho, barra de progresso, cancelamento, tratamento de memória, acessibilidade, política de privacidade, termos, testes de segurança e testes automatizados.

## Arquivos

- `index.html`: interface e ferramentas já integradas.
- `firebase-config.js`: configuração Firebase a preencher.
- `firebase-auth.js`: login e proteção de download.
- `ffmpeg-engine.js`: carregamento sob demanda do FFmpeg.wasm.
- `_headers`: cabeçalhos HTTP básicos para Cloudflare Pages.
