# Fábrica de Proyectos

Centro de operaciones **privado** de DesarroJoss: un orquestador y 18 agentes que consiguen clientes, cotizan, construyen y cobran. Solo en este PC; no se despliega.

Abre Claude Code en esta carpeta y da órdenes ("busca clientes", "¿cómo vamos?"). Comandos del motor:

```bash
npm install
npm run f            # ayuda: preguntas, brief, ver, cotizar, propuesta, seguimiento, tablero, precios
npm run nuevo -- <cliente> [Nombre]
npm run catalogo
node demo.mjs <id> [local|prod]
npm test
```

Todo en [DOCUMENTACION.md](DOCUMENTACION.md) · Orquestador y reglas: [CLAUDE.md](CLAUDE.md)
