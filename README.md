# LucasOS

Meu portfólio em forma de sistema operacional de desktop, com janelas, dock, terminal e apps.
Feito com **React**, **Vite** e **Motion**.

**🔗 Ver online:** https://lucasschaefer09.github.io/Meu-Portfolio/

> Visual inspirado em sistemas de desktop, com identidade própria: nome, logo, ícones e papéis de parede foram feitos do zero.

## Recursos

- Boot, tela de bloqueio e área de trabalho com papel de parede animado
- Janelas que dá para arrastar, redimensionar, maximizar, minimizar até o dock e encaixar em meia tela (basta arrastar até a borda)
- Dock com efeito de lupa, indicador de apps abertos e menu no botão direito
- Barra de menu, busca rápida (`Ctrl+K`), notificações e menu de contexto na área de trabalho
- Apps: Arquivos, Sobre mim, Terminal, Currículo, GitHub (repositórios reais pela API), Contato, Monitor do Sistema, Notas, Calculadora e Ajustes (tema claro/escuro, cor de destaque e papel de parede)
- Aviso amigável em telas pequenas, com links diretos

## Rodando localmente

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # gera a pasta dist/
npm run preview   # serve o build
```

## Estrutura

```
src/
  data/profile.js      ← todo o conteúdo do portfólio (edite aqui)
  os/store.jsx         ← "kernel": janelas, foco, ajustes, notificações (hook useOS)
  os/apps.js           ← registro dos apps, ordem do dock e ícones da área de trabalho
  os/wallpapers.js     ← papéis de parede e cores de destaque
  components/          ← barra de menu, dock, janela, boot, bloqueio, busca...
  apps/                ← um arquivo por app
scripts/shot.mjs       ← tira prints automáticos com Playwright (testes visuais)
```

Para criar um app novo, crie `src/apps/MeuApp.jsx` e registre em `src/os/apps.js`.

## Publicação

O build usa caminhos relativos (`base: './'`), então a pasta `dist/` funciona em qualquer hospedagem estática: GitHub Pages, Netlify ou Vercel.
