# IAdonto · Prospecção (versão estática, GitHub Pages)

Sem servidor: é só HTML, CSS e JS. O painel funciona no PC e no celular.

```
painel/index.html     painel: buscar no Google, fila de envio 1 a 1, leads, configurações
site/index.html       modelo "Clínica Sorriso" (o mesmo de iadonto.com.br/site-para-dentista)
site/site.css         estilos do modelo
site/site.js          preenche o modelo com o JSON da clínica
clinicas/*.json       um JSON por clínica (o painel cria e atualiza sozinho)
assets/               imagens do modelo
index.html            raiz do site: redireciona para iadonto.com.br
```

O link que vai para o dentista fica assim:
`https://SEUUSUARIO.github.io/prospec/site/?c=odonto-vida-x7k2`.
Ele abre o modelo e carrega `clinicas/odonto-vida-x7k2.json`. Se você mudar o modelo
(`site/`), todas as prévias mudam juntas. Se mudar um JSON, só aquela clínica muda.

## Como usar

1. **Buscar:** digite o bairro e a cidade. Marque as clínicas e toque em **Salvar e publicar**:
   o painel grava os JSONs no GitHub num único commit, e as prévias entram no ar em cerca de 1 minuto.
   Sem chave do Google, use **Cadastrar clínica à mão**.
2. **Enviar 1 a 1:** uma clínica por vez. Ajuste o nome e a mensagem e toque em
   **Abrir WhatsApp e marcar enviado** (no celular, abre o app direto).
3. **Leads:** status, anotações, reenviar, publicar pendentes, excluir (excluir também tira o
   JSON do ar).

## Configurar (uma vez)

### 1. Repositório no GitHub
- Crie um repositório **público**, por exemplo `prospec`, e envie estes arquivos (dá para
  arrastar no site do GitHub).
- Em **Settings > Pages**: *Deploy from a branch*, branch `main`, pasta `/ (root)`.
- Abra `https://SEUUSUARIO.github.io/prospec/painel/` no PC e no celular. Vale salvar na tela
  inicial do celular.

### 2. Token para o painel publicar
Em **GitHub > Settings > Developer settings > Fine-grained tokens > Generate new token**:
- *Repository access:* só o repositório `prospec`;
- *Permissions > Contents:* **Read and write**.

Cole o token em **Config** no painel e toque em **Testar conexão**.

### 3. Chave do Google (para buscar)
No Google Cloud Console:
- ative **Maps JavaScript API** e **Places API (New)**. Ele pede uma conta de faturamento com
  cartão, mas o uso de prospecção cabe na cota mensal gratuita. Crie um orçamento com alerta
  por segurança;
- em **Credenciais > Criar chave de API > Restringir**:
  - *Restrição de aplicativo:* sites → `https://SEUUSUARIO.github.io/*`;
  - *Restrição de API:* só as duas APIs acima.

Cole a chave em **Config**. A chave fica salva só no aparelho, não vai para o repositório.
A restrição por site faz com que ela só funcione no seu GitHub Pages.

## O que saber
- **Os leads ficam no aparelho** (armazenamento do navegador). Para levar do PC para o celular,
  use **Config > Exportar backup** e importe no outro aparelho.
- **Não dá para saber se o dentista abriu a prévia**: isso exigiria um servidor.
- O card do link no WhatsApp é genérico ("Prévia do site da sua clínica"), porque o WhatsApp não
  roda JavaScript ao gerar o card.
- O repositório é público: os JSONs têm só dados públicos das clínicas (nome, endereço,
  telefone, horários e até 3 avaliações boas). Os termos do Google Maps limitam guardar dados
  do Places por muito tempo. Se quiser seguir à risca, exclua as clínicas que não responderem.
- Envie com calma, algumas por hora, para o WhatsApp não bloquear o número.
