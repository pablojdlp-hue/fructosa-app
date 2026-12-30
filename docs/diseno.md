# App para la intolerancia a la fructosa: diseño

Aprobado por Pablo. Hechas las fases 1 y 2.

## Decisiones tomadas

- Cubre la **malabsorción** de fructosa. No sirve para la intolerancia hereditaria (IHF), y la app lo avisará.
- Primero es para Pablo; se prepara para poder publicarla más adelante.
- Empieza **gratis**: sin IA de pago, sin servidor propio y sin cuentas.
- Cada usuario puede **repuntuar** un alimento si no le sienta como indica su número.

## Los niveles

El significado de cada número es una interpretación de las tablas; Pablo lo verá en la fase 1.

| Nivel | Color | Significado |
|---|---|---|
| 0 | Verde | Libre |
| 1 | Verde claro | Suele sentar bien |
| 2 | Amarillo | Con moderación |
| 3 | Naranja | Poca cantidad y con cuidado |
| 4 | Rojo | Evitar |
| Sin dato | Gris | No lo sabemos, o el dato se contradice. Nunca se muestra en verde |

El color irá siempre acompañado del número y de un texto, para no depender solo del color.

### Repuntuar

- En la ficha: "¿Cómo te sienta?", con niveles de 0 a 4 y una nota opcional.
- **Tu nivel manda** en el buscador, la despensa y los menús.
- El nivel original no se borra: se ven los dos y se puede volver atrás.

## Pantallas

1. **Buscar:** escribir un alimento y ver su semáforo.
2. **Ficha:** nivel, fructosa, glucosa y sorbitol por 100 g, el motivo y el botón de repuntuar.
3. **Escanear:** código de barras o foto de la etiqueta.
4. **Despensa:** lo que hay en casa; se llena con tickets o a mano.
5. **Menús:** propuestas con lo que hay en casa.
6. **Mi perfil:** alimentos que no me gustan, mis niveles y copia de seguridad.

## Cómo funciona cada parte

**Productos envasados.** Se lee el código de barras y se consultan los ingredientes en Open Food Facts. Si el producto no está, se fotografía la lista de ingredientes. La app busca los problemáticos (jarabe de glucosa-fructosa, sorbitol E-420, miel, inulina, agave...) y explica qué ha encontrado. No dará gramos exactos de fructosa, porque la etiqueta no los indica. Si no consigue leerla bien, dirá "no lo sé".

**Producto sin etiqueta (fruta, verdura).** Se busca por nombre. Reconocerlo con una foto queda para cuando haya IA.

**Tickets.** Primero los digitales en PDF, que se leen mejor. Los de papel, por foto. Siempre habrá una pantalla para corregir antes de guardar. La app recordará las correcciones: si un nombre abreviado es "tomate rama", la próxima vez lo sabrá.

**Menús.** Suman la fructosa según la **cantidad por ración**, no solo según el tipo de ingrediente. Descartan lo que no te gusta y lo que supera tu nivel.

**Privacidad.** Todo se guarda en el móvil. Solo sale el número del código de barras, hacia Open Food Facts. Como no hay cuentas, hará falta guardar copias de seguridad.

## Arreglos en los datos

- 300 de 1.132 alimentos no tienen nivel: quedan en gris.
- 820 no tienen el sorbitol: se indica como "sin dato", no como 0.
- Alimentos repetidos y valores que no coinciden entre hojas (azúcar moreno: 50 g y 0 g).
- Valores dudosos (plátano macho: 14,8 g y nivel 1).
- Recetas: 273, unas 200 distintas. Hay que recalcularlas con las cantidades.
- No se conoce el origen de los niveles, así que se tratan como orientativos.

## Fases

| Fase | Qué incluye | Qué probar |
|---|---|---|
| 1 | Datos limpios, buscador, ficha y repuntuar | Buscar 20 alimentos que conozcas y ver si el semáforo cuadra |
| 2 | Código de barras y etiqueta | Escanear 10 productos en el súper |
| 3 | Tickets y despensa | Subir 3 tickets reales |
| 4 | Menús | Planificar una semana |
| Después | IA para fotos, otras intolerancias, publicarla | |

Cada fase termina con una parada para que Pablo la pruebe.

## Tecnología

Página web que se instala en el móvil como una app, con las mismas herramientas que AURIS (React, TypeScript y Vite), en un repositorio privado aparte.

Cada alimento guardará su nivel **por intolerancia** (hoy solo "fructosa"), para poder añadir otras sin rehacer los datos.

## Pendiente

- Confirmar el significado de los niveles.
- Nombre de la app.
- Móvil que usa Pablo y tiendas donde compra (fases 2 y 3).
- Personas y comidas al día (fase 4).
- Antes de publicarla: licencias de los datos y revisión por un dietista.
