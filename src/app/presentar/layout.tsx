export default function Presentacion({ children }: { readonly children: React.ReactNode }) {
  return (
    <>
      <header className="marca"><span className="logo">&lt;DJ/&gt;</span> DesarroJoss</header>
      {children}
    </>
  );
}
