// Ley 2300 de 2023 (arts. 3 y 5): los mensajes comerciales solo salen lunes a viernes de 7:00 a
// 19:00 y sábados de 8:00 a 15:00, hora de Colombia. Nunca domingos ni festivos.

const DIA = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const fecha = (anio: number, mes: number, dia: number) => Date.UTC(anio, mes - 1, dia);
const alLunes = (ms: number) => ms + ((8 - new Date(ms).getUTCDay()) % 7) * DIA;

/** Domingo de Pascua (algoritmo de Meeus/Jones/Butcher). */
function pascua(a: number) {
  const g = a % 19, c = Math.floor(a / 100), k = a % 100;
  const h = (19 * g + c - Math.floor(c / 4) - Math.floor((c - Math.floor((c + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (c % 4) + 2 * Math.floor(k / 4) - h - (k % 4)) % 7;
  const m = Math.floor((g + 11 * h + 22 * l) / 451);
  return fecha(a, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
}

/** Festivos de Colombia: fijos, trasladados al lunes (Ley 51 de 1983) y los que dependen de Pascua. */
export function festivos(anio: number): Set<string> {
  const fijos = [[1, 1], [5, 1], [7, 20], [8, 7], [12, 8], [12, 25]].map(([m, d]) => fecha(anio, m, d));
  const trasladados = [[1, 6], [3, 19], [6, 29], [8, 15], [10, 12], [11, 1], [11, 11]].map(([m, d]) => alLunes(fecha(anio, m, d)));
  const p = pascua(anio);
  // jueves y viernes santo; Ascensión, Corpus Christi y Sagrado Corazón (ya en lunes)
  const santos = [-3, -2, 43, 64, 71].map((d) => p + d * DIA);
  return new Set([...fijos, ...trasladados, ...santos].map(iso));
}

export function puedeEnviar(ahora = new Date()): { puede: boolean; motivo: string } {
  const bogota = new Date(ahora.getTime() - 5 * 3_600_000); // Colombia no cambia de hora
  const hoy = bogota.toISOString().slice(0, 10);
  const dia = bogota.getUTCDay();
  const hora = bogota.getUTCHours();
  const no = (motivo: string) => ({ puede: false, motivo });
  if (dia === 0) return no("es domingo");
  if (festivos(bogota.getUTCFullYear()).has(hoy)) return no("es festivo en Colombia");
  const [desde, hasta] = dia === 6 ? [8, 15] : [7, 19];
  if (hora < desde || hora >= hasta) return no(`fuera del horario permitido (${desde}:00 a ${hasta}:00)`);
  return { puede: true, motivo: `dentro del horario (hasta las ${hasta}:00)` };
}
