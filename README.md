# Fructosa (nombre provisional)

Semáforo de alimentos para la **malabsorción** de fructosa. No sirve para la intolerancia hereditaria (IHF).

- Diseño y fases: `docs/diseno.md`. Hechas la fase 1 (buscador, ficha y nivel propio) y la 2 (código de barras y etiqueta).
- Probar en local: `npm install` y `npm run dev`. Pruebas: `npm test`.
- Los alimentos salen de `datos/alimentos_y_recetas.xlsx` con `scripts/importar_alimentos.py`. No edites `src/data/alimentos.json` a mano.
- Los niveles son orientativos: no se conoce su origen y no están revisados por un profesional.
- Los productos salen de [Open Food Facts](https://world.openfoodfacts.org) (licencia ODbL). El código de barras y las etiquetas se leen en el propio móvil.
- Las reglas para valorar ingredientes están en `src/engine/etiqueta.ts`.
