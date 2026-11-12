```ts
export function CartButton({ className }: { className?: string }) {
  const { user, loading } = useAuth()
  const { totalCount, openCart } = useCart()
  const { t } = useT()
}
```

```ts
export function useAuth() {}
```
