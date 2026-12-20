import { signIn } from "./actions";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <div className="text-5xl">🎄</div>
        <h1 className="mt-2 text-2xl font-bold">Regalos de Marco y Clara</h1>
        <p className="mt-1 text-sm text-stone-500">Acceso solo para la familia</p>
      </div>
      <form action={signIn} className="flex flex-col gap-3">
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="Email"
          className="input"
        />
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Contraseña"
          className="input"
        />
        {error && (
          <p className="text-sm text-red-600">Email o contraseña incorrectos.</p>
        )}
        <button className="btn-primary">Entrar</button>
      </form>
    </main>
  );
}
