# Livro de Receitas

[![CI](https://github.com/Godoy94/angular-recipe-book/actions/workflows/ci.yml/badge.svg)](https://github.com/Godoy94/angular-recipe-book/actions/workflows/ci.yml)

Livro de receitas feito com **Angular 22** e **Signals**. Explora receitas da [TheMealDB](https://www.themealdb.com/) (API pública sem chave), permite favoritar, criar suas próprias receitas, ajustar porções e gerar uma lista de compras.

> **Observação:** as receitas vindas da TheMealDB estão **em inglês** (nomes, ingredientes e modo de preparo). A interface do aplicativo está em português (pt-BR).

![Tela inicial](docs/screenshot.png)

| Detalhe da receita com escala de porções | Nova receita (FormArray) |
| --- | --- |
| ![Detalhe](docs/detalhe.png) | ![Formulário](docs/form.png) |

| Lista de compras | Favoritos | Mobile |
| --- | --- | --- |
| ![Lista de compras](docs/compras.png) | ![Favoritos](docs/favoritos.png) | ![Mobile](docs/mobile.png) |

## Funcionalidades

- **Explorar** receitas por **categoria** e **origem** (culinária), com grade de cartões responsiva. Filtros ficam na URL (`?c=`, `?a=`, `?q=`), então dá para compartilhar a busca.
- **Busca por nome com debounce** (400 ms): a API só é chamada quando a digitação para.
- **"Me surpreenda"**: sorteia uma receita aleatória da TheMealDB.
- **Detalhe da receita**: ingredientes, modo de preparo em passos, tags e link para o vídeo no YouTube.
- **Escala de porções**: aumenta ou diminui as porções e **recalcula as quantidades**, aceitando frações (`1/2`, `1 ½`), intervalos (`2-3`) e textos como "a pinch".
- **Favoritos** da API e das receitas próprias.
- **Minhas receitas (CRUD)**: formulário reativo com **`FormArray`** para ingredientes e passos dinâmicos (adicionar, remover e reordenar), URL de imagem com prévia, porções, tags e link do YouTube. Valida nome, URLs e exige ao menos um ingrediente.
- **Lista de compras** gerada a partir de receitas selecionadas (no detalhe ou em Favoritos), somando medidas compatíveis do mesmo ingrediente e indicando de quais receitas cada item veio. Permite marcar itens, adicionar itens avulsos e copiar a lista.
- **Estado com Signals** persistido no **localStorage** (receitas próprias, favoritos e lista de compras).
- **HttpClient** com **cache em memória** por URL (erros não são guardados, então é possível tentar de novo) e **tratamento de erros** com mensagens amigáveis e botão "Tentar novamente".
- Acessível e responsivo: menu recolhível no celular, `aria-pressed`, `aria-live`, foco visível e link "pular para o conteúdo".

## Stack

- Angular 22 (standalone components, Signals, `@if`/`@for`/`@switch`, `inject()`, `OnPush`, zoneless)
- TypeScript em modo `strict`
- Angular Router com rotas *lazy* e *component input binding*
- Reactive Forms (`FormArray`) e `HttpClient`
- SCSS puro
- Vitest com `HttpTestingController` para simular a API
- ESLint (`angular-eslint`) e GitHub Actions

## Estrutura de pastas

```
src/app/
├── core/
│   ├── mealdb.service.ts        # cliente da TheMealDB com cache
│   ├── themealdb.mapper.ts      # converte a resposta da API para o modelo do app
│   ├── recipe-book.store.ts     # estado (Signals) + localStorage
│   ├── recipe.repository.ts     # resolve receitas api:* e user:*
│   ├── quantity.ts              # parsing, escala e soma de medidas
│   ├── storage.ts
│   └── toast.service.ts
├── shared/                      # cartão de receita, escala de porções, diálogo, estados, debounce
├── features/
│   ├── browse/                  # explorar, filtros, busca
│   ├── detail/                  # detalhe da receita
│   ├── favorites/
│   ├── my-recipes/              # listagem + formulário
│   └── shopping/                # lista de compras
├── testing/                     # fixtures e helpers de teste
├── app.ts                       # cabeçalho, menu e toasts
└── app.routes.ts
```

## Como executar

Requer **Node.js 22.22+** (ou 24.15+), exigência do Angular 22.

```bash
npm install
npm start          # ng serve em http://localhost:4200
npm test           # testes unitários (Vitest, sem watch)
npm run lint       # ESLint
npm run build      # ng build (saída em dist/)
```

Não é necessária nenhuma chave de API.

## Testes

53 testes unitários cobrem:
- o parsing e a escala de quantidades e a soma de medidas;
- o mapeamento da resposta da TheMealDB;
- o `MealDbService` com `HttpClient` simulado (cache, deduplicação, erros e nova tentativa);
- o store e a persistência no `localStorage`;
- as páginas de explorar (filtros, busca com debounce, erro, favoritos), detalhe (escala de porções, lista de compras), formulário (FormArray, validações, edição), lista de compras e o cabeçalho.

## Créditos

Dados e imagens de receitas: [TheMealDB](https://www.themealdb.com/).
