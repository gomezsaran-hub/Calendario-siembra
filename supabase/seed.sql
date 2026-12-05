insert into public.plants (
  slug, common_name, scientific_name, type, description, image_url, attribution,
  moon_phase_recommended, sowing_depth_cm, spacing_cm, days_to_germinate,
  days_to_harvest, water, light, status
)
values
  ('tomato', 'Tomate', 'Solanum lycopersicum', 'vegetable', 'Cultivo de temporada cálida; necesita buen sol y riego regular.', '/avatars/tomato.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 0.5, 50, 7, 85, 'Regular, sin encharcar', 'Sol directo', 'approved'),
  ('corn', 'Maíz', 'Zea mays', 'vegetable', 'Gramínea anual polinizada por el viento; plantar en bloques mejora la polinización.', '/avatars/corn.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 3, 25, 7, 100, 'Regular', 'Sol directo', 'approved'),
  ('potato', 'Papa', 'Solanum tuberosum', 'vegetable', 'Tubérculo de clima fresco; aporcar alrededor de los tallos.', '/avatars/potato.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 10, 30, 14, 100, 'Regular', 'Sol directo', 'approved'),
  ('cassava', 'Yuca', 'Manihot esculenta', 'vegetable', 'Raíz tropical resistente al calor y a periodos secos una vez establecida.', '/avatars/cassava.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 5, 100, 14, 270, 'Moderado', 'Sol directo', 'approved'),
  ('bean', 'Frijol', 'Phaseolus vulgaris', 'vegetable', 'Leguminosa anual; muchas variedades fijan nitrógeno en asociación con bacterias del suelo.', '/avatars/bean.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 3, 15, 8, 65, 'Regular', 'Sol directo', 'approved'),
  ('lettuce', 'Lechuga', 'Lactuca sativa', 'vegetable', 'Hortaliza de hoja que prefiere temperaturas frescas y suelo constantemente húmedo.', '/avatars/lettuce.svg', 'Ilustración SVG original Siembra Lunar', 'first_quarter', 0.3, 25, 5, 55, 'Frecuente y ligero', 'Sol o semisombra', 'approved'),
  ('carrot', 'Zanahoria', 'Daucus carota', 'vegetable', 'Raíz que requiere suelo suelto, profundo y sin piedras.', '/avatars/carrot.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 0.5, 5, 12, 80, 'Regular', 'Sol directo', 'approved'),
  ('onion', 'Cebolla', 'Allium cepa', 'vegetable', 'Bulbo de ciclo largo; elegir variedades adecuadas a la duración del día local.', '/avatars/onion.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 1, 10, 10, 120, 'Moderado', 'Sol directo', 'approved'),
  ('chili', 'Ají', 'Capsicum annuum', 'vegetable', 'Planta de clima cálido con frutos de picor variable según la variedad.', '/avatars/chili.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 0.5, 45, 10, 100, 'Regular', 'Sol directo', 'approved'),
  ('garlic', 'Ajo', 'Allium sativum', 'vegetable', 'Se planta por dientes individuales en suelo suelto y bien drenado.', '/avatars/garlic.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 5, 15, 10, 200, 'Moderado', 'Sol directo', 'approved'),
  ('pumpkin', 'Calabaza', 'Cucurbita pepo', 'vegetable', 'Enredadera de temporada cálida que necesita espacio y polinizadores.', '/avatars/pumpkin.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 3, 120, 7, 100, 'Profundo y regular', 'Sol directo', 'approved'),
  ('cucumber', 'Pepino', 'Cucumis sativus', 'vegetable', 'Enredadera sensible al frío; puede crecer sobre espaldera.', '/avatars/cucumber.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 2, 40, 6, 60, 'Frecuente', 'Sol directo', 'approved'),
  ('eggplant', 'Berenjena', 'Solanum melongena', 'vegetable', 'Cultivo cálido de crecimiento prolongado; cosechar los frutos jóvenes.', '/avatars/eggplant.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 0.5, 55, 10, 100, 'Regular', 'Sol directo', 'approved'),
  ('broccoli', 'Brócoli', 'Brassica oleracea var. italica', 'vegetable', 'Brásica de clima fresco; cortar la cabeza principal para favorecer brotes laterales.', '/avatars/broccoli.svg', 'Ilustración SVG original Siembra Lunar', 'first_quarter', 0.5, 45, 7, 90, 'Regular', 'Sol directo', 'approved'),
  ('spinach', 'Espinaca', 'Spinacia oleracea', 'vegetable', 'Hoja de crecimiento rápido que espiga con calor intenso.', '/avatars/spinach.svg', 'Ilustración SVG original Siembra Lunar', 'first_quarter', 1, 10, 7, 45, 'Frecuente', 'Sol o semisombra', 'approved'),
  ('cabbage', 'Repollo', 'Brassica oleracea', 'vegetable', 'Brásica de temporada fresca que forma una cabeza compacta.', '/avatars/cabbage.svg', 'Ilustración SVG original Siembra Lunar', 'first_quarter', 0.5, 50, 7, 100, 'Regular', 'Sol directo', 'approved'),
  ('celery', 'Apio', 'Apium graveolens', 'vegetable', 'Hortaliza que agradece humedad constante y temperaturas moderadas.', '/avatars/celery.svg', 'Ilustración SVG original Siembra Lunar', 'first_quarter', 0.2, 25, 14, 120, 'Frecuente', 'Sol o semisombra', 'approved'),
  ('radish', 'Rábano', 'Raphanus sativus', 'vegetable', 'Raíz de ciclo corto; cosechar pronto para evitar que se vuelva fibrosa.', '/avatars/radish.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 1, 5, 4, 30, 'Regular', 'Sol directo', 'approved'),
  ('beet', 'Remolacha', 'Beta vulgaris', 'vegetable', 'Raíz comestible y hojas nutritivas; cada semilla puede producir varias plántulas.', '/avatars/beet.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 2, 10, 8, 65, 'Regular', 'Sol directo', 'approved'),
  ('strawberry', 'Fresa', 'Fragaria × ananassa', 'fruit', 'Fruto perenne de porte bajo; renovar plantas periódicamente.', '/avatars/strawberry.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 0, 30, 14, 120, 'Regular', 'Sol directo', 'approved'),
  ('banana', 'Plátano', 'Musa acuminata', 'fruit', 'Planta tropical de gran demanda de agua y nutrientes.', '/avatars/banana.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 5, 250, 30, 365, 'Abundante', 'Sol directo', 'approved'),
  ('coffee', 'Café', 'Coffea arabica', 'tree', 'Arbusto tropical que prospera en clima templado húmedo y sombra parcial.', '/avatars/coffee.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 1, 180, 30, 900, 'Regular', 'Semisombra', 'approved'),
  ('cacao', 'Cacao', 'Theobroma cacao', 'tree', 'Árbol tropical que requiere calor, humedad y protección del sol fuerte.', '/avatars/cacao.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 2, 300, 14, 1200, 'Abundante', 'Sombra parcial', 'approved'),
  ('avocado', 'Aguacate', 'Persea americana', 'fruit', 'Árbol frutal sensible a las heladas; el drenaje es esencial.', '/avatars/avocado.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 2, 500, 30, 1500, 'Profundo y espaciado', 'Sol directo', 'approved'),
  ('orange', 'Naranjo', 'Citrus × sinensis', 'fruit', 'Cítrico perenne que requiere sol y protección contra frío intenso.', '/avatars/orange.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 2, 400, 21, 1000, 'Regular', 'Sol directo', 'approved'),
  ('apple', 'Manzano', 'Malus domestica', 'fruit', 'Árbol de clima templado; algunas variedades necesitan polinización cruzada.', '/avatars/apple.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 2, 400, 21, 1200, 'Regular', 'Sol directo', 'approved'),
  ('papaya', 'Papaya', 'Carica papaya', 'fruit', 'Frutal tropical de crecimiento rápido que no tolera heladas.', '/avatars/papaya.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 1, 200, 14, 300, 'Regular', 'Sol directo', 'approved'),
  ('pineapple', 'Piña', 'Ananas comosus', 'fruit', 'Bromelia tropical que tolera sequía moderada y necesita suelo drenante.', '/avatars/pineapple.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 2, 80, 21, 500, 'Moderado', 'Sol directo', 'approved'),
  ('watermelon', 'Sandía', 'Citrullus lanatus', 'fruit', 'Fruto de temporada cálida que necesita calor, espacio y polinización.', '/avatars/watermelon.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 3, 150, 7, 90, 'Profundo', 'Sol directo', 'approved'),
  ('grape', 'Uva', 'Vitis vinifera', 'fruit', 'Enredadera perenne que requiere soporte y poda estacional.', '/avatars/grape.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 3, 180, 14, 900, 'Moderado', 'Sol directo', 'approved'),
  ('blueberry', 'Arándano', 'Vaccinium corymbosum', 'fruit', 'Arbusto frutal que necesita suelo ácido y humedad uniforme.', '/avatars/blueberry.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 1, 120, 21, 730, 'Regular', 'Sol o semisombra', 'approved'),
  ('mango', 'Mango', 'Mangifera indica', 'fruit', 'Árbol tropical de fruto estacional; proteger las flores de lluvias intensas.', '/avatars/mango.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 3, 600, 21, 1500, 'Regular', 'Sol directo', 'approved'),
  ('basil', 'Albahaca', 'Ocimum basilicum', 'herb', 'Hierba aromática anual que prefiere calor y cosecha frecuente de puntas.', '/avatars/basil.svg', 'Ilustración SVG original Siembra Lunar', 'first_quarter', 0.3, 25, 5, 60, 'Regular', 'Sol directo', 'approved'),
  ('mint', 'Menta', 'Mentha spicata', 'herb', 'Hierba perenne vigorosa; cultivar en recipiente ayuda a contener sus rizomas.', '/avatars/mint.svg', 'Ilustración SVG original Siembra Lunar', 'first_quarter', 0.2, 35, 10, 80, 'Frecuente', 'Sol o semisombra', 'approved'),
  ('cilantro', 'Cilantro', 'Coriandrum sativum', 'herb', 'Hierba anual de ciclo corto que prefiere temperaturas frescas.', '/avatars/cilantro.svg', 'Ilustración SVG original Siembra Lunar', 'first_quarter', 1, 15, 10, 50, 'Regular', 'Sol o semisombra', 'approved'),
  ('parsley', 'Perejil', 'Petroselinum crispum', 'herb', 'Hierba bienal de germinación lenta; mantener el suelo húmedo.', '/avatars/parsley.svg', 'Ilustración SVG original Siembra Lunar', 'first_quarter', 0.5, 20, 20, 80, 'Regular', 'Sol o semisombra', 'approved'),
  ('rosemary', 'Romero', 'Salvia rosmarinus', 'herb', 'Arbusto aromático mediterráneo que prefiere drenaje y riego moderado.', '/avatars/rosemary.svg', 'Ilustración SVG original Siembra Lunar', 'waning_gibbous', 0.5, 70, 21, 180, 'Escaso una vez establecido', 'Sol directo', 'approved'),
  ('thyme', 'Tomillo', 'Thymus vulgaris', 'herb', 'Aromática perenne de bajo mantenimiento y buena tolerancia a la sequía.', '/avatars/thyme.svg', 'Ilustración SVG original Siembra Lunar', 'waning_gibbous', 0.2, 25, 14, 120, 'Escaso', 'Sol directo', 'approved'),
  ('oregano', 'Orégano', 'Origanum vulgare', 'herb', 'Hierba perenne que concentra su aroma en lugares soleados.', '/avatars/oregano.svg', 'Ilustración SVG original Siembra Lunar', 'waning_gibbous', 0.2, 30, 10, 90, 'Moderado', 'Sol directo', 'approved'),
  ('dill', 'Eneldo', 'Anethum graveolens', 'herb', 'Hierba anual de flores útiles para atraer insectos benéficos.', '/avatars/dill.svg', 'Ilustración SVG original Siembra Lunar', 'first_quarter', 0.5, 25, 10, 65, 'Regular', 'Sol directo', 'approved'),
  ('chamomile', 'Manzanilla', 'Matricaria chamomilla', 'herb', 'Anual de flores pequeñas que puede crecer en suelos modestos.', '/avatars/chamomile.svg', 'Ilustración SVG original Siembra Lunar', 'full', 0.2, 20, 10, 70, 'Moderado', 'Sol directo', 'approved'),
  ('sunflower', 'Girasol', 'Helianthus annuus', 'flower', 'Flor anual que aporta semillas y atrae polinizadores.', '/avatars/sunflower.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 2, 35, 7, 100, 'Regular', 'Sol directo', 'approved'),
  ('lavender', 'Lavanda', 'Lavandula angustifolia', 'flower', 'Arbusto aromático mediterráneo que requiere buen drenaje.', '/avatars/lavender.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 0.2, 45, 21, 180, 'Escaso', 'Sol directo', 'approved'),
  ('calendula', 'Caléndula', 'Calendula officinalis', 'flower', 'Flor anual resistente y de floración prolongada en clima fresco.', '/avatars/calendula.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 1, 25, 7, 70, 'Moderado', 'Sol directo', 'approved'),
  ('nasturtium', 'Capuchina', 'Tropaeolum majus', 'flower', 'Flor comestible que se extiende y atrae polinizadores al huerto.', '/avatars/nasturtium.svg', 'Ilustración SVG original Siembra Lunar', 'waxing_gibbous', 2, 30, 10, 60, 'Moderado', 'Sol o semisombra', 'approved'),
  ('olive', 'Olivo', 'Olea europaea', 'tree', 'Árbol mediterráneo longevo y resistente a la sequía una vez establecido.', '/avatars/olive.svg', 'Ilustración SVG original Siembra Lunar', 'waning_gibbous', 3, 500, 21, 1200, 'Escaso una vez establecido', 'Sol directo', 'approved'),
  ('aloe', 'Aloe vera', 'Aloe vera', 'medicinal', 'Suculenta de clima cálido; evitar el exceso de agua y las heladas.', '/avatars/aloe.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 1, 45, 21, 730, 'Escaso', 'Sol o semisombra', 'approved'),
  ('ginger', 'Jengibre', 'Zingiber officinale', 'medicinal', 'Rizoma tropical que crece mejor con humedad y sombra parcial.', '/avatars/ginger.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 5, 25, 21, 240, 'Regular', 'Semisombra', 'approved'),
  ('turmeric', 'Cúrcuma', 'Curcuma longa', 'medicinal', 'Rizoma tropical de temporada larga que agradece calor y humedad.', '/avatars/turmeric.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 5, 30, 21, 270, 'Regular', 'Semisombra', 'approved'),
  ('mushroom', 'Champiñón', 'Agaricus bisporus', 'fungus', 'Hongo cultivado en sustrato compostado; requiere humedad ambiental y poca luz.', '/avatars/mushroom.svg', 'Ilustración SVG original Siembra Lunar', 'waning_crescent', 0, 20, 14, 45, 'Humedad ambiental alta', 'Sin sol directo', 'approved')
on conflict (slug) do update set
  common_name = excluded.common_name,
  scientific_name = excluded.scientific_name,
  type = excluded.type,
  description = excluded.description,
  image_url = excluded.image_url,
  attribution = excluded.attribution,
  moon_phase_recommended = excluded.moon_phase_recommended,
  sowing_depth_cm = excluded.sowing_depth_cm,
  spacing_cm = excluded.spacing_cm,
  days_to_germinate = excluded.days_to_germinate,
  days_to_harvest = excluded.days_to_harvest,
  water = excluded.water,
  light = excluded.light,
  status = 'approved';

insert into public.plant_regions (plant_id, climate_zone, hemisphere, sowing_months, harvest_months)
select
  p.id,
  'temperate',
  season.hemisphere,
  case when season.hemisphere = 'south'
    then array(select ((month + 5) % 12) + 1 from unnest(season.sowing_months) as month)
    else season.sowing_months
  end::smallint[],
  case when season.hemisphere = 'south'
    then array(select ((month + 5) % 12) + 1 from unnest(season.harvest_months) as month)
    else season.harvest_months
  end::smallint[]
from public.plants p
cross join lateral (
  select
    'north'::text as hemisphere,
    case p.type
      when 'vegetable' then array[3,4,5,8,9]::smallint[]
      when 'fruit' then array[3,4,5]::smallint[]
      when 'herb' then array[3,4,5,9]::smallint[]
      when 'flower' then array[3,4,5,9]::smallint[]
      else array[3,4]::smallint[]
    end as sowing_months,
    case p.type
      when 'vegetable' then array[6,7,8,10,11]::smallint[]
      when 'fruit' then array[6,7,8,9]::smallint[]
      when 'herb' then array[5,6,7,8,9]::smallint[]
      when 'flower' then array[7,8,9]::smallint[]
      else array[8,9,10]::smallint[]
    end as harvest_months
  union all
  select
    'south',
    case p.type
      when 'vegetable' then array[3,4,5,8,9]::smallint[]
      when 'fruit' then array[3,4,5]::smallint[]
      when 'herb' then array[3,4,5,9]::smallint[]
      when 'flower' then array[3,4,5,9]::smallint[]
      else array[3,4]::smallint[]
    end,
    case p.type
      when 'vegetable' then array[6,7,8,10,11]::smallint[]
      when 'fruit' then array[6,7,8,9]::smallint[]
      when 'herb' then array[5,6,7,8,9]::smallint[]
      when 'flower' then array[7,8,9]::smallint[]
      else array[8,9,10]::smallint[]
    end
) as season
on conflict (plant_id, climate_zone, hemisphere) do update set
  sowing_months = excluded.sowing_months,
  harvest_months = excluded.harvest_months;

insert into public.plant_regions (plant_id, climate_zone, hemisphere, sowing_months, harvest_months)
select id, 'tropical', 'tropical', array[1,2,3,4,9,10,11]::smallint[], array[1,2,3,4,5,6,7,8,9,10,11,12]::smallint[]
from public.plants
on conflict (plant_id, climate_zone, hemisphere) do nothing;

insert into public.plant_companions (plant_id, companion_id, relation)
select plant.id, companion.id, pair.relation
from (values
  ('tomato', 'basil', 'friend'),
  ('tomato', 'carrot', 'friend'),
  ('tomato', 'corn', 'foe'),
  ('carrot', 'onion', 'friend'),
  ('carrot', 'dill', 'foe'),
  ('lettuce', 'radish', 'friend'),
  ('bean', 'corn', 'friend'),
  ('bean', 'onion', 'foe'),
  ('cucumber', 'nasturtium', 'friend'),
  ('cucumber', 'potato', 'foe'),
  ('strawberry', 'spinach', 'friend'),
  ('basil', 'chili', 'friend'),
  ('broccoli', 'celery', 'friend'),
  ('cabbage', 'rosemary', 'friend'),
  ('pumpkin', 'corn', 'friend')
) as pair(plant_slug, companion_slug, relation)
join public.plants plant on plant.slug = pair.plant_slug
join public.plants companion on companion.slug = pair.companion_slug
on conflict (plant_id, companion_id) do update set relation = excluded.relation;

insert into public.tips (title, body, category, status) values
  ('Riega temprano', 'Riega por la mañana para reducir evaporación y permitir que el follaje se seque.', 'riego', 'approved'),
  ('Mejora el suelo', 'Añade compost maduro en capas finas y mézclalo con cuidado en la superficie.', 'suelo', 'approved'),
  ('Acolcha el huerto', 'Una capa de hojas secas ayuda a conservar humedad y moderar la temperatura del suelo.', 'suelo', 'approved'),
  ('Observa antes de actuar', 'Revisa ambas caras de las hojas antes de decidir cómo tratar una plaga.', 'plagas', 'approved'),
  ('Prueba la humedad', 'Introduce un dedo unos centímetros en el suelo antes de volver a regar.', 'riego', 'approved'),
  ('Rota las familias', 'Alterna familias botánicas entre temporadas para reducir la acumulación de plagas específicas.', 'planificación', 'approved'),
  ('Guarda semillas sanas', 'Elige plantas vigorosas y deja secar por completo las semillas antes de almacenarlas.', 'semillas', 'approved'),
  ('Etiqueta tus siembras', 'Anota variedad y fecha para comparar resultados en la próxima temporada.', 'planificación', 'approved'),
  ('Ventila los semilleros', 'Retira las cubiertas cuando germinen para mejorar circulación de aire.', 'semilleros', 'approved'),
  ('Endurece los plantines', 'Acostumbra las plántulas al exterior gradualmente durante varios días antes del trasplante.', 'trasplante', 'approved'),
  ('Cosecha con cuidado', 'Usa tijeras limpias para cortar tallos y evitar desgarrar la planta.', 'cosecha', 'approved'),
  ('Alimenta la vida del suelo', 'Deja algunas raíces en el terreno al terminar una cosecha para aportar materia orgánica.', 'suelo', 'approved'),
  ('Siembra escalonada', 'Siembra pequeñas tandas con algunos días de diferencia para alargar la cosecha.', 'planificación', 'approved'),
  ('Protege del viento', 'Una barrera permeable reduce el daño del viento sin crear turbulencias fuertes.', 'clima', 'approved'),
  ('Aprovecha la lluvia', 'Recoge agua de lluvia en un recipiente limpio y cubierto para usarla después.', 'riego', 'approved'),
  ('Limpia tus herramientas', 'Retira tierra y restos vegetales de las herramientas después de cada uso.', 'higiene', 'approved'),
  ('Cuida los polinizadores', 'Mantén flores de distintas formas y épocas cerca del huerto.', 'biodiversidad', 'approved'),
  ('Adapta el riego', 'Reduce el riego cuando bajan las temperaturas y aumenta cuando el calor seca el suelo.', 'riego', 'approved'),
  ('Aclara las plántulas', 'Deja espacio entre plántulas para que reciban luz y aire suficientes.', 'semilleros', 'approved'),
  ('Revisa el drenaje', 'Evita recipientes sin orificios y suelos compactados que mantengan las raíces anegadas.', 'suelo', 'approved'),
  ('Composta los restos', 'Separa restos vegetales sanos para devolver nutrientes al jardín mediante compostaje.', 'compost', 'approved'),
  ('Cubre el suelo desnudo', 'Usa cobertura vegetal o acolchado para proteger el suelo de la lluvia intensa.', 'suelo', 'approved'),
  ('Observa el pronóstico', 'Protege los cultivos sensibles si se anuncia una helada o una ola de calor.', 'clima', 'approved'),
  ('Cosecha hojas externas', 'En cultivos de hoja, corta las hojas exteriores y deja intacto el centro de crecimiento.', 'cosecha', 'approved'),
  ('Aprovecha la semisombra', 'En regiones calurosas, algunas hojas agradecen sombra durante las horas más intensas.', 'ubicación', 'approved'),
  ('Mantén registros simples', 'Anota lluvia, riego y cosechas: unas pocas observaciones ayudan a tomar mejores decisiones.', 'planificación', 'approved'),
  ('Reutiliza con seguridad', 'Lava recipientes reutilizados y comprueba que tengan drenaje antes de sembrar.', 'semilleros', 'approved'),
  ('No trabajes suelo empapado', 'Esperar a que el suelo drene evita compactarlo al caminar o cavar.', 'suelo', 'approved'),
  ('Atrae insectos benéficos', 'Incluye flores sencillas y evita tratamientos preventivos de amplio espectro.', 'biodiversidad', 'approved'),
  ('Prueba en pequeña escala', 'Ensaya una variedad nueva en una parcela pequeña antes de dedicarle todo el huerto.', 'planificación', 'approved')
on conflict do nothing;

insert into public.proverbs (saying, culture, source, is_tradition, status) values
  ('Año de nieves, año de bienes.', 'Refranero ibérico', 'Tradición oral; atribución regional variable', true, 'approved'),
  ('Hasta el cuarenta de mayo no te quites el sayo.', 'Refranero español', 'Tradición oral', true, 'approved'),
  ('Quien siembra, recoge.', 'Tradición campesina hispana', 'Refrán popular', true, 'approved'),
  ('En abril, aguas mil.', 'Refranero español', 'Tradición oral', true, 'approved'),
  ('Cuando marzo mayea, mayo marcea.', 'Refranero ibérico', 'Tradición oral; atribución regional variable', true, 'approved'),
  ('April showers bring May flowers.', 'Refranero anglófono', 'Proverbio popular', true, 'approved'),
  ('Make hay while the sun shines.', 'Tradición rural inglesa', 'Proverbio popular', true, 'approved'),
  ('A stitch in time saves nine.', 'Tradición anglófona', 'Proverbio popular', true, 'approved'),
  ('A quien buen árbol se arrima, buena sombra le cobija.', 'Refranero hispano', 'Tradición oral', true, 'approved'),
  ('Agua de mayo, pan para todo el año.', 'Refranero agrícola ibérico', 'Tradición oral; atribución regional variable', true, 'approved'),
  ('Lluvia de San Juan quita vino y no da pan.', 'Tradición campesina mediterránea', 'Refrán estacional popular', true, 'approved'),
  ('Quien planta un árbol, planta esperanza.', 'Tradición comunitaria', 'Dicho popular; atribución no verificada', true, 'approved'),
  ('La tierra no es herencia de nuestros padres, sino préstamo de nuestros hijos.', 'Tradición ambiental popular', 'Atribución histórica variable', true, 'approved'),
  ('Un jardín requiere paciencia y atención, además de amor.', 'Tradición hortícola', 'Dicho popular', true, 'approved'),
  ('La mejor época para plantar un árbol fue hace años; la siguiente es hoy.', 'Tradición hortícola global', 'Dicho popular de atribución variable', true, 'approved'),
  ('Con buen tiempo y buena cara, toda semilla se prepara.', 'Tradición campesina', 'Dicho popular recopilado', true, 'approved'),
  ('La lluvia de otoño alimenta la raíz.', 'Tradición rural europea', 'Dicho agrícola popular', true, 'approved'),
  ('No hay mala hierba si se sabe para qué sirve.', 'Tradición de huertos familiares', 'Dicho popular; atribución regional variable', true, 'approved'),
  ('La cosecha agradece el cuidado de cada día.', 'Tradición campesina global', 'Dicho popular recopilado', true, 'approved'),
  ('Semilla guardada es cosecha futura.', 'Tradición agrícola comunitaria', 'Dicho popular recopilado', true, 'approved')
on conflict do nothing;

insert into public.badges (slug, name, description, icon_url, status) values
  ('first-sowing', 'Primera siembra', 'Registra tu primera siembra en la comunidad.', '/avatars/bean.svg', 'approved'),
  ('successful-harvest', 'Cosecha exitosa', 'Comparte una cosecha exitosa.', '/avatars/tomato.svg', 'approved'),
  ('mentor', 'Mentor del huerto', 'Ayuda a otras personas con consejos útiles.', '/avatars/sunflower.svg', 'approved'),
  ('moon-watcher', 'Observador lunar', 'Registra experiencias en distintas fases lunares.', '/avatars/lavender.svg', 'approved'),
  ('seed-saver', 'Guardián de semillas', 'Comparte semillas o técnicas de conservación.', '/avatars/corn.svg', 'approved'),
  ('soil-builder', 'Cuidador del suelo', 'Comparte prácticas de compostaje o cobertura.', '/avatars/carrot.svg', 'approved'),
  ('pollinator-friend', 'Amigo de polinizadores', 'Cultiva flores que apoyan a los polinizadores.', '/avatars/calendula.svg', 'approved'),
  ('community-helper', 'Manos comunitarias', 'Participa de forma constructiva en la comunidad.', '/avatars/mint.svg', 'approved')
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  icon_url = excluded.icon_url,
  status = excluded.status;

insert into public.avatar_gallery (slug, name, asset_url, category, status)
values
  ('tomato', 'Tomate', '/avatars/tomato.svg', 'vegetable', 'approved'),
  ('corn', 'Maíz', '/avatars/corn.svg', 'vegetable', 'approved'),
  ('potato', 'Papa', '/avatars/potato.svg', 'vegetable', 'approved'),
  ('cassava', 'Yuca', '/avatars/cassava.svg', 'vegetable', 'approved'),
  ('bean', 'Frijol', '/avatars/bean.svg', 'vegetable', 'approved'),
  ('lettuce', 'Lechuga', '/avatars/lettuce.svg', 'vegetable', 'approved'),
  ('carrot', 'Zanahoria', '/avatars/carrot.svg', 'vegetable', 'approved'),
  ('onion', 'Cebolla', '/avatars/onion.svg', 'vegetable', 'approved'),
  ('chili', 'Ají', '/avatars/chili.svg', 'vegetable', 'approved'),
  ('garlic', 'Ajo', '/avatars/garlic.svg', 'vegetable', 'approved'),
  ('pumpkin', 'Calabaza', '/avatars/pumpkin.svg', 'vegetable', 'approved'),
  ('cucumber', 'Pepino', '/avatars/cucumber.svg', 'vegetable', 'approved'),
  ('eggplant', 'Berenjena', '/avatars/eggplant.svg', 'vegetable', 'approved'),
  ('broccoli', 'Brócoli', '/avatars/broccoli.svg', 'vegetable', 'approved'),
  ('spinach', 'Espinaca', '/avatars/spinach.svg', 'vegetable', 'approved'),
  ('cabbage', 'Repollo', '/avatars/cabbage.svg', 'vegetable', 'approved'),
  ('celery', 'Apio', '/avatars/celery.svg', 'vegetable', 'approved'),
  ('radish', 'Rábano', '/avatars/radish.svg', 'vegetable', 'approved'),
  ('beet', 'Remolacha', '/avatars/beet.svg', 'vegetable', 'approved'),
  ('strawberry', 'Fresa', '/avatars/strawberry.svg', 'fruit', 'approved'),
  ('banana', 'Plátano', '/avatars/banana.svg', 'fruit', 'approved'),
  ('coffee', 'Café', '/avatars/coffee.svg', 'tree', 'approved'),
  ('cacao', 'Cacao', '/avatars/cacao.svg', 'tree', 'approved'),
  ('avocado', 'Aguacate', '/avatars/avocado.svg', 'fruit', 'approved'),
  ('orange', 'Naranjo', '/avatars/orange.svg', 'fruit', 'approved'),
  ('apple', 'Manzano', '/avatars/apple.svg', 'fruit', 'approved'),
  ('papaya', 'Papaya', '/avatars/papaya.svg', 'fruit', 'approved'),
  ('pineapple', 'Piña', '/avatars/pineapple.svg', 'fruit', 'approved'),
  ('watermelon', 'Sandía', '/avatars/watermelon.svg', 'fruit', 'approved'),
  ('grape', 'Uva', '/avatars/grape.svg', 'fruit', 'approved'),
  ('blueberry', 'Arándano', '/avatars/blueberry.svg', 'fruit', 'approved'),
  ('mango', 'Mango', '/avatars/mango.svg', 'fruit', 'approved'),
  ('basil', 'Albahaca', '/avatars/basil.svg', 'herb', 'approved'),
  ('mint', 'Menta', '/avatars/mint.svg', 'herb', 'approved'),
  ('cilantro', 'Cilantro', '/avatars/cilantro.svg', 'herb', 'approved'),
  ('parsley', 'Perejil', '/avatars/parsley.svg', 'herb', 'approved'),
  ('rosemary', 'Romero', '/avatars/rosemary.svg', 'herb', 'approved'),
  ('thyme', 'Tomillo', '/avatars/thyme.svg', 'herb', 'approved'),
  ('oregano', 'Orégano', '/avatars/oregano.svg', 'herb', 'approved'),
  ('dill', 'Eneldo', '/avatars/dill.svg', 'herb', 'approved'),
  ('chamomile', 'Manzanilla', '/avatars/chamomile.svg', 'flower', 'approved'),
  ('sunflower', 'Girasol', '/avatars/sunflower.svg', 'flower', 'approved'),
  ('lavender', 'Lavanda', '/avatars/lavender.svg', 'flower', 'approved'),
  ('calendula', 'Caléndula', '/avatars/calendula.svg', 'flower', 'approved'),
  ('nasturtium', 'Capuchina', '/avatars/nasturtium.svg', 'flower', 'approved'),
  ('olive', 'Olivo', '/avatars/olive.svg', 'tree', 'approved'),
  ('aloe', 'Aloe vera', '/avatars/aloe.svg', 'medicinal', 'approved'),
  ('ginger', 'Jengibre', '/avatars/ginger.svg', 'medicinal', 'approved'),
  ('turmeric', 'Cúrcuma', '/avatars/turmeric.svg', 'medicinal', 'approved'),
  ('mushroom', 'Champiñón', '/avatars/mushroom.svg', 'fungus', 'approved')
on conflict (slug) do update set
  name = excluded.name,
  asset_url = excluded.asset_url,
  category = excluded.category,
  status = excluded.status;
