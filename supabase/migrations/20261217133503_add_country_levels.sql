-- Faixas de cor dos países no mapa (seção 7.4): onde começa cada nível, em lugares distintos.
-- Mesmo formato de map_city_levels. Quem lê é o app, com as permissões que app_parameters já tem:
-- todo mundo lê, ninguém pela API cria, altera ou apaga.
insert into public.app_parameters (key, value, description) values (
  'map_country_levels',
  '[1, 2, 11, 31]',
  'Mapa: número de lugares distintos de um país em que começam os níveis 1 a 4 da cor (seção 7.4).'
);
