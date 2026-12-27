/** Ge'ez letters on the dataset tiles. At most 64, because half of the glyph sheet is theirs. */
export const GEEZ = [..."ሀለሐመሠረሰሸቀበተቸኀነኘአከኸወዐዘዠየደጀገጠጨጰጸፀፈፐሁሉሙሩሱሹቁቡቱቹኑኙኡኩዉዙዩዱጁጉጡጩጹፉ"];

/** Characters on the record tiles: pseudonyms and fingerprints. */
export const LATIN = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ-0123456789abcdef"];

export const LATIN_START = 64;
export const latinGlyph = (character: string) => LATIN_START + LATIN.indexOf(character);
