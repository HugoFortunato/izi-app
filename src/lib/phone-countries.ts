export type PhoneCountry = {
  iso2: string;
  name: string;
  dial: string;
  nationalMin: number;
  nationalMax: number;
};

export const DEFAULT_PHONE_COUNTRY_ISO = "BR";

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { iso2: "BR", name: "Brasil", dial: "55", nationalMin: 10, nationalMax: 11 },
  {
    iso2: "ZA",
    name: "África do Sul",
    dial: "27",
    nationalMin: 9,
    nationalMax: 9,
  },
  {
    iso2: "DE",
    name: "Alemanha",
    dial: "49",
    nationalMin: 10,
    nationalMax: 13,
  },
  { iso2: "AO", name: "Angola", dial: "244", nationalMin: 9, nationalMax: 9 },
  {
    iso2: "AR",
    name: "Argentina",
    dial: "54",
    nationalMin: 10,
    nationalMax: 11,
  },
  { iso2: "AU", name: "Austrália", dial: "61", nationalMin: 9, nationalMax: 9 },
  { iso2: "AT", name: "Áustria", dial: "43", nationalMin: 10, nationalMax: 13 },
  { iso2: "BE", name: "Bélgica", dial: "32", nationalMin: 8, nationalMax: 9 },
  { iso2: "BO", name: "Bolívia", dial: "591", nationalMin: 8, nationalMax: 8 },
  {
    iso2: "CV",
    name: "Cabo Verde",
    dial: "238",
    nationalMin: 7,
    nationalMax: 7,
  },
  { iso2: "CA", name: "Canadá", dial: "1", nationalMin: 10, nationalMax: 10 },
  { iso2: "CL", name: "Chile", dial: "56", nationalMin: 9, nationalMax: 9 },
  { iso2: "CN", name: "China", dial: "86", nationalMin: 11, nationalMax: 11 },
  {
    iso2: "CO",
    name: "Colômbia",
    dial: "57",
    nationalMin: 10,
    nationalMax: 10,
  },
  { iso2: "EC", name: "Equador", dial: "593", nationalMin: 8, nationalMax: 9 },
  { iso2: "ES", name: "Espanha", dial: "34", nationalMin: 9, nationalMax: 9 },
  {
    iso2: "US",
    name: "Estados Unidos",
    dial: "1",
    nationalMin: 10,
    nationalMax: 10,
  },
  { iso2: "FR", name: "França", dial: "33", nationalMin: 9, nationalMax: 9 },
  {
    iso2: "GW",
    name: "Guiné-Bissau",
    dial: "245",
    nationalMin: 9,
    nationalMax: 9,
  },
  { iso2: "IN", name: "Índia", dial: "91", nationalMin: 10, nationalMax: 10 },
  { iso2: "IE", name: "Irlanda", dial: "353", nationalMin: 9, nationalMax: 9 },
  { iso2: "IT", name: "Itália", dial: "39", nationalMin: 9, nationalMax: 11 },
  { iso2: "JP", name: "Japão", dial: "81", nationalMin: 10, nationalMax: 10 },
  { iso2: "MX", name: "México", dial: "52", nationalMin: 10, nationalMax: 10 },
  {
    iso2: "MZ",
    name: "Moçambique",
    dial: "258",
    nationalMin: 9,
    nationalMax: 9,
  },
  {
    iso2: "NZ",
    name: "Nova Zelândia",
    dial: "64",
    nationalMin: 8,
    nationalMax: 10,
  },
  {
    iso2: "NL",
    name: "Países Baixos",
    dial: "31",
    nationalMin: 9,
    nationalMax: 9,
  },
  { iso2: "PY", name: "Paraguai", dial: "595", nationalMin: 9, nationalMax: 9 },
  { iso2: "PE", name: "Peru", dial: "51", nationalMin: 9, nationalMax: 9 },
  { iso2: "PT", name: "Portugal", dial: "351", nationalMin: 9, nationalMax: 9 },
  {
    iso2: "GB",
    name: "Reino Unido",
    dial: "44",
    nationalMin: 10,
    nationalMax: 10,
  },
  { iso2: "CH", name: "Suíça", dial: "41", nationalMin: 9, nationalMax: 9 },
  {
    iso2: "TL",
    name: "Timor-Leste",
    dial: "670",
    nationalMin: 8,
    nationalMax: 8,
  },
  { iso2: "UY", name: "Uruguai", dial: "598", nationalMin: 8, nationalMax: 8 },
  {
    iso2: "VE",
    name: "Venezuela",
    dial: "58",
    nationalMin: 10,
    nationalMax: 10,
  },
];

const COUNTRY_BY_ISO = new Map(
  PHONE_COUNTRIES.map((country) => [country.iso2, country])
);

const COUNTRIES_BY_DIAL_LENGTH = [...PHONE_COUNTRIES].sort(
  (a, b) => b.dial.length - a.dial.length
);

export function findPhoneCountry(iso2: string): PhoneCountry {
  const code = iso2.trim().toUpperCase();
  return COUNTRY_BY_ISO.get(code) ?? PHONE_COUNTRIES[0];
}

export function countriesMatchingDialPrefix(): PhoneCountry[] {
  return COUNTRIES_BY_DIAL_LENGTH;
}
