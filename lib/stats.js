// Sign-up figures: per ISO week of creation, how many accounts were created and how many came back.
// Reads only the signups table, which holds no e-mail (it outlives a deleted account).
// ISO week trick: the Thursday of the week decides the ISO year and the week number.
const THURSDAY = "date(created_at, '-3 days', 'weekday 4')";

export const STATS_SQL = `SELECT strftime('%Y', ${THURSDAY}) || '-W' || printf('%02d', (CAST(strftime('%j', ${THURSDAY}) AS INTEGER) - 1) / 7 + 1) AS week, COUNT(*) AS created, COUNT(returned_at) AS returned FROM signups GROUP BY week ORDER BY week`;

export function formatStats(rows) {
  if (!rows.length) return 'Aucun compte.';
  return rows
    .map(({ week, created, returned }) => {
      const share = created ? Math.round((returned / created) * 100) : 0;
      return `${week}  ${created} comptes  ${returned} revenus (${share} %)`;
    })
    .join('\n');
}
