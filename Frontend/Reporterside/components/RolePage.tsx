type RolePageProps = {
  message: string;
};

export default function RolePage({ message }: RolePageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <h1 className="text-2xl font-semibold">{message}</h1>
    </main>
  );
}
