import { NextRequest, NextResponse } from 'next/server';
import { searchMedia } from '@/lib/api-adapters';
import { MediaType } from '@/types/media';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    const type = (searchParams.get('type') || 'movie') as MediaType;
    const rawPage = parseInt(searchParams.get('page') || '1', 10);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.min(20, rawPage) : 1;

    const validTypes: MediaType[] = ['movie', 'show', 'anime', 'book', 'game'];
    const selectedType = validTypes.includes(type) ? type : 'movie';

    const results = await searchMedia(query, selectedType, page);

    let crossCategorySuggestion: {
      type: MediaType;
      label: string;
      count: number;
      sampleTitle: string;
    } | null = null;

    if (results.length === 0 && query.trim().length >= 3) {
      const allTypes: { type: MediaType; label: string }[] = [
        { type: 'game', label: 'Videospiel' },
        { type: 'movie', label: 'Film' },
        { type: 'show', label: 'Serie' },
        { type: 'anime', label: 'Anime' },
        { type: 'book', label: 'Buch' },
      ];
      const otherTypes = allTypes.filter((t) => t.type !== selectedType);

      const settled = await Promise.allSettled(
        otherTypes.map(async (other) => ({
          other,
          otherResults: await searchMedia(query, other.type),
        }))
      );

      for (const res of settled) {
        if (res.status === 'fulfilled' && res.value.otherResults.length > 0) {
          crossCategorySuggestion = {
            type: res.value.other.type,
            label: res.value.other.label,
            count: res.value.otherResults.length,
            sampleTitle: res.value.otherResults[0].title,
          };
          break;
        }
      }
    }

    return NextResponse.json({
      results,
      count: results.length,
      query,
      type: selectedType,
      page,
      hasMore: !query.trim() && results.length > 0 && page < 20,
      crossCategorySuggestion,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error in /api/search:', error);
    return NextResponse.json(
      { error: 'Fehler bei der externen Mediensuche' },
      { status: 500 }
    );
  }
}
