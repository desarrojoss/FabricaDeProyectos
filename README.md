# Fábrica de Proyectos

Centro de operaciones **privado** de DesarroJoss. Corre solo en local; no se despliega.

```bash
npm install
npm run panel      # panel en http://localhost:4000 (presentación en /presentar)
npm run dev        # el mismo panel en modo desarrollo
npm run catalogo   # estado de todos los proyectos (-- <id> para el detalle)
npm test
node demo.mjs ordenia        # levanta una demo (prod abre la publicada)
node demo.mjs status         # qué está encendido
node demo.mjs stop todo
```

Plan: [SPEC.md](SPEC.md) · Reglas y estado: [CLAUDE.md](CLAUDE.md)
