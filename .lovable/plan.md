

## Problema

Quando voce sai do app e volta, o Supabase dispara um evento `TOKEN_REFRESHED`. Isso causa:

1. **`profileFetchedRef` e recriado a cada render** - esta declarado como objeto simples (`{ current: null }`) em vez de `useRef`, entao o guard nunca funciona
2. **`setSession` e `setUser` sao chamados mesmo sem mudanca** - isso forca re-render de toda a arvore de componentes, resetando o estado das secoes abertas

## Solucao

### 1. Corrigir `src/hooks/useAuth.tsx`

- Trocar `const profileFetchedRef = { current: null }` por `const profileFetchedRef = useRef<string | null>(null)` usando o hook `useRef` do React
- No `onAuthStateChange`, so chamar `setSession`/`setUser` se o usuario realmente mudou (comparar `session?.user?.id` com o valor atual)
- Isso elimina re-renders desnecessarios quando o token e renovado em segundo plano

### Detalhes tecnicos

```text
Antes (quebrado):
  const profileFetchedRef = { current: null };  // recriado a cada render

Depois (correto):
  const profileFetchedRef = useRef<string | null>(null);  // persiste entre renders
```

No callback do `onAuthStateChange`:
- Verificar se `session?.user?.id` e diferente do `user?.id` atual antes de atualizar estado
- Isso evita que `TOKEN_REFRESHED` cause re-render quando o usuario nao mudou

Nenhuma mudanca no banco de dados e necessaria. Apenas o arquivo `src/hooks/useAuth.tsx` sera modificado.

