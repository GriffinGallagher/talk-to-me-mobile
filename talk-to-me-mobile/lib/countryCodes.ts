/**
 * Country name, flag emoji, and dial code for phone number entry.
 * Sorted by country name for picker display.
 */
export interface CountryCode {
  name: string;
  flag: string;
  dial: string;
}

export const COUNTRY_CODES: CountryCode[] = [
  { name: "United States", flag: "🇺🇸", dial: "+1" },
  { name: "Canada", flag: "🇨🇦", dial: "+1" },
  { name: "United Kingdom", flag: "🇬🇧", dial: "+44" },
  { name: "Afghanistan", flag: "🇦🇫", dial: "+93" },
  { name: "Albania", flag: "🇦🇱", dial: "+355" },
  { name: "Algeria", flag: "🇩🇿", dial: "+213" },
  { name: "Argentina", flag: "🇦🇷", dial: "+54" },
  { name: "Australia", flag: "🇦🇺", dial: "+61" },
  { name: "Austria", flag: "🇦🇹", dial: "+43" },
  { name: "Bahrain", flag: "🇧🇭", dial: "+973" },
  { name: "Bangladesh", flag: "🇧🇩", dial: "+880" },
  { name: "Belgium", flag: "🇧🇪", dial: "+32" },
  { name: "Brazil", flag: "🇧🇷", dial: "+55" },
  { name: "Bulgaria", flag: "🇧🇬", dial: "+359" },
  { name: "Chile", flag: "🇨🇱", dial: "+56" },
  { name: "China", flag: "🇨🇳", dial: "+86" },
  { name: "Colombia", flag: "🇨🇴", dial: "+57" },
  { name: "Croatia", flag: "🇭🇷", dial: "+385" },
  { name: "Czech Republic", flag: "🇨🇿", dial: "+420" },
  { name: "Denmark", flag: "🇩🇰", dial: "+45" },
  { name: "Egypt", flag: "🇪🇬", dial: "+20" },
  { name: "Estonia", flag: "🇪🇪", dial: "+372" },
  { name: "Finland", flag: "🇫🇮", dial: "+358" },
  { name: "France", flag: "🇫🇷", dial: "+33" },
  { name: "Germany", flag: "🇩🇪", dial: "+49" },
  { name: "Ghana", flag: "🇬🇭", dial: "+233" },
  { name: "Greece", flag: "🇬🇷", dial: "+30" },
  { name: "Hong Kong", flag: "🇭🇰", dial: "+852" },
  { name: "Hungary", flag: "🇭🇺", dial: "+36" },
  { name: "India", flag: "🇮🇳", dial: "+91" },
  { name: "Indonesia", flag: "🇮🇩", dial: "+62" },
  { name: "Iran", flag: "🇮🇷", dial: "+98" },
  { name: "Iraq", flag: "🇮🇶", dial: "+964" },
  { name: "Ireland", flag: "🇮🇪", dial: "+353" },
  { name: "Israel", flag: "🇮🇱", dial: "+972" },
  { name: "Italy", flag: "🇮🇹", dial: "+39" },
  { name: "Japan", flag: "🇯🇵", dial: "+81" },
  { name: "Jordan", flag: "🇯🇴", dial: "+962" },
  { name: "Kenya", flag: "🇰🇪", dial: "+254" },
  { name: "South Korea", flag: "🇰🇷", dial: "+82" },
  { name: "Kuwait", flag: "🇰🇼", dial: "+965" },
  { name: "Lebanon", flag: "🇱🇧", dial: "+961" },
  { name: "Malaysia", flag: "🇲🇾", dial: "+60" },
  { name: "Mexico", flag: "🇲🇽", dial: "+52" },
  { name: "Morocco", flag: "🇲🇦", dial: "+212" },
  { name: "Netherlands", flag: "🇳🇱", dial: "+31" },
  { name: "New Zealand", flag: "🇳🇿", dial: "+64" },
  { name: "Nigeria", flag: "🇳🇬", dial: "+234" },
  { name: "Norway", flag: "🇳🇴", dial: "+47" },
  { name: "Pakistan", flag: "🇵🇰", dial: "+92" },
  { name: "Peru", flag: "🇵🇪", dial: "+51" },
  { name: "Philippines", flag: "🇵🇭", dial: "+63" },
  { name: "Poland", flag: "🇵🇱", dial: "+48" },
  { name: "Portugal", flag: "🇵🇹", dial: "+351" },
  { name: "Puerto Rico", flag: "🇵🇷", dial: "+1" },
  { name: "Romania", flag: "🇷🇴", dial: "+40" },
  { name: "Russia", flag: "🇷🇺", dial: "+7" },
  { name: "Saudi Arabia", flag: "🇸🇦", dial: "+966" },
  { name: "Singapore", flag: "🇸🇬", dial: "+65" },
  { name: "South Africa", flag: "🇿🇦", dial: "+27" },
  { name: "Spain", flag: "🇪🇸", dial: "+34" },
  { name: "Sweden", flag: "🇸🇪", dial: "+46" },
  { name: "Switzerland", flag: "🇨🇭", dial: "+41" },
  { name: "Taiwan", flag: "🇹🇼", dial: "+886" },
  { name: "Thailand", flag: "🇹🇭", dial: "+66" },
  { name: "Turkey", flag: "🇹🇷", dial: "+90" },
  { name: "Ukraine", flag: "🇺🇦", dial: "+380" },
  { name: "United Arab Emirates", flag: "🇦🇪", dial: "+971" },
  { name: "Venezuela", flag: "🇻🇪", dial: "+58" },
  { name: "Vietnam", flag: "🇻🇳", dial: "+84" },
];

const SORTED_COUNTRY_CODES = [...COUNTRY_CODES].sort((a, b) =>
  a.name.localeCompare(b.name)
);

/** Use sorted list for picker display */
export function getCountryCodesForPicker(): CountryCode[] {
  return SORTED_COUNTRY_CODES;
}

/** Default country (US) for initial selection */
export const DEFAULT_COUNTRY: CountryCode =
  COUNTRY_CODES.find((c) => c.dial === "+1" && c.name === "United States") ??
  COUNTRY_CODES[0];
