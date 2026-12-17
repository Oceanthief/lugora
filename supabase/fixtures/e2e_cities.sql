-- Cidades fictícias do exterior para os testes de fluxo do "Já estive" (Playwright, em web/e2e). A CI
-- não carrega as cidades do mundo, então os testes marcam estas. Pode rodar quantas vezes quiser: o
-- iso_code e o gers_id "e2e-..." impedem repetir. Um db reset as tira.

-- Com a base carregada, os países de verdade já existem e nada muda. Sem ela, entram retângulos.
insert into public.countries (name, iso_code, boundary, is_territory)
values
  ('Portugal', 'PT', 'SRID=4326;MULTIPOLYGON(((-10 36,-6 36,-6 43,-10 43,-10 36)))', false),
  ('Argentina', 'AR', 'SRID=4326;MULTIPOLYGON(((-74 -56,-53 -56,-53 -21,-74 -21,-74 -56)))', false),
  ('Aruba', 'AW', null, true),
  -- Área em disputa: o Overture dá a ela um código X, e ela não conta como país.
  ('Cisjordânia', 'XW', 'SRID=4326;MULTIPOLYGON(((34.9 31.3,35.6 31.3,35.6 32.6,34.9 32.6,34.9 31.3)))', false)
on conflict (iso_code) do nothing;

insert into public.cities (name, state, country_id, location, prominence, gers_id)
select
  fixture.name,
  fixture.state,
  country.id,
  extensions.ST_SetSRID(extensions.ST_MakePoint(fixture.longitude, fixture.latitude), 4326)::extensions.geography,
  50,
  fixture.gers_id
from (values
  ('Porto Teste E2E', 'Porto', 'PT', -8.61, 41.15, 'e2e-porto'),
  ('Rosário Teste E2E', 'Santa Fé', 'AR', -60.64, -32.95, 'e2e-rosario'),
  ('Ilha Teste E2E', null, 'AW', -70.03, 12.52, 'e2e-ilha'),
  ('Aldeia Teste E2E', null, 'XW', 35.2, 31.9, 'e2e-aldeia')
) as fixture (name, state, iso_code, longitude, latitude, gers_id)
join public.countries as country on country.iso_code = fixture.iso_code
on conflict (gers_id) do nothing;
