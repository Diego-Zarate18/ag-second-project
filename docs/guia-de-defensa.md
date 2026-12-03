# SIRUGA · Guía de defensa

*Sistema Inteligente de Rutas Urbanas mediante Algoritmos Genéticos · Fundamentos de IA · UPChiapas*

Esta guía está escrita como la explicaría un profesor de IA a su equipo antes de la exposición. Todo lo que dice coincide con el código y con el grafo de conocimiento (`SIRUGA_grafo_conocimiento.json`) al 30 de noviembre de 2026. Cuando algo es una decisión del equipo y no un dato medido, se dice así. En una defensa, eso vale más que fingir certeza.

La guía tiene dos partes:

- **Parte 1. Conceptos.** El vocabulario de los algoritmos genéticos, aterrizado en SIRUGA.
- **Parte 2. El proyecto.** El problema, el ciclo completo, la función de aptitud, las gráficas, el efecto de cada parámetro, las preguntas difíciles y las limitaciones.

---

# Parte 1 · Conceptos de algoritmos genéticos

## La idea en una frase

Un algoritmo genético no calcula la respuesta: la **cría**. Empieza con muchas soluciones, casi todas malas. Las mejores tienen más probabilidad de reproducirse, sus hijos mezclan lo bueno de ambos padres, de vez en cuando aparece un cambio al azar, y las peores se descartan. Después de cientos de generaciones, lo que sobrevive son soluciones muy buenas.

Se usa cuando el número de soluciones posibles es tan grande que no se pueden revisar todas. En SIRUGA, solo el orden de visita de 40 puntos con un camión ya da 40! formas (un número de 48 cifras), y además hay que decidir qué camión lleva cada punto.

## El vocabulario, aplicado a SIRUGA

**Individuo.** Una solución completa del problema: un plan de recolección para todo el día. Por ejemplo: «V2 recoge P03 y luego P01; V5 recoge P02, P05 y P04».

**Cromosoma.** La forma en que ese individuo está escrito para que el algoritmo lo pueda manipular. En SIRUGA cada individuo tiene un solo cromosoma, que es una **lista de bloques**, uno por camión enviado:

```
V2:[P03, P01] | V5:[P02, P05, P04]
```

El depósito no se escribe: todos los camiones salen de ahí y regresan ahí, así que se agrega solo. Un camión que no aparece no sale.

**Gen.** Cada pieza del cromosoma. Aquí un gen es **una parada**: «en esta posición de la ruta de este camión va este punto».

**Alelo.** El valor que toma un gen. En la posición 1 de V2, el alelo es P03. Si una mutación lo cambia por P01, cambió el alelo.

**Locus.** La posición del gen dentro del cromosoma: «la segunda parada de V5».

**Genotipo.** El cromosoma tal cual, la lista de bloques. Es lo que el algoritmo cruza y muta.

**Fenotipo.** Lo que ese cromosoma *significa* en el mundo real: la ruta dibujada por las calles de Suchiapa, la hora de salida, la hora de llegada a cada punto, los kilómetros, los litros de diésel, los pesos gastados y la hora de regreso. Es lo que ves en el mapa y en las tarjetas de Resultados.

**Decodificador.** El paso que convierte genotipo en fenotipo. En SIRUGA hace algo importante: **elige la hora de salida**. La hora no es un gen. Para cada ruta, el decodificador prueba las 13 salidas permitidas (de 06:00 a 09:00, cada 15 minutos), simula el recorrido con el tráfico de cada hora y se queda con la que dura menos y regresa antes de las 14:00. Esto se hizo así porque, dada una ruta, la mejor hora se puede calcular exactamente; evolucionarla sería desperdiciar búsqueda (hallazgo RA-29 del grafo).

**Población.** El conjunto de individuos que viven al mismo tiempo. Por defecto, 200.

**Generación.** Una vuelta completa del ciclo: elegir padres, cruzar, mutar, evaluar y quedarse con los mejores. Por defecto, 500.

**Aptitud (fitness).** La calificación de un individuo: qué tan bueno es. En SIRUGA va de 0 a 1 y **más alto es mejor**. Se explica a fondo en la Parte 2.

**Selección.** Cómo se eligen los padres. SIRUGA usa **torneo**: se toman 3 individuos al azar y gana el mejor.

**Presión de selección.** Qué tanto se favorece a los mejores. Con torneo, crece con el tamaño del torneo: con 2 casi cualquiera puede ganar alguna vez; con 10 casi siempre gana uno de los mejores de la población.

**Cruza (crossover).** Mezclar dos padres para producir hijos que hereden partes de ambos.

**Mutación.** Un cambio pequeño al azar en un hijo. Sirve para que aparezcan cosas que ningún padre tenía.

**Exploración y explotación.** Explorar es buscar en zonas nuevas; explotar es refinar lo que ya funciona. La mutación y la diversidad empujan a explorar; la selección y el elitismo empujan a explotar. Un buen algoritmo equilibra ambas.

**Convergencia.** Cuando la población se vuelve muy parecida entre sí. Es la razón de que la curva del promedio se pegue a la de la mejor al final de una corrida.

**Elitismo.** Garantía de que la mejor solución encontrada no se pierde. En SIRUGA se cumple por la forma de la poda: padres e hijos compiten juntos y sobreviven los mejores, así que el mejor nunca sale.

**Factible (válida) e infactible (inválida).** Una solución es válida si cumple todas las reglas: ningún camión pasa su capacidad, todos regresan a más tardar al cierre, cada punto se visita una sola vez. Una inválida rompe alguna.

**Reparación y penalización.** Dos maneras de tratar a las inválidas. Reparar es corregirlas (mover un punto a otro camión). Penalizar es bajarles la calificación según cuánto se pasaron. SIRUGA primero repara y, si no puede, penaliza.

**Heurística.** Una regla práctica que da una solución razonable rápido, sin garantía de ser la mejor. SIRUGA usa la del **vecino más cercano**: el camión siempre va al punto más cercano que le quepa.

**Metaheurística.** Un método general para buscar buenas soluciones en problemas enormes. El algoritmo genético es una.

---

# Parte 2 · El proyecto

## 1. La problemática

En Suchiapa hay que recoger la basura de muchos puntos con una flota de camiones de distintos tamaños, que salen de un solo depósito y deben regresar antes de que termine la jornada. La pregunta es:

> ¿Qué camiones conviene enviar, qué puntos recoge cada uno, en qué orden y a qué hora sale, para gastar el menor tiempo, dinero y kilómetros posibles, sin pasarse de la capacidad de ningún camión y regresando todos a tiempo?

En términos técnicos es un **TD-CVRP**: problema de ruteo de vehículos con capacidad (*CVRP*) y dependiente del tiempo (*TD*, *time-dependent*), porque el tráfico hace que el mismo recorrido tarde distinto según la hora. Además la flota es heterogénea (camiones distintos) y la basura de un punto no se puede dividir entre dos camiones.

Por qué es difícil: los problemas de ruteo con capacidad son **NP-difíciles**. No se conoce ningún método que encuentre siempre la mejor solución en un tiempo razonable cuando crecen los puntos. Por eso se usa una metaheurística, y por eso el grafo dice explícitamente que **no se garantiza el óptimo global**: se reportan las mejores soluciones válidas encontradas.

## 2. La base de conocimiento

La base de conocimiento está en el grafo, en la sección `knowledge_base`. Tiene dos partes:

**Hechos (BC-H01 a BC-H14).** Lo que se da por cierto del mundo. Algunos ejemplos:

- Hay un solo depósito, de ahí salen y ahí regresan los camiones (BC-H01).
- Ir de A a B puede tardar distinto que ir de B a A, por los sentidos de las calles (BC-H04).
- El día se divide en franjas y cada franja tiene un factor de lentitud (BC-H05).
- Cargar un punto tarda 3 minutos más 1 minuto por cada 100 kg (BC-H12).
- El diésel cuesta 26 pesos por litro (BC-H13).
- La zona es Suchiapa, dentro de la cobertura de Valhalla (BC-H14).

**Reglas (BC-R01 a BC-R21).** Las reglas «si… entonces…» que el sistema aplica. Las más importantes para la defensa:

- **BC-R01:** cada punto debe estar en la ruta de exactamente un camión enviado.
- **BC-R02:** si un camión lleva más basura que su capacidad, la solución no es válida.
- **BC-R05:** si un camión regresa después del cierre, la solución no es válida.
- **BC-R06:** el tiempo de un tramo es el tiempo sin tráfico por el factor de la franja; si cruza de una franja a otra, se calcula por partes.
- **BC-R07:** más carga, más combustible por kilómetro.
- **BC-R13:** siempre se conserva la mejor solución encontrada (elitismo).
- **BC-R15:** una solución válida siempre le gana a una inválida.
- **BC-R17:** la hora de salida es la de menor duración que regresa a tiempo.
- **BC-R21:** las tres mejores soluciones deben repartir los puntos de forma distinta.

Dónde viven en el código: las reglas de validez están en `backend/siruga/validacion.py` (antes de correr) y en `evaluacion.py` (al calificar). Las de tiempo y tráfico, en `simulacion.py` y `decodificador.py`. Las del algoritmo, en `genetico/`.

## 3. Variables de decisión

Son **lo que el algoritmo decide**. Hay tres:

**1. La ruta de cada camión: qué puntos visita y en qué orden.** Formalmente se escribe con tres variables:
- `x_ij`: vale 1 si el punto j le toca al camión i.
- `p_ij`: la posición del punto j en la ruta del camión i.
- `y_iab`: vale 1 si el camión i va directo de a a b.

**2. Qué camiones se envían** (`u_i`): 1 si el camión sale, 0 si se queda.

**3. La hora de salida de cada camión enviado** (`h_i`): una de las 13 permitidas.

Dónde están:
- `x_ij`, `p_ij` y `u_i` están **dentro del cromosoma**. Que un punto esté en el bloque de V5 es `x`; su posición en el bloque es `p`; que V5 tenga bloque es `u = 1`.
- `y_iab` no se guarda: se deduce de leer el bloque en orden.
- `h_i` **no está en el cromosoma**: la calcula el decodificador cada vez que se evalúa una solución.

En la interfaz se ven en Resultados: los camiones enviados, sus puntos y la hora «salida → regreso» de cada tarjeta.

## 4. Variables de optimización

Son **lo que se quiere hacer pequeño**. También son tres:

- **Tiempo total (T), en minutos.** La suma, camión por camión, de su hora de regreso menos su hora de salida: manejo con tráfico más tiempo de servicio. Ojo: es la **suma** de todos los camiones, no el reloj del día. Por eso puede decir «34 h 45 min» aunque la jornada sea de 8 horas: son 5 camiones trabajando a la vez.
- **Costo total (C), en pesos.** Costo fijo por cada camión enviado + diésel (que depende de los kilómetros y de cuánta carga lleva en cada tramo) + pago de la tripulación por hora.
- **Distancia total (D), en kilómetros.** Todo lo que recorre la flota.

Dónde están: se calculan en `evaluacion.py` (función `totales`) con ayuda de `simulacion.py`. En la interfaz son las cuatro tarjetas de arriba en Resultados (tiempo, costo, distancia y camiones enviados).

Una forma clara de decirlo al profesor: **las variables de decisión son las palancas; las de optimización son los marcadores**.

## 5. La función de aptitud

### Qué calcula

Primero se combina todo en una calificación **F** (más baja es mejor):

```
F = w_t · T / T_ref  +  w_c · C / C_ref  +  w_d · D / D_ref
```

Luego se convierte en aptitud **A** (más alta es mejor):

```
A = 1 / (1 + F)
```

### Contra qué comparamos

Tiempo, costo y distancia están en unidades distintas (minutos, pesos, kilómetros). No se pueden sumar directamente: sería sumar manzanas con naranjas, y el costo, que vale miles, aplastaría a la distancia, que vale decenas.

Por eso cada uno se **divide entre una referencia**: el tiempo, costo y distancia de una solución hecha con la heurística del **vecino más cercano** para ese mismo escenario. Esa solución se calcula una sola vez al empezar y no cambia durante la corrida.

Así, cada término dice «cuántas veces la referencia»:
- `T / T_ref = 0.9` significa «10 % menos tiempo que la heurística».

### Para qué sirve

Con pesos que suman 1, la solución de referencia tiene F = 1 exactamente y, por lo tanto, **A = 0.5**. Eso da una lectura muy útil:

- **A mayor que 0.5:** el algoritmo encontró algo mejor que la heurística simple.
- **A igual a 0.5:** quedó igual.
- **A menor que 0.5:** quedó peor.

Para traducir una aptitud a «qué tanto mejor», se despeja: **F = 1/A − 1**.

| Aptitud | F | Lectura |
|---|---|---|
| 0.556 | 0.80 | 20 % mejor que la heurística, en la calificación combinada |
| 0.523 | 0.91 | 9 % mejor |
| 0.503 | 0.99 | apenas 1 % mejor |

Esto explica por qué las aptitudes siempre rondan 0.5: es la escala, no un defecto.

**Cuidado, esto es importante:** la aptitud **no se compara entre escenarios distintos**. Cada escenario tiene su propia referencia. Un 0.503 en un escenario con puntos muy lejanos no es «peor» que un 0.556 en otro: solo dice que en ese escenario había menos margen para mejorar a la heurística.

### Las soluciones inválidas

A una solución inválida se le suma un castigo:

```
F_pen = F + λ · V        con λ = 10
V = (kg de más ÷ capacidad del camión) + (minutos de retraso ÷ 60)
```

Pero además existe la **regla de factibilidad** (BC-R15): al comparar, toda válida gana a toda inválida, sin importar la aptitud. Entre válidas gana la de menor F; entre inválidas, la de menor F penalizada.

## 6. El ciclo completo de la evolución

Este es el diagrama de clase, con lo que hace SIRUGA en cada caja:

```
Inicialización + parametrización
        ↓
Generación de P₀ (200 individuos, todos evaluados)
        ↓
  ┌──────────────────────────────────────────────┐
  │  Emparejamiento → Cruza (Dᵢ) → Mutación (D̃ᵢ) │
  │        ↑                          ↓           │
  │      Poda  ←───  Pᵢ = Pᵢ₋₁ ∪ D̃ᵢ               │
  └──────────────────────────────────────────────┘
```

Las dos reglas de la diapositiva se cumplen:

1. **Todo individuo se evalúa al ser generado.** En el código, la función `individuo()` de `genetico/algoritmo.py` repara y evalúa cada solución en el momento en que nace, tanto en P₀ como en los hijos.
2. **Las métricas se calculan al establecer Pᵢ.** Mejor, promedio y peor aptitud se miden sobre padres e hijos juntos, después de la mutación y antes de la poda.

### Fase 0 · Inicialización y parametrización

Se leen los datos del escenario: depósito, puntos y basura, camiones, jornada, tráfico, costos, pesos y parámetros del algoritmo. Se valida que el escenario sea posible: que la basura total quepa en la flota, que ningún punto tenga más basura que el camión más grande, que cada punto se pueda visitar ida y vuelta antes del cierre, y que el tráfico cubra las 24 horas. Se piden a Valhalla las distancias y tiempos reales por calle entre todos los pares de ubicaciones. Se calcula la solución de referencia del vecino más cercano.

### Fase 1 · Generación de P₀

Se crean 200 individuos:

- **El 20 % (40)** con la heurística del vecino más cercano, cambiando el orden de los camiones y el primer punto para que no salgan iguales. Son soluciones razonables desde el inicio.
- **El 80 % (160)** al azar: se revuelven los puntos y se reparten llenando camiones elegidos al azar sin pasar su capacidad.

Cada uno se repara y evalúa. Mezclar ambos tipos da un buen punto de partida sin perder variedad.

### Fase 2 · Emparejamiento

Se eligen 200 padres con **torneo de 3**: se toman 3 individuos al azar de la población y gana el mejor según la regla de factibilidad. Se repite 200 veces, así que un individuo bueno puede ser padre varias veces. Luego se forman parejas en orden: el 1 con el 2, el 3 con el 4, y así hasta 100 parejas.

### Fase 3 · Cruza → Dᵢ

Cada pareja se cruza con probabilidad **0.85**. La cruza es **por rutas**:

1. El hijo empieza como copia del padre A.
2. Se elige al azar una ruta completa del padre B, con su camión.
3. Se quitan del hijo los puntos de esa ruta (para no repetirlos).
4. Se mete la ruta de B en el hijo.
5. Los puntos que quedaron sueltos se reinsertan donde menos aumenten la distancia, en un camión con espacio. Si no caben, se envía el camión libre más grande.
6. Se generan dos hijos, intercambiando el papel de los padres.

Si no hay cruza (el 15 % de las veces), los hijos son copias de los padres. El conjunto de hijos es **Dᵢ**.

Por qué por rutas: una ruta completa es un «bloque bueno» que vale la pena heredar entero. Cruzar punto por punto rompería rutas buenas y casi siempre produciría hijos inválidos.

### Fase 4 · Mutación → D̃ᵢ

Cada hijo se muta con probabilidad **0.20**. Se aplica uno de cuatro tipos, elegido al azar con la misma probabilidad:

- **M1 · Intercambio:** cambia de lugar dos puntos de la misma ruta (es el operador del material de clase).
- **M2 · Inversión de tramo:** invierte el orden de un pedazo de ruta.
- **M3 · Reubicación:** mueve un punto a otra ruta, donde menos aumente la distancia.
- **M4 · Enviar o retirar camión:** un camión deja de salir y sus puntos se reparten, o un camión libre toma la mitad de la ruta más larga.

Después, cada hijo mutado se **repara** (si un camión se pasó de capacidad o regresa tarde, se mueven puntos) y se **evalúa** (el decodificador elige las horas de salida). Así queda **D̃ᵢ**.

### Fase 5 · La ecuación recursiva: Pᵢ = Pᵢ₋₁ ∪ D̃ᵢ

Esta ecuación dice: **la población de esta generación es la población anterior unida con los hijos mutados**. Padres e hijos compiten juntos.

Está en el código, en `backend/siruga/genetico/algoritmo.py`, función `optimizar`:

```python
juntos = poblacion + hijos            # Pᵢ = Pᵢ₋₁ ∪ D̃ᵢ  (hasta 400 individuos)
if al_generar:
    al_generar(g, juntos)             # aquí se miden mejor, promedio y peor
...
poblacion = podar(inst, juntos, tamano, rng)   # poda: vuelve a 200
```

Es recursiva porque cada población se define con la anterior: P₁ usa P₀, P₂ usa P₁, y así 500 veces. A este esquema se le llama **(μ + λ)**: μ = 200 padres más λ = 200 hijos (esta λ es de la notación clásica, no la de la penalización).

### Fase 6 · Poda

De los hasta 400 individuos de Pᵢ:

1. Se eliminan los **repetidos**. Dos soluciones son la misma si tienen las mismas rutas hechas por camiones equivalentes, sin importar el orden de los bloques (BC-R19).
2. Se ordenan con la regla de factibilidad y se quedan **los 200 mejores**.
3. Si quedaron menos de 200 distintos, se completan con individuos nuevos al azar.

Como padres e hijos compiten juntos, el mejor nunca se pierde. Ese es el elitismo.

### En paralelo · El archivo de las mejores

Cada generación, los hijos válidos se ofrecen a un **archivo** aparte que guarda hasta **1000** soluciones válidas, una por cada forma distinta de repartir los puntos (empezó en 30 y pasó a 300 y luego a 1000; la sección 14 explica por qué). De ahí salen, al final, las tres mejores.

### Fin

Al terminar las 500 generaciones se eligen las tres mejores del archivo (ver la sección 14), se piden a Valhalla las geometrías de las rutas para dibujarlas en el mapa, y se muestran los resultados.

En números: 200 individuos × 500 generaciones son unas **100,000 evaluaciones**. Con la demo de 46 puntos tarda unos 16 segundos.

## 7. Cómo interpretar las gráficas

### Evolución de aptitud

- **Eje horizontal:** la generación.
- **Eje vertical:** la aptitud (más alto es mejor).
- Cada punto se mide sobre Pᵢ = Pᵢ₋₁ ∪ D̃ᵢ, antes de la poda.

Las tres líneas:

- **Mejor (negra, gruesa).** La aptitud del mejor individuo. **Nunca baja** gracias al elitismo. Sube a saltos al inicio y luego se aplana. Empieza ya alta porque el 20 % de P₀ viene de la heurística.
- **Promedio (gris, continua).** La aptitud media de toda la población. Sube y **se acerca a la mejor**: eso es la **convergencia**, la población se parece cada vez más a su mejor individuo.
- **Peor (gris, punteada).** El peor individuo. Es **irregular** a propósito: ahí caen los hijos malos y las soluciones inválidas penalizadas. Si se acerca a 0, hay soluciones inválidas con mucho castigo en la población. El grafo lo documenta como esperado (RA-44).
- **Si la Peor «salta» entre casi 0 y casi la Promedio** (dientes de sierra), no es un error: en las generaciones en que la mutación produjo al menos un hijo inválido, la Peor cae a ≈ 0.01 (castigo λ = 10); en las que no, la Peor es el peor hijo válido (≈ 0.45). Con una probabilidad de mutación alta (por ejemplo 0.4) pasa más a menudo.

Cómo leer la forma:

- **Subida rápida y luego plana:** el algoritmo encontró pronto una zona buena y después solo refina. Es lo normal.
- **Promedio pegado a la mejor:** la población convergió. Ya no hay mucha variedad para seguir mejorando.
- **Plana desde muy temprano:** quizá sobran generaciones para ese escenario.

**Eje acercado.** Por defecto, el eje vertical se acerca a los datos para que se vean las diferencias. La nota «Eje acercado» lo avisa, y el botón «Ver desde 0» muestra la escala completa. Así nadie puede decir que la escala engaña.

**Eje partido (Tareas 06 y 06b).** Con una Peor muy lejos de la Mejor y la Promedio, un solo eje las aplasta: Mejor y Promedio quedaban pegadas y la Promedio casi no se veía. Con eje partido, cada línea va en su banda con su propia escala: Mejor y Promedio arriba, Peor abajo. La nota del pie dice «Eje partido» y, al pasar el cursor, «escalas distintas».

Por qué es honesto y no maquillaje:
- **Los datos no cambian.** Solo cambia el dibujo. Hay pruebas con datos congelados y `git diff` vacío en motor y datos. El cuadro del cursor muestra el valor real de cada generación.
- **Se puede ver sin partir.** «Ver desde 0» muestra todo con una sola escala, y la descarga en PNG sale como se ve.
- **Se parte solo cuando hace falta.** La regla es `UMBRAL_PEOR = 0.3`: si quitar la Peor deja un eje de menos del 30 % de su alto, la Peor está lejos y no define el eje. Con 0.5 también se partían ejemplos que no lo necesitaban. Es una decisión de diseño, no un dato medido.
- **El 0.52 repetido es normal.** Cada banda se calcula aparte (mínimo o máximo con margen del 12 %, redondeado a 0.01 hacia afuera) y dos escalas pueden terminar en el mismo número. Cada línea se lee con su banda.
- **La marca de en medio (0.53)** se muestra en la banda de arriba; en la de abajo solo llevan número los extremos.
- **Por qué la Peor salta como sierra:** con mutación alta (0.4 en el escenario de 49 puntos), en muchas generaciones nace al menos un hijo inválido y la Peor cae a ≈ 0.01 (castigo λ = 10); en las otras, la Peor es el peor hijo válido (≈ 0.45). La Peor se mide después de mutar y antes de podar, por eso incluye hijos penalizados.
- **Límites que decimos antes de que pregunten:** la decimación de la gráfica a 150 puntos (lttb) exagera la oscilación de la Promedio (medido, no se cambió); en la demo en vivo el eje puede verse partido un instante en las primeras generaciones y volver a uno solo; y el cambio de la Tarea 13 de la gráfica invirtió una regla de la 06b (antes, si las bandas se tocaban, un solo eje).

### Comparar las 3 soluciones

Barras de tiempo, costo y distancia de cada solución, más una tabla donde el mejor valor de cada fila se resalta. Sirve para ver que la solución 1 puede no ganar en todo: gana en la **combinación** con los pesos elegidos. Otra puede tener menos kilómetros, pero costar más.

## 8. La ubicación de los puntos

### Puntos lejos del depósito

- Las rutas son más **largas**: más kilómetros, más diésel y más tiempo.
- Se acercan al **cierre de las 14:00**, y eso obliga a salir temprano, aunque sea en hora pico. En tu escenario de 41 puntos dispersos, varios camiones salen a las 06:00 y V10 regresa exactamente a las 14:00: el cierre está apretando.
- Se necesitan **más camiones**, aunque la basura quepa en menos, porque un solo camión no alcanza a recorrer todo a tiempo. Eso dispara el costo fijo.
- Queda **poco margen para mejorar a la heurística**: si cada grupo de puntos lejanos necesita su propio camión, la estructura de la solución casi está forzada. Por eso tu escenario lejano dio aptitud 0.503, apenas 1 % mejor que la referencia.

### Puntos cerca del depósito

- Rutas cortas, baratas y con mucho tiempo libre antes del cierre.
- Pocos camiones bastan.
- La hora de salida casi siempre termina en las **09:00**, porque así se evita la hora pico de 07:00 a 09:00 y de todas formas sobra tiempo. Eso hace que la decisión de la hora sea casi trivial. El grafo lo registra como riesgo (RA-22), y por eso la demo se calibró en la Tarea 05 con 46 puntos: se midió que, saliendo a las 09:00, al menos una ruta regresaría tarde en las 5 semillas probadas.

### Muchos puntos

- El número de soluciones posibles **explota**.
- Más tiempo de servicio total (cada punto suma al menos 3 minutos).
- Más camiones necesarios y más tiempo de cómputo por generación.
- Puede necesitar más generaciones o una población más grande para converger bien.

### Pocos puntos

- El problema es pequeño: el algoritmo converge en pocas generaciones.
- Aparecen muchas soluciones repetidas (la poda las elimina).
- Puede que no existan **tres** repartos realmente distintos: entonces salen solo 1 o 2 soluciones.
- Con muy pocos puntos, un algoritmo genético es excesivo: un método exacto lo resolvería. Vale la pena decirlo si lo preguntan.

### Por qué el sistema pide puntos sobre calles

El algoritmo no mide distancias en línea recta, sino **por la red de calles** (Valhalla, con datos de OpenStreetMap). Valhalla **acerca cada punto a la calle más cercana** y calcula desde ahí; el tramo entre el marcador y la calle **no entra** en la distancia, el tiempo ni el costo. Por eso:

- **Entre más cerca de una calle esté el punto, más exactos son los resultados.** Si está lejos, el sistema da un número que parece válido pero es más bajo que la realidad.
- **Un punto lejos puede quedar en la calle equivocada**, la más cercana y no la que se quería atender, o en una calle sin conexión (error 170 de Valhalla).

Lo medimos en este proyecto:

- **Depósito:** con el mapa recortado, Valhalla lo movió a una calle a **7,442 m** y las rutas salían de ahí (Tarea 09).
- **Puntos fuera del mapa:** antes de ampliar la zona, Valhalla los movía hasta 17 km. Al corregirlo, la distancia de la Solución 1 del escenario de 42 puntos pasó de **711 a 1,815 km** (2.5 veces; Tarea 10).

Qué hace la interfaz (Tareas 09 a 11), **sin imponerlo**:

1. Dibuja las **calles** de Suchiapa para colocar los puntos encima.
2. Al colocar o mover un punto muestra en vivo «a N m de la calle» y, si pasa de **100 m**, lo marca con un aviso. **No bloquea**: el usuario decide.
3. Dibuja un tramo punteado «Acceso sin calle» cuando la ruta no llega al marcador, para que lo que no se cobra quede a la vista.
4. **Sí bloquea** los puntos fuera del mapa de Valhalla, porque ahí el resultado no sería fiel.

Respuesta para el profesor: «Es fidelidad del modelo. Lo que optimiza el algoritmo, la distancia por calles, debe coincidir con lo que recorrería el camión, que se detiene en la calle frente al punto. No es una restricción del algoritmo genético: funciona con cualquier punto. Es un control de calidad de los datos de entrada, y lo comunicamos con avisos.»

Límites honestos: el umbral de 100 m es una decisión de diseño, no está calibrado; la red de calles del aviso no es idéntica a la de Valhalla (hasta 954 m de diferencia en algunos puntos) y solo cubre Suchiapa con 2 km de margen; y no medimos una curva de cuánto se subestima el costo según la distancia a la calle.

## 9. El tráfico

### Por qué existe

Sin tráfico, la hora de salida no importaría: el mismo recorrido tardaría lo mismo a cualquier hora. Con tráfico, el problema se vuelve **dependiente del tiempo**, que es lo que lo hace realista y lo que justifica la «TD» de TD-CVRP. Obliga a decidir entre:

- Salir temprano, en hora pico, con más tiempo disponible.
- Salir a las 09:00, más rápido, pero con menos margen antes del cierre.
- Partir la ruta y enviar otro camión, que cuesta su costo fijo.

### Cómo funciona

El día se divide en 8 franjas, y cada una tiene un factor que **multiplica el tiempo sin tráfico**:

- 00:00–06:00: **1.00** (madrugada, flujo libre).
- 06:00–07:00: **1.15** (inicio de actividad).
- 07:00–09:00: **1.55** (hora pico: entrada a escuelas y trabajos).
- 09:00–13:00: **1.20** (actividad comercial).
- 13:00–15:00: **1.40** (salida de escuelas y comida).
- 15:00–18:00: **1.20** (tarde).
- 18:00–20:00: **1.50** (hora pico vespertina).
- 20:00–24:00: **1.05** (noche).

Un factor de 1.55 significa que un tramo tarda **55 % más** que sin tráfico.

Si un tramo empieza en una franja y termina en otra, se calcula **por partes**: lo que alcanza a recorrer en la primera franja con su factor, y el resto con el factor de la siguiente. Así se respeta la propiedad **FIFO**: salir más tarde nunca hace llegar antes.

Limitaciones que hay que decir con honestidad:

- Los factores son **valores de referencia**, no medidos en Suchiapa.
- Son **iguales para todas las calles**.
- El camino entre dos puntos **no cambia con la hora**: el tráfico solo cambia cuánto tarda.

## 10. Probabilidades de cruza (0.85) y de mutación (0.20)

### De dónde salen

Son **decisiones del equipo** registradas en el grafo, no valores medidos con experimentos. La forma honesta de defenderlas:

- **Cruza 0.85:** está dentro del rango que se suele recomendar para la cruza (aproximadamente 0.6 a 0.9). Se quiere que la mayoría de los hijos mezclen a sus padres, porque la cruza por rutas es el operador principal: hereda rutas completas que ya funcionan.
- **Mutación 0.20:** en SIRUGA la probabilidad es **por individuo**, no por gen. Cada mutación es un solo movimiento (intercambiar, invertir, reubicar o enviar/retirar un camión). Con 0.20, uno de cada cinco hijos recibe un cambio. Es suficiente para mantener variedad sin convertir la búsqueda en algo al azar.

### Qué pasa si suben o bajan

**Si sube la cruza (hacia 1):**
- Casi todos los hijos son mezclas.
- La población converge más rápido. Puede estancarse antes en una solución que no es la mejor.

**Si baja la cruza (hacia 0):**
- Muchos hijos son copias de sus padres.
- En la poda, esas copias se eliminan por repetidas: la búsqueda avanza más lento y depende casi solo de la mutación.

**Si sube la mutación:**
- Más exploración y más variedad.
- El promedio se separa más de la mejor.
- Converge más lento.
- Con valores muy altos, se parece a una búsqueda al azar. Gracias al elitismo, nunca se pierde la mejor, así que subirla es menos riesgoso que en otros algoritmos.

**Si baja la mutación:**
- Menos variedad.
- La población converge rápido y puede quedarse atorada.

Una respuesta corta para la exposición: **la cruza aprovecha lo que ya funciona; la mutación busca lo que nadie ha probado**.

## 11. Los pesos de tiempo, costo y distancia

### Qué implica subir cada uno

**Más peso al tiempo:**
- Se favorecen rutas con menos duración total.
- Tiende a evitar la hora pico y a acortar las rutas.

**Más peso al costo:**
- Se favorece enviar **menos camiones**, porque cada uno cuesta entre 900 y 1,600 pesos solo por salir.
- Se favorecen camiones más baratos y rutas con menos diésel.

**Más peso a la distancia:**
- Se favorecen los kilómetros mínimos, aunque se use un camión más caro o se salga en hora pico.

Por defecto los tres pesan **un tercio** (BC-H09): misma importancia, por decisión del equipo.

### Por qué deben sumar 1

1. **Para que la escala tenga sentido.** Con pesos que suman 1, la solución de referencia vale F = 1 y A = 0.5. Eso permite leer «A > 0.5 = mejor que la heurística».
2. **Para que λ = 10 siga calibrado.** El castigo está pensado contra un F cercano a 1. Si los pesos sumaran 3, F valdría cerca de 3 y el castigo pesaría tres veces menos en proporción.
3. **Para que cada peso se lea como un porcentaje de importancia:** 0.5 / 0.3 / 0.2 se lee directamente como «la mitad, casi un tercio y una quinta parte».

Dato honesto: multiplicar todos los pesos por el mismo número **no cambia cuál solución válida es mejor**, solo la escala. La suma 1 es una convención para que los números sean legibles y el castigo esté calibrado. La interfaz ajusta los otros dos pesos automáticamente para que la suma siga en 1.

## 12. Muchos camiones y pocos camiones

### Muchos camiones disponibles

- El algoritmo tiene **más opciones**, pero **no está obligado a usarlos**: decide cuáles salen (`u_i`). Un camión que no sale cuesta 0.
- Por el costo fijo, normalmente envía pocos. En tu captura: «5 de 13».
- El espacio de búsqueda crece (más formas de asignar puntos), así que puede tardar un poco más en converger.
- Camiones con las mismas características se consideran equivalentes (BC-R19): cambiar V2 por V5 si son iguales no cuenta como otra solución.

### Pocos camiones

- Si su capacidad total no alcanza para toda la basura: **escenario imposible**. Se detecta antes de correr y se avisa (BC-R10).
- Si alcanza, pero cada camión tiene que hacer rutas muy largas: puede no haber forma de regresar a las 14:00. El algoritmo termina con **«no se encontró solución válida»** y muestra la mejor que encontró, con los minutos de retraso. Esto se probó en la Tarea 05.
- Rutas más cargadas: más diésel por kilómetro (BC-R07).

## 13. Por qué λ = 10 y por qué un torneo de 3

### λ = 10

**El razonamiento (del grafo):** por la normalización, una solución buena tiene F cerca de 1. Con λ = 10, pasarse aunque sea un 10 % de la capacidad o 6 minutos del cierre ya suma un castigo de 1, del mismo tamaño que toda la calificación de una solución normal. Así, una inválida queda claramente por debajo de las válidas comparables.

**Lo que mostró el experimento (Tarea 05):** con λ = 1, 10 y 100, los resultados fueron **exactamente iguales**. Tiene sentido: la regla de factibilidad ya hace que toda válida gane a toda inválida, y λ solo ordena a las inválidas entre ellas. En la demo, las 45 corridas terminaron con solución válida, así que λ casi no tuvo trabajo.

**Cómo defenderlo:** «λ se eligió para que el castigo sea del mismo orden que la calificación normal. En la práctica, quien protege que no gane una inválida es la regla de factibilidad; λ solo importa cuando compiten soluciones inválidas, por ejemplo en escenarios donde casi no caben los camiones o el cierre es muy apretado.»

### Torneo de 3

**Por qué torneo y no ruleta (este es el argumento fuerte):** la ruleta reparte la probabilidad según el valor de la aptitud, así que depende de la escala. Con aptitudes que rondan 0.5 a 0.55, todas tendrían casi la misma probabilidad y no habría presión de selección. Además, la ruleta no sabe aplicar la regla «válida siempre gana». El torneo solo necesita saber **cuál es mejor**, y por eso funciona directamente con la regla de factibilidad.

**Por qué 3:** es una **convención** registrada como decisión en el grafo. Da una presión moderada: el peor individuo nunca gana un torneo, pero uno mediano sí puede ganar a veces, y eso conserva variedad.

**Lo que mostró el experimento (5 semillas, demo de 46 puntos):**

- Torneo 2: aptitud media 0.5223.
- Torneo 3: 0.5220.
- Torneo 5: 0.5229.

La diferencia más grande (0.0009) es **menor que la variación entre semillas**. Con estos datos no se puede decir que uno sea mejor que otro. El torneo 5 salió un poco más alto, pero también es más presión, y eso acelera la convergencia: el promedio se pegaría todavía más a la mejor.

**Cómo defenderlo:** «Es una convención razonable. Lo probamos con 2, 3 y 5 y la diferencia no fue significativa.»

## 14. Las tres mejores soluciones

### La regla: distintas de verdad

Las tres soluciones salen del **archivo de las mejores**, no de la población. Se baja por la lista ordenada por aptitud y se toma una candidata solo si **reparte los puntos de otra forma**: debe mover de camión al menos el **20 % de los puntos** (nunca menos de 3) frente a cada una ya elegida. Reordenar paradas o cambiar un camión por otro equivalente no cuenta (BC-R19 y BC-R21). Con 42 puntos el mínimo es 8; con 49, 10.

### Por qué antes se parecían y qué se ajustó

Todo está medido, antes y después, con semillas fijas, en `docs/diversidad-de-soluciones.md`.

1. **Diagnóstico (Tarea 07).** La población converge a 1 o 2 repartos hacia la generación 50, así que las alternativas solo pueden salir de lo que se guardó durante la búsqueda. El archivo guardaba solo 30 candidatas, casi todas retoques de la mejor (56 % movían un solo punto), y el mínimo era 3 puntos fijo.
2. **Primer ajuste (Tarea 08).** Archivo de **30 → 300** y mínimo **proporcional del 20 %**. Entre pares de soluciones se movían 4.8 puntos y pasaron a **10.1**; compartían el 71 % de los tramos y pasaron al 44 %, con solo 0.42 % de pérdida media de aptitud.
3. **Con más puntos volvió el problema (Tarea 12).** Se midieron 20, 30, 42, 49, 55 y 69 puntos, 10 semillas cada uno. Con más puntos y camiones, el archivo de 300 se llenaba de vecinas casi iguales de la mejor: con 69 puntos **ninguna** candidata movía el mínimo y salía 1 sola solución. También la zona ampliada del mapa influyó: los mismos 42 puntos daban 3.0 soluciones con el mapa viejo y 1.6 con el nuevo.
4. **Segundo ajuste (Tarea 13).** Archivo de **300 → 1000**. Soluciones en promedio: 42 puntos **1.6 → 3.0**; 49 puntos **2.6 → 3.0**; 69 puntos **1.0 → 2.3**. Entre pares se mueven de 8 a 16 puntos. El tiempo del motor sube 6 % (dentro del ruido) y la memoria 14 MB.

### Lo que probamos y descartamos

- **Bajar el mínimo al 12 %:** salían 3 soluciones casi siempre, pero separadas por solo 5 puntos y casi iguales en el mapa. Se revirtió.
- **Archivo con nichos:** 3.2 veces más lento y 2.27 % de pérdida de aptitud.

### Cómo defenderlo

- **El óptimo no cambia.** La Solución 1 fue la misma en las 10 semillas de los tres tamaños. No se tocó la función de aptitud ni el algoritmo: solo cuántas candidatas se guardan.
- **La 2 y la 3 son alternativas, no empates.** Pierden en promedio 0.6–0.9 % de aptitud (hasta 1.85 %). Sirven si un camión se descompone o hay un motivo operativo para preferir otro reparto.
- **La regla promete distintas, no tres.** Si no hay tres repartos válidos lo bastante distintos, salen 1 o 2 y el botón «Comparar» lo explica. Con 69 puntos pasa en 2 de 10 corridas.
- **Límites:** los escenarios de 55 y 69 puntos de la medición se generaron (sobre calles reales); la relación con `puntos × (camiones − 1)` es una correlación. Atacar la convergencia temprana (islas, penalizar repartos repetidos) queda como trabajo futuro.

### ¿Cuándo selecciona más de tres?

Hay que separar tres cosas que se llaman «seleccionar»:

- **En cada generación**, el algoritmo selecciona padres por torneo y conserva tantos sobrevivientes como el tamaño de la población. Siempre son muchos más de tres.
- **El archivo** guarda hasta **1000** soluciones válidas, una por reparto distinto.
- **Las que se muestran** son **como máximo 3**, porque así está definido en el contrato. Mostrar más requeriría cambiar el contrato y la interfaz.

## 15. ¿Por qué parece que las rutas no pasan por todos los puntos?

**Sí pasan por todos.** En tu captura de la Solución 1, los camiones enviados recogen 6 + 5 + 7 + 15 + 8 = **41 puntos**, exactamente los 41 del escenario. La regla BC-R01 lo exige y el motor lo comprueba.

Lo que se ve tiene dos explicaciones probables:

1. **El punto no está sobre una calle.** El punto se dibuja donde hiciste clic, pero un camión solo puede circular por calles. Valhalla **mueve el punto a la calle más cercana** y la ruta llega ahí. Si colocaste un punto en un terreno sin calles, la ruta pasa por la calle más próxima, que puede estar a cientos de metros. En tu escenario hay puntos alejados de la mancha urbana, y ahí es donde más se nota.
2. **El mapa de fondo no muestra todas las calles.** Valhalla usa datos de OpenStreetMap, que incluyen caminos rurales y brechas que el mapa de fondo de Esri no dibuja. Entonces una ruta puede verse «por el campo» aunque vaya por un camino real.

Desde las Tareas 09 a 11 esto **ya se avisa** (ver «Por qué el sistema pide puntos sobre calles», sección 8): cada punto muestra su ID y el color de su camión, el tramo punteado «Acceso sin calle» une el marcador con la calle donde se detiene el camión, y al colocar un punto se ve a cuántos metros queda de la calle. Respuesta para el profesor: «Todos los puntos se atienden. Cuando un punto no está sobre una calle, el camión lo atiende desde la calle más cercana, y el mapa dibuja ese tramo.»

Para comprobarlo antes de exponer: acerca el mapa a uno de esos puntos y mira si la ruta pasa por la calle más cercana a él.

## 16. Preguntas difíciles que podría hacer el profesor

**«¿Cómo saben que su solución es buena si no conocen la óptima?»**
Se compara contra una referencia: la heurística del vecino más cercano. Una aptitud mayor que 0.5 significa que el algoritmo la superó. No se compara contra el óptimo porque, para este tamaño, calcularlo es impráctico. Sería un trabajo futuro compararlo con un solucionador como OR-Tools.

**«¿Por qué un algoritmo genético y no un método exacto?»**
El problema es NP-difícil y tiene tráfico que cambia con la hora, decisión de qué camiones salen y flota distinta. Un método exacto funcionaría con pocos puntos, pero su tiempo crece de forma explosiva.

**«¿Por qué no otra metaheurística, como recocido simulado o búsqueda tabú?»**
También funcionarían. El genético tiene dos ventajas aquí: trabaja con una población (y de ahí salen varias soluciones distintas para comparar) y su cruza por rutas hereda rutas completas que ya funcionan. Además, es el método de la materia.

**«Si corro dos veces, ¿me da lo mismo?»**
No necesariamente. Es un método con azar. Para el experimento se fijaron semillas y la variación entre semillas fue de alrededor de 0.001 de aptitud. La interfaz no fija semilla, así que cada corrida puede variar un poco.

**«¿Por qué 500 generaciones?»**
Es un criterio de paro de presupuesto fijo, del grafo. En las gráficas se ve que la mejor se estabiliza mucho antes, en las primeras decenas o cientos de generaciones según el escenario. 500 deja margen. Un criterio de paro por estancamiento sería una mejora.

**«¿Por qué 200 individuos?»**
Es un equilibrio entre variedad y tiempo. 200 × 500 son unas 100,000 evaluaciones, que con la demo tarda unos 16 segundos.

**«¿La mejor puede bajar?»**
Con las pruebas que hicimos, nunca bajó. Pero, siendo precisos, el promedio incluye soluciones inválidas con su aptitud castigada, y en teoría una inválida podría tener aptitud numérica más alta que la mejor válida. Es una propiedad **observada en todas las corridas**, no garantizada matemáticamente.

**«¿Por qué suma ponderada y no un frente de Pareto?»**
Se eligió suma ponderada por simplicidad y para entregar una respuesta concreta. Su límite es que no puede encontrar ciertas soluciones de compromiso. Un frente de Pareto quedó fuera del alcance por decisión.

**«¿El tiempo total es el tiempo de la jornada?»**
No. Es la suma de las duraciones de todos los camiones. Si 5 camiones trabajan 7 horas cada uno, el total es 35 horas aunque el día dure 8.

**«¿Los datos de tráfico y costos son reales?»**
Las calles y las distancias sí son reales (OpenStreetMap a través de Valhalla). Los factores de tráfico, los consumos y los costos son **valores de referencia razonables**, no medidos en campo. Están declarados como supuestos en el grafo.

**«¿Por qué la hora de salida no es un gen?»**
Porque, dada una ruta, la mejor hora se puede calcular exactamente probando las 13 opciones. Los camiones no se afectan entre sí, así que la elección de uno no cambia la de otro. Hacerla evolucionar desperdiciaría búsqueda y produciría «tres mejores» que solo difieren en la hora (RA-29).

**«¿Qué pasa si el escenario no tiene solución?»**
Hay dos casos. Si es imposible a simple vista (la basura no cabe, un punto es inalcanzable antes del cierre), se detecta **antes** de correr y se explica el motivo. Si pasa esas pruebas pero el algoritmo no encuentra ninguna solución válida, se informa «no se encontró solución válida» y se muestra la mejor que encontró con sus minutos de retraso, sin afirmar que no exista.

**«¿Por qué repara y además penaliza?»**
La reparación corrige lo que se puede (mover puntos a camiones con espacio). Si no se puede, por ejemplo porque no hay camión libre, la penalización mantiene a la solución en la población pero con mala calificación. Así no se pierde material genético útil y el algoritmo sigue empujando hacia lo válido. La reparación tiene un límite de movimientos para no entrar en ciclos (RA-25).

**«¿Cuánto tarda con más puntos?»**
Cada evaluación recorre todas las rutas y prueba 13 horas de salida por camión. El tiempo crece con el número de puntos y de generaciones. Con 46 puntos son unos 16 segundos para 200 × 500. El caso extremo de la interfaz (1,000 × 2,000) tardó 253 segundos con 35 ubicaciones.

**«¿Qué tan dependiente es de Valhalla?»**
Totalmente para las distancias reales: sin Valhalla, el modo real no corre y se avisa el error, sin inventar distancias (BC-R09, BC-R14). Existe un modo de demostración que muestra un resultado de ejemplo fijo para presentar la interfaz sin el servidor de rutas.

## 17. Limitaciones del proyecto y del algoritmo

**Del modelo:**
- Un solo depósito y **un solo viaje por camión**: no puede ir a descargar y volver a salir.
- La basura se descarga en el depósito, no en un relleno sanitario aparte.
- Tráfico **igual en todas las calles** y con valores de referencia, no medidos.
- El camino entre dos puntos no cambia con la hora.
- Sin accidentes, obras, clima ni horarios de atención por punto.
- Todos los escenarios son de un día hábil.
- La basura de cada punto se conoce de antemano y no cambia.

**Del algoritmo:**
- **No garantiza el óptimo global.**
- Resultados con azar: dos corridas pueden variar un poco.
- Converge rápido: el promedio se pega a la mejor y se pierde variedad.
- Torneo 3, λ = 10, 0.85 y 0.20 son decisiones razonables, no valores optimizados.
- Paro por número fijo de generaciones, no por estancamiento.
- Suma ponderada: no da el frente de Pareto completo.
- La aptitud no se puede comparar entre escenarios distintos.

**De la implementación:**
- Un punto lejos de las calles se atiende desde la calle más cercana. La interfaz avisa a cuántos metros queda (umbral de 100 m, sin calibrar), pero la red de calles del aviso no es idéntica a la de Valhalla y solo cubre Suchiapa con 2 km de margen.
- El aviso de flota insuficiente da la demanda y la capacidad, pero no cuánto falta.
- Pensado para escenarios pequeños: un usuario a la vez y nada guardado en base de datos.
- Necesita Valhalla con la zona cargada (la caja de `valhalla/caja.txt`); un punto fuera de esa caja bloquea la ejecución.

Decir las limitaciones **antes** de que las pregunten demuestra que se entiende el sistema. Ninguna invalida el proyecto: todas están documentadas como fuera de alcance o como trabajo futuro.

## 18. Respuestas de una línea para tener a mano

- **Cromosoma:** lista de rutas, una por camión enviado.
- **Gen:** una parada.
- **Fenotipo:** la ruta real con horas, kilómetros y costos.
- **Decisión:** qué camiones salen, qué puntos lleva cada uno y en qué orden; la hora la calcula el decodificador.
- **Optimización:** tiempo, costo y distancia, combinados con pesos que suman 1.
- **Aptitud:** 1 / (1 + F); 0.5 es igual a la heurística, más es mejor.
- **Ecuación:** Pᵢ = Pᵢ₋₁ ∪ D̃ᵢ, y después la poda deja 200; está en `genetico/algoritmo.py`.
- **Elitismo:** por la poda, la mejor nunca se pierde.
- **Torneo y no ruleta:** porque la ruleta depende de la escala y no entiende «válida gana».
- **λ = 10:** el castigo es del orden de una calificación normal; la regla de factibilidad hace el resto.
- **Tres parecidas:** la población converge y cerca del óptimo todo es parecido; por eso exigimos que cambien el 20 % de los puntos de camión y guardamos 1000 candidatas.
- **Gráfica partida:** cada línea va en su escala y los datos no cambian; «Ver desde 0» lo muestra junto.
- **Todos los puntos se atienden:** el que no está en una calle se atiende desde la más cercana, y el mapa dibuja ese tramo.

## 19. Decisiones que afectan la defensa

Cada una tiene fecha, motivo y dónde está medida. Si el profesor pregunta «¿por qué ese valor?», la respuesta es la de esta lista y no «así lo dejamos».

| Decisión | Valor | Motivo | Dónde está |
|---|---|---|---|
| Soluciones distintas (BC-R21) | Mover el 20 % de los puntos (mín. 3) frente a cada elegida | Con mínimo 3 las tres eran retoques de la mejor | `docs/diversidad-de-soluciones.md` §1 a §3 |
| Archivo de candidatas | 30 → 300 → **1000** | Con más puntos y camiones el de 300 se llenaba de vecinas: 69 puntos, 1.0 soluciones; con 1000, 2.3 | §3 y §5 |
| Mínimo del 12 % | **Probado y revertido** | Salían 3 soluciones, pero separadas por solo 5 puntos y casi iguales en el mapa | §4.1 |
| Nichos, islas, penalizar repetidos | **No aplicados** | Nichos: 3.2 veces más lentos y 2.27 % de pérdida; islas y penalización no se midieron | §5 |
| Solución 1 | No cambia con ningún ajuste | No se tocó la aptitud, solo cuántas candidatas se guardan | §5.6 |
| Promesa de tres soluciones | **No promete tres**: promete que, si hay tres, son distintas | Con 69 puntos, 2 de 10 corridas dan una sola; el botón de comparar lo explica | §5.6 |
| Zona de Valhalla | `-93.46,16.27,-92.86,16.77` (`valhalla/caja.txt`) | Con la caja vieja Valhalla movía los puntos hasta 17 km y la distancia salía subestimada 2.5 veces | Tarea 10 |
| Punto fuera de la caja | **Bloquea** la ejecución | Ahí el resultado no sería fiel | Tarea 10 |
| Punto fuera de Suchiapa | Solo avisa | Un depósito o relleno real puede quedar fuera del límite | Tarea 09 |
| Distancia a la calle | Aviso a 100 m, **sin calibrar** | Es una decisión de diseño; la estimación de calles difiere de Valhalla hasta 954 m en algunos puntos | Tarea 11 |
| Eje partido de la gráfica | `UMBRAL_PEOR = 0.3`, sin condición de bandas | Con mutación 0.4 la Peor sube a ≈ 0.48 y un solo eje aplastaba Mejor y Promedio | Tareas 06b y 13 |
| Escenarios de 55 y 69 puntos de la medición | Generados sobre calles reales | No existe un escenario real de ese tamaño | §5.1 |

**Pendiente o trabajo futuro (decirlo antes de que pregunten):** diversificar la búsqueda (islas, penalizar repartos repetidos); calibrar el umbral de 100 m y medir cuánto se subestima el costo según la distancia a la calle; el escenario real de 69 puntos; el parpadeo del eje en la demo en vivo.
