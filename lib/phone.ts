import {
	AsYouType,
	getCountryCallingCode,
	getExampleNumber,
	parsePhoneNumberFromString,
	validatePhoneNumberLength,
	type CountryCode,
} from 'libphonenumber-js/max';
import examples from 'libphonenumber-js/mobile/examples';

/** Países do seletor. Brasil, Argentina e Paraguai ficam no topo por causa da fronteira. */
export const PHONE_COUNTRIES: { iso: CountryCode; name: string }[] = [
	{ iso: 'BR', name: 'Brasil' },
	{ iso: 'AR', name: 'Argentina' },
	{ iso: 'PY', name: 'Paraguai' },
	{ iso: 'DE', name: 'Alemanha' },
	{ iso: 'BO', name: 'Bolívia' },
	{ iso: 'CL', name: 'Chile' },
	{ iso: 'CO', name: 'Colômbia' },
	{ iso: 'EC', name: 'Equador' },
	{ iso: 'ES', name: 'Espanha' },
	{ iso: 'US', name: 'Estados Unidos' },
	{ iso: 'FR', name: 'França' },
	{ iso: 'IT', name: 'Itália' },
	{ iso: 'MX', name: 'México' },
	{ iso: 'PE', name: 'Peru' },
	{ iso: 'PT', name: 'Portugal' },
	{ iso: 'GB', name: 'Reino Unido' },
	{ iso: 'UY', name: 'Uruguai' },
	{ iso: 'VE', name: 'Venezuela' },
];

export type PhoneCountry = (typeof PHONE_COUNTRIES)[number]['iso'];

const SUPPORTED = new Set<CountryCode>(PHONE_COUNTRIES.map((c) => c.iso));

export function isPhoneCountry(value: string): value is PhoneCountry {
	return SUPPORTED.has(value as CountryCode);
}

export function countryDialCode(country: PhoneCountry): string {
	return String(getCountryCallingCode(country));
}

function isMobileType(type: string | undefined): boolean {
	return type === 'MOBILE' || type === 'FIXED_LINE_OR_MOBILE';
}

function nationalDigits(raw: string, country: PhoneCountry): string {
	const trimmed = raw.trim();
	let digits = trimmed.replace(/\D/g, '');
	if (!digits) return '';

	const dial = countryDialCode(country);
	if (trimmed.startsWith('+') || trimmed.startsWith('00')) {
		const intl = trimmed.startsWith('00') ? digits.replace(/^00/, '') : digits;
		if (intl.startsWith(dial)) digits = intl.slice(dial.length);
	}

	const parsed = parsePhoneNumberFromString(digits, country);
	if (parsed?.isValid() && parsed.country === country) {
		return String(parsed.nationalNumber);
	}

	if (digits.startsWith(dial)) {
		const intl = parsePhoneNumberFromString('+' + digits);
		if (intl?.isValid() && intl.country === country) return String(intl.nationalNumber);
	}

	while (digits.length > 0 && validatePhoneNumberLength(digits, country) === 'TOO_LONG') {
		if (digits.startsWith(dial) && digits.length > dial.length + 6) {
			digits = digits.slice(dial.length);
			continue;
		}
		digits = digits.slice(0, -1);
	}
	return digits;
}

/** Máscara do país enquanto a pessoa digita. Brasil usa (DD) 9XXXX-XXXX; os outros, o formato internacional sem o DDI. */
export function formatPhoneInput(raw: string, country: PhoneCountry): string {
	const digits = nationalDigits(raw, country);
	if (!digits) return '';
	if (country === 'BR') return new AsYouType('BR').input(digits);

	const dial = countryDialCode(country);
	const intl = new AsYouType(country).input('+' + dial + digits);
	const prefix = '+' + dial;
	return intl.startsWith(prefix) ? intl.slice(prefix.length).trim() : intl;
}

export function phonePlaceholder(country: PhoneCountry): string {
	const example = getExampleNumber(country, examples);
	if (!example) return '';
	if (country === 'BR') return example.formatNational();
	const prefix = '+' + countryDialCode(country);
	const intl = example.formatInternational();
	return intl.startsWith(prefix) ? intl.slice(prefix.length).trim() : example.formatNational();
}

type StoreOpts = { mobileOnly?: boolean };

function acceptParsed(
	parsed: ReturnType<typeof parsePhoneNumberFromString>,
	opts?: StoreOpts,
): string | null {
	if (!parsed?.isValid() || !parsed.country || !SUPPORTED.has(parsed.country)) return null;
	if (opts?.mobileOnly) {
		const type = parsed.getType();
		if (type && !isMobileType(type)) return null;
	}
	if (parsed.country === 'BR') return String(parsed.nationalNumber);
	return parsed.number.replace(/\D/g, '');
}

/** Número canônico para gravar. Brasil fica DDD + número; os outros vão com DDI, sem o +. */
export function storedPhone(raw: string, country: PhoneCountry, opts?: StoreOpts): string | null {
	const digits = raw.replace(/\D/g, '');
	if (!digits) return null;
	const national = acceptParsed(parsePhoneNumberFromString(digits, country), opts);
	if (national) return national;
	const intl = parsePhoneNumberFromString('+' + digits);
	if (intl?.country !== country) return null;
	return acceptParsed(intl, opts);
}

/**
 * Valida dígitos já enviados à API, sem o país escolhido na tela.
 * Brasil continua aceito com ou sem 55. Outros países precisam do DDI.
 */
export function storedPhoneFromDigits(raw: string, opts?: StoreOpts): string | null {
	const digits = String(raw || '').replace(/\D/g, '');
	if (!digits) return null;

	if (digits.length === 10 || digits.length === 11 || (digits.startsWith('55') && digits.length <= 13)) {
		const br = acceptParsed(parsePhoneNumberFromString(digits, 'BR'), opts);
		if (br) return br;
	}

	return acceptParsed(parsePhoneNumberFromString('+' + digits), opts);
}

export function phoneLookupKeys(stored: string): string[] {
	const digits = String(stored || '').replace(/\D/g, '');
	const keys = new Set<string>();
	if (digits) keys.add(digits);
	if (/^\d{10,11}$/.test(digits)) keys.add('55' + digits);
	if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) keys.add(digits.slice(2));
	return Array.from(keys);
}

/** Reabre um telefone gravado no seletor e na máscara certos. */
export function splitStoredPhone(stored: string): { country: PhoneCountry; display: string } {
	const digits = String(stored || '').replace(/\D/g, '');
	if (!digits) return { country: 'BR', display: '' };

	if (digits.length === 10 || digits.length === 11) {
		const br = parsePhoneNumberFromString(digits, 'BR');
		if (br?.isValid() && br.country === 'BR') {
			return { country: 'BR', display: formatPhoneInput(String(br.nationalNumber), 'BR') };
		}
	}

	const intl = parsePhoneNumberFromString('+' + digits);
	if (intl?.isValid() && intl.country && isPhoneCountry(intl.country)) {
		return {
			country: intl.country,
			display: formatPhoneInput(String(intl.nationalNumber), intl.country),
		};
	}

	return { country: 'BR', display: formatPhoneInput(digits, 'BR') };
}

/** Dígitos no formato internacional, para envio de WhatsApp. */
export function toE164Digits(input: string): string | null {
	const digits = String(input || '').replace(/\D/g, '');
	if (!digits) return null;
	if (digits.length === 10 || digits.length === 11) {
		const br = parsePhoneNumberFromString(digits, 'BR');
		if (br?.isValid() && br.country === 'BR') return br.number.replace(/\D/g, '');
	}
	const intl = parsePhoneNumberFromString('+' + digits);
	if (intl?.isValid()) return intl.number.replace(/\D/g, '');
	return null;
}
