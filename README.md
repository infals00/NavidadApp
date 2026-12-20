# 🎄 Regalos de Marco y Clara

Web para que la familia apunte los regalos de Navidad y Reyes de Marco y Clara: quién regala cada cosa, si es de Papá Noel o de Reyes, y si ya está comprado. Pensada para el móvil.

**Tecnología:** Next.js 16 (TypeScript, Tailwind) · Supabase (base de datos y login con email y contraseña) · Vercel (hosting).

## Puesta en marcha

### 1. Supabase
1. Crea un proyecto en [supabase.com](https://supabase.com) (región Central EU).
2. **SQL Editor → New query**: ejecuta, en orden, `0001_init.sql`, `0002_child_photos.sql` y `0003_gift_details.sql` de `supabase/migrations/`.
3. **Authentication → Sign In / Providers**: desactiva *Allow new users to sign up* (solo se entra por invitación).
4. **Authentication → URL Configuration**: pon como *Site URL* la dirección de Vercel (paso 2).
5. **Authentication → Emails → Invite user**: cambia el enlace del mensaje por
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite`
   y en **Reset password** por
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
6. **Authentication → Users → Add user → Create new user**: crea tu propio usuario con email y contraseña (marca *Auto Confirm User*).
7. **Project Settings → API Keys**: copia la URL del proyecto, la *publishable key* y la *secret key*.

### 2. Vercel
1. En [vercel.com](https://vercel.com) importa este repositorio de GitHub.
2. Añade las variables de entorno de `.env.example` con los valores del paso 1.7.
3. Despliega y copia la URL resultante en Supabase (paso 1.4).

### 3. Ficha automática (opcional)
Al guardar un regalo, la app pide a Claude que busque marca, PVP y enlaces en Amazon, Toys"R"Us y Juguettos.
Crea una clave en [console.anthropic.com](https://console.anthropic.com) (de pago, céntimos por búsqueda) y añádela en Vercel como `ANTHROPIC_API_KEY`.
Sin clave, la app funciona igual pero sin ficha.

### Desarrollo local
```bash
cp .env.example .env.local   # y rellena los valores
npm install
npm run dev
```

## Estado
- [x] Login con email y contraseña, alta de contraseña desde la invitación
- [x] Listas de Marco y Clara, filtros y marcar comprado
- [x] Añadir, editar y borrar regalos; familiares e invitación por email
- [x] Fotos de Marco y Clara (bucket privado; ejecutar `0002_child_photos.sql`)
- [x] Tienda, comprar online/en tienda, enlace, precio, foto y comentario por regalo (ejecutar `0003_gift_details.sql`)
- [x] Ficha automática con marca, PVP y enlaces de compra (Claude con búsqueda web)
