# EditQ — estúdio criativo online

O EditQ é uma aplicação web estática para edição de imagens, áudio e vídeo diretamente no navegador. Nesta fase, todas as ferramentas disponíveis são gratuitas. Não há planos Premium, assinaturas ou pagamentos.

## Ferramentas disponíveis nesta versão

- **Imagem:** comprimir, redimensionar, converter entre JPG/PNG/WEBP e cortar.
- **Áudio:** cortar, exportar para WAV, ajustar volume, juntar arquivos e alterar velocidade.
- **Vídeo:** cortar, comprimir, converter/exportar MP4, extrair áudio e redimensionar com FFmpeg.wasm.

A lista acima descreve as ferramentas exibidas na vitrine. Antes de uma publicação ampla, cada fluxo deve ser testado em navegadores e arquivos de tamanhos variados.

## Ainda não disponível

Remoção de fundo, recursos de IA, colagem, imagem para PDF, GIF, legendas, junção de vídeos, remoção de ruído, transcrição e gravação de áudio não fazem parte da versão funcional atual e não são anunciados na vitrine.

## Privacidade e processamento

Os arquivos de mídia são processados localmente no navegador pelas ferramentas implementadas; o EditQ não possui um backend próprio para receber esses arquivos. O Firebase Authentication é utilizado para autenticação de contas e liberação do download. Consulte as páginas de Privacidade e Termos no site para os detalhes.

## Rodar localmente

Sirva os arquivos por HTTP (não abra `index.html` diretamente via `file://`):

```bash
python -m http.server 8000
```

Acesse `http://localhost:8000`.

## Firebase Authentication

1. Configure o projeto Firebase e o aplicativo Web.
2. Preencha `firebase-config.js` com `apiKey`, `authDomain`, `projectId` e `appId`.
3. Em Authentication → Sign-in method, habilite Google e E-mail/Senha.
4. Em Authentication → Settings → Authorized domains, adicione `localhost` para testes e o domínio publicado.
5. Teste cadastro, login Google, login por e-mail, logout e download após autenticação.

A configuração do Firebase Web é pública por desenho. Não coloque senhas, service-account JSON ou chaves privadas no frontend. Restrinja a chave de API e configure os domínios autorizados no console.

## Publicar no Cloudflare Pages

1. Conecte este repositório ao Cloudflare Pages.
2. Framework preset: **None**.
3. Build command: `exit 0`.
4. Build output directory: `/` (raiz do repositório).
5. Faça o deploy e adicione o domínio `*.pages.dev` aos domínios autorizados do Firebase.
6. Teste login, processamento e downloads no endereço publicado.

## Google AdSense

A integração de anúncios ainda não foi ativada. Primeiro publique o site, conclua as páginas institucionais e publique conteúdo editorial original em **EditQ Guides**. Depois, solicite a análise do site no AdSense. O Google precisa aprovar o domínio; não existe garantia de aprovação. Só adicione o código e o publisher ID após criar a conta e concluir as etapas oficiais.

Não inserir anúncios no editor, junto aos controles de processamento ou download, nem usar intersticiais no fluxo de download.

## Remoção de fundo

A ferramenta **Remover fundo** utiliza o pacote open-source `@bg0/browser` (Apache-2.0) e modelos BiRefNet Lite com licença MIT. O processamento acontece localmente no navegador, sem enviar a imagem a um servidor. Na primeira utilização, o navegador baixa aproximadamente 100 MB de modelo e mantém os arquivos em cache. A saída padrão é PNG com transparência real; também é possível aplicar fundo branco ou preto.

## Limitações técnicas

- FFmpeg.wasm pode consumir bastante memória e CPU; comece testando vídeos pequenos.
- Compatibilidade e codecs variam conforme navegador e arquivo de origem.
- Processamento local reduz a necessidade de infraestrutura de mídia, mas não elimina custos indiretos de tráfego, hospedagem de serviços externos ou uso dos dispositivos.
- Antes de produção, concluir testes de acessibilidade, segurança, limites de arquivo, erros, memória e compatibilidade.

## Arquivos principais

- `index.html`: interface, catálogo e ferramentas.
- `firebase-config.js`: configuração pública do Firebase.
- `firebase-auth.js`: autenticação e liberação de download.
- `ffmpeg-engine.js`: carregamento sob demanda do FFmpeg.wasm.
- `_headers`: cabeçalhos HTTP para Cloudflare Pages.
