# Mídia Reservas

Site para estudantes pedirem reserva do **Mídia 1** ou do **Mídia 2**, com painel para a administração aprovar ou recusar.

- React + Vite no front-end
- Supabase (Postgres + Auth) no back-end
- Primeiro acesso por **link enviado ao e-mail**, depois a pessoa cria uma **senha**; nas próximas vezes entra só com e-mail e senha. Somente contas **@nave.org.br** (sem Google)

## O que o site faz

**Estudantes**
- Calendário do mês atual e do próximo. O dia muda de cor conforme a lotação: verde (poucas reservas), amarelo (algumas), vermelho (cheio).
- Ao clicar num dia, aparece a lista do dia com horário e qual mídia está reservada.
- O botão **+** abre o formulário: quem vai estar no espaço, qual mídia, dia, horário, matéria, professor(a) e observações (opcional).
- Horários vão das 07:30 às 16:40, em 9 blocos de 50 min, sem os intervalos (09:10–09:30, 12:00–13:00 e 14:40–15:00). Dá para pedir um bloco ou vários seguidos. Horários já pedidos aparecem riscados e o banco recusa conflito mesmo se duas pessoas enviarem ao mesmo tempo.
- Em "Suas próximas reservas" a pessoa vê se o pedido está aguardando, confirmado ou recusado.

**Administração**
- Tabela de pedidos pendentes. Arraste a linha para a **direita** para aceitar e para a **esquerda** para recusar (os botões também funcionam).
- Aba "Aprovadas", para cancelar uma reserva já aprovada.
- Recusar ou cancelar libera o horário de novo.

## Passo a passo para colocar no ar

### 1. Criar o projeto no Supabase
1. Em [supabase.com](https://supabase.com), crie um projeto.
2. Abra **SQL Editor > New query**, cole o conteúdo de `supabase/schema.sql` e clique em **Run**.

### 2. Configurar o login (link no primeiro acesso, depois senha)
1. Em **Authentication > Sign In / Providers**, confira que **Email** está ativado, com **Confirm email** ligado. Deixe a opção de senha ativada.
2. Em **Authentication > URL Configuration**:
   - **Site URL**: o endereço do site publicado (ou `http://localhost:5173` para testar).
   - **Redirect URLs**: adicione `http://localhost:5173/**` e o endereço do site publicado com `/**` no final. Sem isso os links dos e-mails não voltam para o site.
3. Em **Authentication > Email Templates**, três modelos são usados e todos precisam ter o link `{{ .ConfirmationURL }}` (o texto padrão já tem):
   - **Confirm signup**: primeiro acesso.
   - **Magic Link**: quando alguém usa "Primeiro acesso" de novo com uma conta que já existe.
   - **Reset Password**: "Esqueci minha senha".
   Se quiser traduzir, use por exemplo:
   ```html
   <h2>Mídia Reservas</h2>
   <p>Clique para continuar:</p>
   <p><a href="{{ .ConfirmationURL }}">Confirmar e continuar</a></p>
   <p>Se você não pediu este e-mail, ignore.</p>
   ```
4. Em **Authentication > Policies** (ou Password settings), defina o tamanho mínimo da senha (o site já exige 8).
5. Em **Project Settings > Authentication > SMTP Settings**, ative um **SMTP próprio**. O envio padrão do Supabase é muito limitado e, em projetos novos, só entrega para membros da sua equipe. Opções: Resend, Brevo, ou o SMTP do Google Workspace da escola.

Como funciona para o estudante:
1. **Primeiro acesso**: digita nome e e-mail, recebe o link, clica e cria a senha.
2. **Próximas vezes**: e-mail e senha, sem e-mail.
3. **Esqueci a senha**: recebe um link e cria outra.

O link vale por 1 hora e funciona uma única vez. Alguns verificadores de e-mail abrem o link antes da pessoa e o "gastam": se isso acontecer, o site mostra "link venceu ou já foi usado" e basta pedir outro.

### 3. Rodar no computador
```bash
cp .env.example .env     # preencha URL e chave anon (Supabase > Project Settings > API)
npm install
npm run dev
```
Abra o endereço que o terminal mostrar (normalmente http://localhost:5173).

### 4. Publicar
```bash
npm run build
```
Envie a pasta `dist` para qualquer hospedagem estática (Vercel, Netlify, Cloudflare Pages, GitHub Pages). Nas hospedagens que fazem o build por você, cadastre as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Depois, atualize o **Site URL** e as **Redirect URLs** (passo 2.2).

## Como cadastrar administradores

Administradores ficam na tabela `public.admins`, identificados pelo e-mail. Essa tabela não é acessível pelo site (nem por estudantes, nem pelos próprios admins), só por quem tem acesso ao painel do Supabase. Assim ninguém consegue se promover a admin pelo navegador.

**Adicionar** (Supabase > SQL Editor):
```sql
insert into public.admins (email) values ('seu.nome@nave.org.br');

-- vários de uma vez
insert into public.admins (email) values
  ('pessoa1@nave.org.br'),
  ('pessoa2@nave.org.br');
```

**Remover:**
```sql
delete from public.admins where email = 'pessoa1@nave.org.br';
```

**Listar:**
```sql
select * from public.admins;
```

Também dá para fazer pelo **Table Editor > admins > Insert row**.

Regras:
- Use o e-mail da conta Google da escola, **em letras minúsculas** e terminando em `@nave.org.br`. O banco recusa outro formato.
- A pessoa não precisa ter entrado no site antes. Depois de cadastrada, basta recarregar a página: aparece o menu **Administração**.

## Como a restrição ao @nave.org.br funciona

1. **Site**: o formulário só aceita e-mails que terminam em `@nave.org.br` e, se uma sessão de outro domínio aparecer, faz logout na hora.
2. **Prova de posse**: o link do primeiro acesso só chega a quem tem acesso à caixa de entrada daquele e-mail.
3. **Banco, no cadastro**: um gatilho em `auth.users` recusa a criação de qualquer conta fora de `@nave.org.br`, mesmo que alguém chame a API direto.
4. **Banco, em cada leitura e escrita**: as regras de segurança (RLS) conferem o e-mail do token.

As camadas 3 e 4 são a garantia de segurança. As outras são conforto de uso.

## Ajustes comuns

| O que mudar | Onde |
|---|---|
| Grade de horários e intervalos | lista `BLOCOS` em `src/lib/slots.js` e o `check (... between 0 and 8)` em `schema.sql` |
| Limites das cores do calendário (30% / 70%) | função `nivel` em `src/lib/datas.js` |
| Lista de matérias | `MATERIAS` em `src/components/ReservaForm.jsx` |
| Cores e fontes | variáveis no topo de `src/styles.css` |

## Estrutura

```
supabase/schema.sql          tabelas, regras de segurança, funções
src/auth.jsx                 sessão e verificação de admin
src/components/Login.jsx     entrar, primeiro acesso e esqueci a senha
src/components/DefinirSenha.jsx  tela de criar/trocar senha
src/lib/                     cliente Supabase, horários, datas
src/components/Home.jsx      calendário + painel do dia + minhas reservas
src/components/ReservaForm.jsx   formulário estilo Google Forms
src/components/Admin.jsx     tabela de pendentes
src/components/SwipeRow.jsx  arrastar para aceitar/recusar
```
