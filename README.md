# Fábrica de Proyectos

Centro de operaciones **privado** de DesarroJoss. Corre solo en local; no se despliega.

```bash
npm install
npm run panel      # panel en http://localhost:4000 (presentación en /presentar)
npm run dev        # el mismo panel en modo desarrollo
npm run catalogo   # estado de todos los proyectos (-- <id> para el detalle)
npm test
npm run trm        # actualiza el dólar (TRM oficial)
npm run nuevo -- <cliente> [Nombre]   # crea el proyecto de un cliente aceptado
node demo.mjs ordenia        # levanta una demo (prod abre la publicada)
node demo.mjs status         # qué está encendido
node demo.mjs stop todo
```

Los clientes se guardan en `clientes/` (solo en este PC, sin copia en git).

Todo explicado en [DOCUMENTACION.md](DOCUMENTACION.md) · Plan: [SPEC.md](SPEC.md) · Reglas: [CLAUDE.md](CLAUDE.md)
