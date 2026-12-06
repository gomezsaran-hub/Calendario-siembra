insert into public.plants (
  slug, common_name, scientific_name, type, description, image_url,
  image_alt_text, attribution, moon_phase_recommended, sowing_depth_cm,
  spacing_cm, days_to_germinate, days_to_harvest, water, light, soil_type,
  common_pests, alternative_names, moon_group, status
)
values
  ('papa-criolla', 'Papa criolla', 'Solanum phureja', 'vegetable', 'Tubérculo andino de ciclo corto que prefiere temperaturas frescas y suelo suelto.', '/avatars/seedling.svg', 'Ilustración provisional de papa criolla', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 8, 30, 12, 100, 'Regular, sin encharcar', 'Sol directo', 'Suelto y bien drenado', array['gusano blanco', 'polilla de la papa'], array['papa amarilla', 'yellow potato'], 'root', 'approved'),
  ('quinoa', 'Quinua', 'Chenopodium quinoa', 'vegetable', 'Pseudocereal andino adaptable a suelos pobres y noches frescas.', '/avatars/seedling.svg', 'Ilustración provisional de quinua', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 1, 25, 5, 120, 'Moderado', 'Sol directo', 'Franco y bien drenado', array['pulgones', 'mildiu'], array['quinoa'], 'general', 'approved'),
  ('oca', 'Oca', 'Oxalis tuberosa', 'vegetable', 'Tubérculo andino tradicional que desarrolla sus tubérculos al acortarse los días.', '/avatars/seedling.svg', 'Ilustración provisional de oca', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 5, 35, 14, 180, 'Regular', 'Sol o semisombra', 'Franco, fresco y suelto', array['babosas', 'pulgones'], array['oca andina'], 'root', 'approved'),
  ('arracacha', 'Arracacha', 'Arracacia xanthorrhiza', 'vegetable', 'Raíz andina comestible que necesita clima templado y humedad uniforme.', '/avatars/seedling.svg', 'Ilustración provisional de arracacha', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 5, 60, 20, 300, 'Regular', 'Sol o semisombra', 'Profundo y rico en materia orgánica', array['nematodos', 'pulgones'], array['apio criollo', 'aracacha'], 'root', 'approved'),
  ('lulo', 'Lulo', 'Solanum quitoense', 'fruit', 'Frutal andino de clima húmedo que agradece sombra ligera y suelo rico.', '/avatars/seedling.svg', 'Ilustración provisional de lulo', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 0.5, 180, 15, 300, 'Frecuente', 'Semisombra', 'Húmedo, fértil y bien drenado', array['mosca blanca', 'ácaros'], array['naranjilla'], 'fruit', 'approved'),
  ('maracuya', 'Maracuyá', 'Passiflora edulis', 'fruit', 'Enredadera tropical que requiere soporte, polinización y buen drenaje.', '/avatars/seedling.svg', 'Ilustración provisional de maracuyá', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 1, 250, 14, 240, 'Regular', 'Sol directo', 'Franco y bien drenado', array['mosca de la fruta', 'pulgones'], array['fruta de la pasión', 'passion fruit'], 'fruit', 'approved'),
  ('uchuva', 'Uchuva', 'Physalis peruviana', 'fruit', 'Fruto andino protegido por un cáliz papiráceo; necesita sol y drenaje.', '/avatars/seedling.svg', 'Ilustración provisional de uchuva', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 0.5, 90, 10, 150, 'Regular', 'Sol directo', 'Franco y drenado', array['mosca blanca', 'orugas'], array['aguaymanto', 'goldenberry'], 'fruit', 'approved'),
  ('pitahaya', 'Pitahaya', 'Selenicereus undatus', 'fruit', 'Cactácea trepadora tropical que necesita soporte y riego moderado.', '/avatars/seedling.svg', 'Ilustración provisional de pitahaya', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 1, 250, 14, 540, 'Moderado', 'Sol directo', 'Arenoso y muy bien drenado', array['cochinillas', 'hormigas'], array['fruta del dragón', 'dragon fruit'], 'fruit', 'approved'),
  ('guava', 'Guayaba', 'Psidium guajava', 'fruit', 'Árbol frutal tropical resistente que produce mejor con calor y sol.', '/avatars/seedling.svg', 'Ilustración provisional de guayaba', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 1, 400, 21, 730, 'Regular', 'Sol directo', 'Franco y drenado', array['mosca de la fruta', 'escamas'], array['guayabo'], 'fruit', 'approved'),
  ('guanabana', 'Guanábana', 'Annona muricata', 'fruit', 'Árbol tropical de fruto aromático que requiere humedad y protección contra frío.', '/avatars/seedling.svg', 'Ilustración provisional de guanábana', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 2, 500, 21, 900, 'Regular', 'Sol o semisombra', 'Profundo y rico en materia orgánica', array['cochinillas', 'perforadores'], array['graviola', 'soursop'], 'fruit', 'approved'),
  ('cherimoya', 'Chirimoya', 'Annona cherimola', 'fruit', 'Frutal andino de clima templado con polinización manual en algunos jardines.', '/avatars/seedling.svg', 'Ilustración provisional de chirimoya', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 2, 500, 21, 900, 'Regular', 'Sol directo', 'Franco y bien drenado', array['cochinillas', 'pulgones'], array['chirimoyo', 'custard apple'], 'fruit', 'approved'),
  ('camote', 'Camote', 'Ipomoea batatas', 'vegetable', 'Raíz tropical de ciclo cálido que se cultiva a partir de esquejes.', '/avatars/seedling.svg', 'Ilustración provisional de camote', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 5, 35, 10, 120, 'Regular', 'Sol directo', 'Arenoso, suelto y drenado', array['gorgojo del camote', 'gusanos'], array['batata', 'sweet potato'], 'root', 'approved'),
  ('rice', 'Arroz', 'Oryza sativa', 'vegetable', 'Cereal de ambientes cálidos; requiere agua disponible durante el establecimiento.', '/avatars/seedling.svg', 'Ilustración provisional de arroz', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 2, 20, 5, 120, 'Abundante o suelo constantemente húmedo', 'Sol directo', 'Arcilloso y fértil', array['barrenador del tallo', 'saltamontes'], array['arroz asiático'], 'fruit', 'approved'),
  ('soybean', 'Soja', 'Glycine max', 'vegetable', 'Leguminosa de estación cálida que se beneficia de rotaciones y suelo fértil.', '/avatars/seedling.svg', 'Ilustración provisional de soja', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 3, 10, 7, 100, 'Regular', 'Sol directo', 'Franco y fértil', array['orugas', 'pulgones'], array['soya', 'soybean'], 'fruit', 'approved'),
  ('bok-choy', 'Bok choy', 'Brassica rapa subsp. chinensis', 'vegetable', 'Brásica asiática de crecimiento rápido que prefiere clima fresco.', '/avatars/seedling.svg', 'Ilustración provisional de bok choy', 'Ilustración genérica original de Siembra Lunar', 'first_quarter', 0.5, 25, 5, 50, 'Frecuente', 'Sol o semisombra', 'Fértil y húmedo', array['pulguillas', 'orugas'], array['pak choi', 'col china'], 'leaf', 'approved'),
  ('daikon', 'Daikon', 'Raphanus sativus var. longipinnatus', 'vegetable', 'Rábano japonés de raíz larga que necesita suelo profundo y fresco.', '/avatars/seedling.svg', 'Ilustración provisional de daikon', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 1, 15, 5, 65, 'Regular', 'Sol directo', 'Profundo, suelto y sin piedras', array['gusanos de raíz', 'pulguillas'], array['rábano japonés', 'mooli'], 'root', 'approved'),
  ('taro', 'Taro', 'Colocasia esculenta', 'vegetable', 'Tubérculo tropical que crece con calor, humedad y suelo rico.', '/avatars/seedling.svg', 'Ilustración provisional de taro', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 5, 60, 14, 240, 'Abundante', 'Sol o semisombra', 'Húmedo y rico en materia orgánica', array['ácaros', 'babosas'], array['malanga', 'yautía'], 'root', 'approved'),
  ('lemongrass', 'Hierba limón', 'Cymbopogon citratus', 'herb', 'Aromática tropical en macollas; admite cosechas frecuentes de hojas.', '/avatars/seedling.svg', 'Ilustración provisional de hierba limón', 'Ilustración genérica original de Siembra Lunar', 'first_quarter', 0.5, 60, 14, 120, 'Regular', 'Sol directo', 'Franco y drenado', array['pulgones', 'ácaros'], array['limoncillo', 'citronela'], 'leaf', 'approved'),
  ('tea', 'Té', 'Camellia sinensis', 'tree', 'Arbusto perenne de clima húmedo que produce hojas tiernas en semisombra.', '/avatars/seedling.svg', 'Ilustración provisional de té', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 1, 120, 21, 730, 'Frecuente', 'Semisombra', 'Ácido, húmedo y bien drenado', array['cochinillas', 'ácaros'], array['planta del té'], 'leaf', 'approved'),
  ('lychee', 'Lichi', 'Litchi chinensis', 'fruit', 'Árbol subtropical de crecimiento lento que necesita humedad y abrigo.', '/avatars/seedling.svg', 'Ilustración provisional de lichi', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 2, 500, 21, 1200, 'Regular', 'Sol directo', 'Ácido y bien drenado', array['cochinillas', 'pulgones'], array['lichi', 'litchi'], 'fruit', 'approved'),
  ('jackfruit', 'Yaca', 'Artocarpus heterophyllus', 'fruit', 'Árbol tropical de gran tamaño que necesita espacio, calor y humedad.', '/avatars/seedling.svg', 'Ilustración provisional de yaca', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 3, 800, 21, 1500, 'Abundante', 'Sol directo', 'Profundo y fértil', array['mosca de la fruta', 'cochinillas'], array['jaca', 'jackfruit'], 'fruit', 'approved'),
  ('okra', 'Quimbombó', 'Abelmoschus esculentus', 'vegetable', 'Cultivo cálido africano de vainas tiernas; tolera periodos secos una vez establecido.', '/avatars/seedling.svg', 'Ilustración provisional de quimbombó', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 2, 40, 7, 60, 'Moderado', 'Sol directo', 'Franco y drenado', array['pulgones', 'chinches'], array['okra', 'ocra'], 'fruit', 'approved'),
  ('sorghum', 'Sorgo', 'Sorghum bicolor', 'vegetable', 'Cereal africano resistente al calor y a la sequía moderada.', '/avatars/seedling.svg', 'Ilustración provisional de sorgo', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 3, 20, 7, 110, 'Moderado', 'Sol directo', 'Franco o arenoso', array['pulgones', 'aves'], array['sorgo común'], 'general', 'approved'),
  ('pearl-millet', 'Mijo perla', 'Cenchrus americanus', 'vegetable', 'Cereal nutritivo adaptado a zonas cálidas y secas.', '/avatars/seedling.svg', 'Ilustración provisional de mijo perla', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 2, 15, 5, 90, 'Escaso a moderado', 'Sol directo', 'Arenoso y drenado', array['aves', 'pulgones'], array['mijo africano', 'bajra'], 'general', 'approved'),
  ('teff', 'Teff', 'Eragrostis tef', 'vegetable', 'Cereal etíope de semilla pequeña que se establece mejor con humedad regular.', '/avatars/seedling.svg', 'Ilustración provisional de teff', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 0.2, 10, 5, 100, 'Regular', 'Sol directo', 'Franco y drenado', array['pulgones', 'manchas foliares'], array['tef'], 'general', 'approved'),
  ('moringa', 'Moringa', 'Moringa oleifera', 'tree', 'Árbol de rápido crecimiento que tolera calor y sequía tras establecerse.', '/avatars/seedling.svg', 'Ilustración provisional de moringa', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 2, 300, 7, 240, 'Moderado', 'Sol directo', 'Arenoso y drenado', array['orugas', 'termitas'], array['árbol de la vida'], 'leaf', 'approved'),
  ('chickpea', 'Garbanzo', 'Cicer arietinum', 'vegetable', 'Leguminosa de clima fresco y seco que mejora la diversidad de la rotación.', '/avatars/seedling.svg', 'Ilustración provisional de garbanzo', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 4, 15, 8, 110, 'Moderado', 'Sol directo', 'Franco y drenado', array['orugas', 'pulgones'], array['chícharo'], 'fruit', 'approved'),
  ('lentil', 'Lenteja', 'Lens culinaris', 'vegetable', 'Leguminosa anual de ciclo fresco que necesita un lecho de siembra fino.', '/avatars/seedling.svg', 'Ilustración provisional de lenteja', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 3, 8, 7, 100, 'Moderado', 'Sol directo', 'Franco y drenado', array['gorgojos', 'pulgones'], array['lenteja común'], 'fruit', 'approved'),
  ('fava-bean', 'Haba', 'Vicia faba', 'vegetable', 'Leguminosa de estación fresca; cosechar las vainas cuando aún están tiernas.', '/avatars/seedling.svg', 'Ilustración provisional de haba', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 5, 25, 10, 120, 'Regular', 'Sol directo', 'Franco y fértil', array['pulgón negro', 'manchas foliares'], array['haba común', 'broad bean'], 'fruit', 'approved'),
  ('leek', 'Puerro', 'Allium ampeloprasum', 'vegetable', 'Allium resistente al frío que forma tallos largos con aporcado gradual.', '/avatars/seedling.svg', 'Ilustración provisional de puerro', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 0.5, 15, 12, 150, 'Frecuente', 'Sol directo', 'Profundo y rico en materia orgánica', array['minador del puerro', 'trips'], array['poro'], 'leaf', 'approved'),
  ('artichoke', 'Alcachofa', 'Cynara cardunculus var. scolymus', 'vegetable', 'Planta perenne mediterránea que produce capítulos comestibles en clima templado.', '/avatars/seedling.svg', 'Ilustración provisional de alcachofa', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 1, 100, 14, 180, 'Regular', 'Sol directo', 'Profundo y bien drenado', array['pulgones', 'orugas'], array['alcaucil'], 'flower', 'approved'),
  ('date-palm', 'Palmera datilera', 'Phoenix dactylifera', 'tree', 'Palmera de regiones áridas que requiere calor, drenaje y espacio.', '/avatars/seedling.svg', 'Ilustración provisional de palmera datilera', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 3, 600, 30, 1825, 'Moderado', 'Sol directo', 'Arenoso y muy drenado', array['picudo rojo', 'cochinillas'], array['datilera'], 'fruit', 'approved'),
  ('macadamia', 'Macadamia', 'Macadamia integrifolia', 'tree', 'Árbol de nuez originario de Australia que prefiere clima subtropical húmedo.', '/avatars/seedling.svg', 'Ilustración provisional de macadamia', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 3, 700, 30, 1460, 'Regular', 'Sol directo', 'Profundo y bien drenado', array['trips', 'cochinillas'], array['nuez de Queensland'], 'fruit', 'approved'),
  ('coconut', 'Coco', 'Cocos nucifera', 'tree', 'Palmera tropical de zonas costeras cálidas; proteger las plántulas del viento fuerte.', '/avatars/seedling.svg', 'Ilustración provisional de coco', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 5, 800, 30, 1825, 'Abundante', 'Sol directo', 'Arenoso y drenado', array['ácaros', 'cochinillas'], array['cocotero'], 'fruit', 'approved'),
  ('breadfruit', 'Árbol del pan', 'Artocarpus altilis', 'tree', 'Árbol tropical de Oceanía que produce frutos ricos en almidón.', '/avatars/seedling.svg', 'Ilustración provisional de árbol del pan', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 3, 800, 21, 1095, 'Abundante', 'Sol directo', 'Profundo y fértil', array['cochinillas', 'escamas'], array['frutipán', 'breadfruit'], 'fruit', 'approved'),
  ('turnip', 'Nabo', 'Brassica rapa subsp. rapa', 'vegetable', 'Raíz de estación fresca y ciclo corto que también ofrece hojas comestibles.', '/avatars/seedling.svg', 'Ilustración provisional de nabo', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 1, 10, 5, 60, 'Regular', 'Sol o semisombra', 'Suelto, fresco y drenado', array['pulguillas', 'gusanos de raíz'], array['nabo blanco'], 'root', 'approved'),
  ('asparagus', 'Espárrago', 'Asparagus officinalis', 'vegetable', 'Perenne de larga duración que necesita un bancal profundo y bien drenado.', '/avatars/seedling.svg', 'Ilustración provisional de espárrago', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 2, 35, 21, 730, 'Regular', 'Sol directo', 'Profundo, arenoso y drenado', array['escarabajo del espárrago', 'pulgones'], array['espárrago común'], 'leaf', 'approved'),
  ('amaranth', 'Amaranto', 'Amaranthus caudatus', 'vegetable', 'Cultivo andino de hojas y semillas que tolera calor y periodos secos.', '/avatars/seedling.svg', 'Ilustración provisional de amaranto', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 0.5, 30, 5, 100, 'Moderado', 'Sol directo', 'Franco y drenado', array['pulgones', 'orugas'], array['kiwicha', 'ataco'], 'leaf', 'approved'),
  ('sesame', 'Sésamo', 'Sesamum indicum', 'vegetable', 'Cultivo oleaginoso cálido de ciclo corto y buena tolerancia a la sequía.', '/avatars/seedling.svg', 'Ilustración provisional de sésamo', 'Ilustración genérica original de Siembra Lunar', 'waxing_gibbous', 1, 20, 5, 100, 'Escaso a moderado', 'Sol directo', 'Arenoso y drenado', array['pulgones', 'orugas'], array['ajonjolí', 'sesame'], 'fruit', 'approved'),
  ('cardamom', 'Cardamomo', 'Elettaria cardamomum', 'herb', 'Aromática perenne de sotobosque tropical que necesita sombra y humedad.', '/avatars/seedling.svg', 'Ilustración provisional de cardamomo', 'Ilustración genérica original de Siembra Lunar', 'waning_crescent', 1, 60, 21, 730, 'Frecuente', 'Sombra parcial', 'Ácido, húmedo y rico en materia orgánica', array['trips', 'nematodos'], array['cardamomo verde'], 'leaf', 'approved')
on conflict (slug) do nothing;

update public.plants
set moon_group = case
      when slug in ('potato', 'cassava', 'carrot', 'onion', 'garlic', 'radish', 'beet', 'ginger', 'turmeric', 'mushroom') then 'root'
      when slug in ('tomato', 'corn', 'bean', 'chili', 'pumpkin', 'cucumber', 'eggplant', 'strawberry', 'banana', 'coffee', 'cacao', 'avocado', 'orange', 'apple', 'papaya', 'pineapple', 'watermelon', 'grape', 'blueberry', 'mango', 'olive') then 'fruit'
      when slug in ('lettuce', 'broccoli', 'spinach', 'cabbage', 'celery', 'basil', 'mint', 'cilantro', 'parsley', 'rosemary', 'thyme', 'oregano', 'dill', 'aloe', 'mushroom') then 'leaf'
      when slug in ('sunflower', 'lavender', 'calendula', 'nasturtium', 'chamomile') then 'flower'
      else moon_group
    end,
    soil_type = coalesce(soil_type, case
      when type in ('fruit', 'tree') then 'Profundo y bien drenado'
      when type = 'herb' then 'Franco y drenado'
      else 'Suelto y rico en materia orgánica'
    end),
    common_pests = case
      when cardinality(common_pests) = 0 and type in ('vegetable', 'fruit') then array['pulgones', 'orugas']
      when cardinality(common_pests) = 0 then array['pulgones']
      else common_pests
    end
where slug in (
  'tomato', 'corn', 'potato', 'cassava', 'bean', 'lettuce', 'carrot', 'onion',
  'chili', 'garlic', 'pumpkin', 'cucumber', 'eggplant', 'broccoli', 'spinach',
  'cabbage', 'celery', 'radish', 'beet', 'strawberry', 'banana', 'coffee', 'cacao',
  'avocado', 'orange', 'apple', 'papaya', 'pineapple', 'watermelon', 'grape',
  'blueberry', 'mango', 'basil', 'mint', 'cilantro', 'parsley', 'rosemary', 'thyme',
  'oregano', 'dill', 'chamomile', 'sunflower', 'lavender', 'calendula', 'nasturtium',
  'olive', 'aloe', 'ginger', 'turmeric', 'mushroom'
)
and status = 'approved';

with windows(slug, climate_zone, tropical_seasons) as (
  values
    ('papa-criolla', 'cold', array['rainy']::text[]),
    ('quinoa', 'arid', array['dry']::text[]),
    ('oca', 'cold', array['rainy']::text[]),
    ('arracacha', 'tropical', array['rainy']::text[]),
    ('lulo', 'tropical', array['rainy']::text[]),
    ('maracuya', 'tropical', array['rainy']::text[]),
    ('uchuva', 'temperate', array['dry', 'rainy']::text[]),
    ('pitahaya', 'arid', array['dry']::text[]),
    ('guava', 'tropical', array['dry', 'rainy']::text[]),
    ('guanabana', 'tropical', array['rainy']::text[]),
    ('cherimoya', 'temperate', array['dry']::text[]),
    ('camote', 'tropical', array['dry', 'rainy']::text[]),
    ('rice', 'tropical', array['rainy']::text[]),
    ('soybean', 'temperate', array['rainy']::text[]),
    ('bok-choy', 'temperate', array['dry']::text[]),
    ('daikon', 'cold', array['dry']::text[]),
    ('taro', 'tropical', array['rainy']::text[]),
    ('lemongrass', 'tropical', array['dry', 'rainy']::text[]),
    ('tea', 'temperate', array['rainy']::text[]),
    ('lychee', 'tropical', array['dry', 'rainy']::text[]),
    ('jackfruit', 'tropical', array['rainy']::text[]),
    ('okra', 'arid', array['rainy']::text[]),
    ('sorghum', 'arid', array['dry']::text[]),
    ('pearl-millet', 'arid', array['dry']::text[]),
    ('teff', 'arid', array['rainy']::text[]),
    ('moringa', 'arid', array['dry']::text[]),
    ('chickpea', 'arid', array['dry']::text[]),
    ('lentil', 'temperate', array['dry']::text[]),
    ('fava-bean', 'temperate', array['rainy']::text[]),
    ('leek', 'cold', array['dry']::text[]),
    ('artichoke', 'temperate', array['dry']::text[]),
    ('date-palm', 'arid', array['dry']::text[]),
    ('macadamia', 'tropical', array['rainy']::text[]),
    ('coconut', 'tropical', array['rainy']::text[]),
    ('breadfruit', 'tropical', array['rainy']::text[]),
    ('turnip', 'cold', array['dry']::text[]),
    ('asparagus', 'temperate', array['dry']::text[]),
    ('amaranth', 'arid', array['dry']::text[]),
    ('sesame', 'arid', array['dry']::text[]),
    ('cardamom', 'tropical', array['rainy']::text[])
),
regions as (
  select
    plant.id as plant_id,
    w.climate_zone,
    hemisphere.name as hemisphere,
    case w.climate_zone
      when 'cold' then array[4, 5, 6, 7]::smallint[]
      when 'arid' then array[2, 3, 4, 9, 10, 11]::smallint[]
      when 'tropical' then array[3, 4, 5, 6, 7, 8]::smallint[]
      else array[3, 4, 5, 8, 9]::smallint[]
    end as north_sowing,
    case w.climate_zone
      when 'cold' then array[8, 9, 10, 11]::smallint[]
      when 'arid' then array[5, 6, 7, 12, 1, 2]::smallint[]
      when 'tropical' then array[9, 10, 11, 12, 1, 2]::smallint[]
      else array[6, 7, 8, 11, 12]::smallint[]
    end as north_harvest,
    w.tropical_seasons
  from windows as w
  join public.plants as plant on plant.slug = w.slug
  cross join (values ('north'::text), ('south'::text)) as hemisphere(name)
  union all
  select
    plant.id,
    w.climate_zone,
    'tropical',
    array[1, 2, 3, 4]::smallint[],
    array[6, 7, 8, 9, 10, 11, 12]::smallint[],
    w.tropical_seasons
  from windows as w
  join public.plants as plant on plant.slug = w.slug
  where w.climate_zone = 'tropical'
)
insert into public.plant_regions (
  plant_id, climate_zone, hemisphere, sowing_months, harvest_months,
  sowing_seasons, harvest_seasons
)
select
  plant_id,
  climate_zone,
  hemisphere,
  case when hemisphere = 'south'
    then array(select ((((month.value + 5) % 12) + 1)::smallint) from unnest(north_sowing) as month(value))
    else north_sowing
  end,
  case when hemisphere = 'south'
    then array(select ((((month.value + 5) % 12) + 1)::smallint) from unnest(north_harvest) as month(value))
    else north_harvest
  end,
  case when hemisphere = 'tropical' then tropical_seasons else '{}'::text[] end,
  case when hemisphere = 'tropical' then array['dry', 'rainy']::text[] else '{}'::text[] end
from regions
on conflict (plant_id, climate_zone, hemisphere) do nothing;

insert into public.plant_companions (plant_id, companion_id, relation)
select plant.id, companion.id, pair.relation
from (values
  ('papa-criolla', 'bean', 'friend'),
  ('papa-criolla', 'tomato', 'foe'),
  ('quinoa', 'bean', 'friend'),
  ('oca', 'corn', 'friend'),
  ('arracacha', 'bean', 'friend'),
  ('lulo', 'bean', 'friend'),
  ('maracuya', 'lemongrass', 'friend'),
  ('uchuva', 'basil', 'friend'),
  ('pitahaya', 'moringa', 'friend'),
  ('guava', 'basil', 'friend'),
  ('guanabana', 'lemongrass', 'friend'),
  ('cherimoya', 'basil', 'friend'),
  ('camote', 'corn', 'friend'),
  ('rice', 'soybean', 'friend'),
  ('rice', 'okra', 'foe'),
  ('soybean', 'corn', 'friend'),
  ('bok-choy', 'dill', 'friend'),
  ('bok-choy', 'nasturtium', 'friend'),
  ('daikon', 'lettuce', 'friend'),
  ('taro', 'lemongrass', 'friend'),
  ('lemongrass', 'tomato', 'friend'),
  ('tea', 'moringa', 'friend'),
  ('lychee', 'lemongrass', 'friend'),
  ('jackfruit', 'moringa', 'friend'),
  ('okra', 'bean', 'friend'),
  ('sorghum', 'bean', 'friend'),
  ('pearl-millet', 'bean', 'friend'),
  ('teff', 'chickpea', 'friend'),
  ('moringa', 'chili', 'friend'),
  ('chickpea', 'onion', 'friend'),
  ('lentil', 'garlic', 'friend'),
  ('fava-bean', 'garlic', 'foe'),
  ('leek', 'carrot', 'friend'),
  ('artichoke', 'lettuce', 'friend'),
  ('date-palm', 'moringa', 'friend'),
  ('macadamia', 'basil', 'friend'),
  ('coconut', 'lemongrass', 'friend'),
  ('breadfruit', 'moringa', 'friend'),
  ('turnip', 'bean', 'friend'),
  ('asparagus', 'tomato', 'friend'),
  ('amaranth', 'bean', 'friend'),
  ('sesame', 'chickpea', 'friend'),
  ('cardamom', 'ginger', 'friend')
) as pair(plant_slug, companion_slug, relation)
join public.plants as plant on plant.slug = pair.plant_slug
join public.plants as companion on companion.slug = pair.companion_slug
on conflict (plant_id, companion_id) do nothing;
