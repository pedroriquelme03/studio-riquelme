import React from 'react';
import {
	PHONE_COUNTRIES,
	countryDialCode,
	formatPhoneInput,
	phonePlaceholder,
	type PhoneCountry,
} from '../lib/phone';

type PhoneFieldProps = {
	id?: string;
	country: PhoneCountry;
	onCountryChange: (country: PhoneCountry) => void;
	value: string;
	onChange: (value: string) => void;
	required?: boolean;
	disabled?: boolean;
	/** No login, a mesma caixa também aceita e-mail. */
	allowEmail?: boolean;
};

const controlClass =
	'bg-surface-overlay border border-line rounded-lg p-3 text-white focus:ring-gold focus:border-gold';

const PhoneField: React.FC<PhoneFieldProps> = ({
	id,
	country,
	onCountryChange,
	value,
	onChange,
	required,
	disabled,
	allowEmail,
}) => {
	const emailMode = Boolean(allowEmail && /[a-zA-Z@]/.test(value));

	return (
		<div className="flex flex-col sm:flex-row gap-2">
			{!emailMode && (
				<select
					aria-label="País do telefone"
					value={country}
					disabled={disabled}
					onChange={(e) => {
						const next = e.target.value as PhoneCountry;
						onCountryChange(next);
						onChange(formatPhoneInput(value, next));
					}}
					className={`${controlClass} sm:w-44 shrink-0`}
				>
					{PHONE_COUNTRIES.map((c) => (
						<option key={c.iso} value={c.iso}>
							{c.name} +{countryDialCode(c.iso)}
						</option>
					))}
				</select>
			)}
			<input
				id={id}
				type={emailMode ? 'text' : 'tel'}
				inputMode={emailMode ? 'email' : 'tel'}
				autoComplete={emailMode ? 'username' : 'tel'}
				value={value}
				required={required}
				disabled={disabled}
				placeholder={
					emailMode
						? 'seu@email.com'
						: allowEmail
							? `${phonePlaceholder(country)} ou e-mail`
							: phonePlaceholder(country)
				}
				onChange={(e) => {
					const next = e.target.value;
					if (allowEmail && /[a-zA-Z@]/.test(next)) {
						onChange(next);
						return;
					}
					onChange(formatPhoneInput(next, country));
				}}
				className={`${controlClass} w-full min-w-0`}
			/>
		</div>
	);
};

export default PhoneField;
