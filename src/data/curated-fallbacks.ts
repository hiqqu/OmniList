export interface CuratedAnimeFallback {
  rating: number;
  count: number;
  mal: number;
  shortSummary: string;
  summary: string;
  genres?: string[];
}

export const KNOWN_ANIME_FALLBACKS: Record<string, CuratedAnimeFallback> = {
  frieren: {
    rating: 92,
    count: 380000,
    mal: 9.38,
    shortSummary:
      'Die Elfenmagierin Frieren überlebt ihre menschlichen Gefährten und begibt sich auf eine emotionale Reise, um den wahren Wert von Zeit und menschlichen Bindungen zu verstehen.',
    summary:
      'Die Elfenmagierin Frieren und ihre tapferen Gefährten haben den Dämonenkönig besiegt und der Welt nach einem zehnjährigen Kampf Frieden gebracht. Doch für eine langlebige Elfe sind zehn Jahre nur ein Wimpernschlag. Nach dem Abschied vergehen die Jahrzehnte, bis ihre alten Gefährten sterben. Tief berührt von der Erkenntnis, wie flüchtig das menschliche Leben ist, begibt sich Frieren auf eine neue Reise, um die Menschen besser zu verstehen und verlorene Bindungen neu zu knüpfen.',
    genres: ['Fantasy', 'Abenteuer', 'Drama'],
  },
  'jujutsu kaisen': {
    rating: 87,
    count: 420000,
    mal: 8.65,
    shortSummary:
      'Yuji Itadori schluckt einen verfluchten Talisman und wird Teil der Welt der Flüche und Jujutsu-Zauberer an der Tokyo Jujutsu High School.',
    summary:
      'Yuji Itadori ist ein Oberschüler mit außergewöhnlichen körperlichen Fähigkeiten. Als er einen versiegelten Fluchtalisman – einen Finger des legendären Dämonenkönigs Ryomen Sukuna – schluckt, um seine Mitschüler zu retten, teilt er fortan seinen Körper mit dem mächtigsten aller Flüche. Unter der Führung des mächtigen Jujutsu-Zauberers Satoru Gojo tritt Yuji der Tokyo Jujutsu High School bei, um alle Finger zu sammeln und die Menschheit vor böswilligen Flüchen zu beschützen.',
    genres: ['Action', 'Fantasy', 'Supernatural'],
  },
  'solo leveling': {
    rating: 84,
    count: 290000,
    mal: 8.32,
    shortSummary:
      'Der schwächste Jäger aller Zeiten, Sung Jin-Woo, erhält nach einem tödlichen Dungeon eine geheime Quest, die nur er sehen und aufleveln kann.',
    summary:
      'Vor über einem Jahrzehnt öffneten sich mysteriöse Tore, die unsere Welt mit finsteren Dungeons voller Monster verbinden. Sung Jin-Woo gilt als der schwächste Jäger der gesamten Menschheit. Nach einer tödlichen Falle in einem Doppel-Dungeon erhält er jedoch als einziger Überlebender ein geheimnisvolles Quest-System, das nur er sehen kann. Mit jedem abgeschlossenen Training und Kampf steigt sein Level unaufhaltsam, bis er zum gefürchteten Schattenmonarchen heranwächst.',
    genres: ['Action', 'Fantasy', 'Abenteuer'],
  },
  'demon slayer': {
    rating: 86,
    count: 510000,
    mal: 8.52,
    shortSummary:
      'Tanjiro Kamado will seine in einen Dämon verwandelte Schwester Nezuko retten und schließt sich dem Demon Slayer Corps an.',
    summary:
      'Im Japan der Taisho-Ära wird das friedliche Leben des herzensguten Köhlersohns Tanjiro Kamado zerstört, als ein Dämon seine Familie ermordet. Seine jüngere Schwester Nezuko überlebt als Einzige, wurde jedoch selbst in einen Dämon verwandelt. Um Nezuko wieder in einen Menschen zurückzuverwandeln und den Mörder seiner Familie zur Rechenschaft zu ziehen, schließt sich Tanjiro dem geheimen Dämonenjäger-Korps an.',
    genres: ['Action', 'Fantasy', 'Historie'],
  },
  'attack on titan': {
    rating: 89,
    count: 650000,
    mal: 8.92,
    shortSummary:
      'Nachdem die Mauern seiner Heimatstadt von kolossalen Titanen durchbrochen wurden, schwört Eren Jaeger, jeden einzelnen Titanen auszulöschen.',
    summary:
      'Seit einem Jahrhundert lebt der Rest der Menschheit hinter gigantischen Mauern, die Schutz vor den menschenfressenden Titanen bieten. Als ein kolossaler Titan das äußere Tor durchbricht, muss der junge Eren Jäger miterleben, wie seine Mutter verschlungen wird. Voller Zorn schwört er, jeden einzelnen Titanen auf Erden auszulöschen, und tritt gemeinsam mit Mikasa und Armin dem Aufklärungstrupp bei.',
    genres: ['Action', 'Drama', 'Mystery', 'Fantasy'],
  },
};

export function findCuratedAnimeFallback(title: string): CuratedAnimeFallback | null {
  const lower = (title || '').toLowerCase();
  if (!lower) return null;
  if (lower.includes('kimetsu')) return KNOWN_ANIME_FALLBACKS['demon slayer'];
  if (lower.includes('shingeki')) return KNOWN_ANIME_FALLBACKS['attack on titan'];
  for (const [key, val] of Object.entries(KNOWN_ANIME_FALLBACKS)) {
    if (lower.includes(key)) return val;
  }
  return null;
}
