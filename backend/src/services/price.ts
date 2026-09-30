/**
 * Los precios llegan como texto desde Google Flights ("MXN 12,345", "$1,234.56").
 * Quitar todo lo que no sea digito no basta: "1,234.56" se convierte en 123456,
 * cien veces el valor real.
 *
 * Se separa el simbolo de miles del decimal usando el ultimo separador que
 * aparece, y se trata el caso de un unico separador segun los digitos que siguen.
 */
export function parsePrice(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.round(value) : 0;
  }
  if (typeof value !== 'string') return 0;

  // Conserva solo digitos, coma, punto y signo para poder detectar separadores.
  let limpio = value.replace(/[^\d.,-]/g, '');
  if (limpio === '') return 0;

  const negativo = limpio.startsWith('-');
  if (negativo) limpio = limpio.slice(1);

  const ultimaComa = limpio.lastIndexOf(',');
  const ultimoPunto = limpio.lastIndexOf('.');
  const posDecimal = Math.max(ultimaComa, ultimoPunto);

  if (posDecimal === -1) {
    const n = parseInt(limpio.replace(/[.,]/g, ''), 10);
    return Number.isFinite(n) ? (negativo ? -n : n) : 0;
  }

  const decimal = limpio[posDecimal];
  const decimalPos = limpio.slice(posDecimal + 1);
  const entero = limpio.slice(0, posDecimal).replace(/[.,]/g, '');

  // Varias apariciones del mismo separador = formato de miles ("12,345,678").
  // Una sola aparicion: decimal si le siguen exactamente dos digitos.
  const apariciones = limpio.split(decimal).length - 1;
  const esMiles =
    apariciones > 1 || (apariciones === 1 && decimalPos.length !== 2 && entero.length > 0);

  let n: number;
  if (esMiles) {
    n = parseInt(`${entero}${decimalPos}`, 10);
  } else {
    const frac = (decimalPos.match(/^\d{1,2}/) || ['0'])[0];
    n = parseInt(entero || '0', 10) * 100 + parseInt(frac, 10);
  }

  if (!Number.isFinite(n)) return 0;
  n = Math.round(n / (esMiles ? 1 : 100));
  return negativo ? -n : n;
}
