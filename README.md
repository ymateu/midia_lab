# Mídia Reservas

Site para estudantes pedirem reserva do **Mídia 1** ou do **Mídia 2**, com painel para a administração aprovar ou recusar.

- React + Vite no front-end
- Supabase (Postgres + Auth) no back-end
- Login só com Google e só com contas **@nave.org.br**

## O que o site faz

**Estudantes**
- Calendário do mês atual e do próximo. O dia muda de cor conforme a lotação: verde (poucas reservas), amarelo (algumas), vermelho (cheio).
- Ao clicar num dia, aparece a lista do dia com horário e qual mídia está reservada.
- O botão **+** abre o formulário: quem vai estar no espaço, qual mídia, dia, horário, matéria, professor(a) e observações (opcional).
- Horários vão das 07:30 às 16:40, em 11 blocos de 50 min. Dá para pedir um bloco ou vários seguidos. Horários já pedidos aparecem riscados e o banco recusa conflito mesmo se duas pessoas enviarem ao mesmo tempo.
- Em "Suas próximas reservas" a pessoa vê se o pedido está aguardando, confirmado ou recusado.

**Administração**
- Tabela de pedidos pendentes. Arraste a linha para a **direita** para aceitar e para a **esquerda** para recusar (os botões também funcionam).
- Aba "Aprovadas", para cancelar uma reserva já aprovada.
- Recusar ou cancelar libera o horário de novo.

## Passo a passo para colocar no ar

### 1. Criar o projeto no Supabase
1. Em [supabase.com](https://supabase.com), crie um projeto.
2. Abra **SQL Editor > New query**, cole o conteúdo de `supabase/schema.sql` e clique em **Run**.

### 2. Criar o login com Google
1. Acesse o [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto.
2. **APIs e serviços > Tela de consentimento OAuth**. Se a escola usa Google Workspace, escolha o tipo **Interno**: assim o próprio Google só deixa entrar quem é da organização.
3. **Credenciais > Criar credenciais > ID do cliente OAuth > Aplicativo da Web**.
4. Em **URIs de redirecionamento autorizados**, coloque:
   `https://SEU-PROJETO.supabase.co/auth/v1/callback`
   (o endereço exato aparece em Supabase > Authentication > Providers > Google).
5. Copie o **Client ID** e o **Client secret**.
6. No Supabase, vá em **Authentication > Providers > Google**, ative, cole os dois valores e salve.
7. Em **Authentication > URL Configuration**:
   - **Site URL**: o endereço do site publicado.
   - **Redirect URLs**: adicione `http://localhost:5173/` (para testar) e o endereço do site publicado, sempre com a barra no final.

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
Envie a pasta `dist` para qualquer hospedagem estática (Vercel, Netlify, Cloudflare Pages, GitHub Pages). Nas hospedagens que fazem o build por você, cadastre as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Depois, lembre de colocar o endereço final em **Redirect URLs** (passo 2.7).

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

Há quatro camadas, da mais fraca para a mais forte:

1. **Google**: o site pede `hd=nave.org.br`, então o Google mostra só contas da escola (e a tela de consentimento "Interna" bloqueia o resto).
2. **Site**: se alguém chegar com outro e-mail, o site faz logout na hora.
3. **Banco, no cadastro**: um gatilho em `auth.users` recusa a criação de qualquer conta que não termine em `@nave.org.br`.
4. **Banco, em cada leitura e escrita**: as regras de segurança (RLS) conferem o e-mail do token. Mesmo que alguém use a chave pública do projeto direto, não lê nem grava nada.

As camadas 1 e 2 são conforto de uso. As 3 e 4 é que garantem a segurança.

## Ajustes comuns

| O que mudar | Onde |
|---|---|
| Grade de horários (início, duração, quantidade) | `src/lib/slots.js` e o `check (... between 0 and 10)` em `schema.sql` |
| Limites das cores do calendário (30% / 70%) | função `nivel` em `src/lib/datas.js` |
| Lista de matérias | `MATERIAS` em `src/components/ReservaForm.jsx` |
| Cores e fontes | variáveis no topo de `src/styles.css` |

## Estrutura

```
supabase/schema.sql          tabelas, regras de segurança, funções
src/auth.jsx                 login Google, sessão, verificação de admin
src/lib/                     cliente Supabase, horários, datas
src/components/Home.jsx      calendário + painel do dia + minhas reservas
src/components/ReservaForm.jsx   formulário estilo Google Forms
src/components/Admin.jsx     tabela de pendentes
src/components/SwipeRow.jsx  arrastar para aceitar/recusar
```
