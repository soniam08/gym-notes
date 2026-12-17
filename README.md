# Gym Notes

Cuaderno de gimnasio con máquinas, fotos, series y calentamiento. Cámara y dictado dependen del navegador; también se puede rellenar todo a mano. Los datos se guardan en el navegador.

## Ejecutar en local

```sh
npm install
npm run typecheck
npm run build
python -m http.server 8080 --directory dist
```

Abre http://localhost:8080. Si usas Windows con el lanzador de Python, puedes cambiar `python` por `py`.

- `src/`: lógica e interacciones en TypeScript.
- `public/`: HTML, estilos y recursos de esta demo.

No requiere servidor de datos ni cuentas para probar la interfaz.
