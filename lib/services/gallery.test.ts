import { describe, it, expect, vi, afterEach } from 'vitest';
import { galleryApi } from './gallery';

describe('galleryApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses public endpoint for getAll and normalizes _id to id', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            _id: 'photo-1',
            image: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
            location: 'Semarang',
            coordinates: '7°00S 110°24E',
            altitude: '1200 ft',
            date: '2026-01-01',
            camera: 'iPhone',
            heading: '090°',
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const photos = await galleryApi.getAll();
    expect(photos).toHaveLength(1);
    expect(photos[0].id).toBe('photo-1');
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/gallery$/);
  });

  it('routes admin mutations through /api/admin/gallery', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ id: 'photo-1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    );

    await galleryApi.create({
      image: 'https://example.com/a.jpg',
      location: 'Kudus',
      coordinates: '6°48S 110°50E',
      altitude: '500 ft',
      date: '2026-01-02',
      camera: 'Sony',
      heading: '180°',
    });
    await galleryApi.update('photo-1', { location: 'Demak' });
    await galleryApi.delete('photo-1');

    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/admin/gallery');
    expect(String(fetchMock.mock.calls[1][0])).toContain('/api/admin/gallery/photo-1');
    expect(String(fetchMock.mock.calls[2][0])).toContain('/api/admin/gallery/photo-1');
  });
});
