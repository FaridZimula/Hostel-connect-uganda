import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/prisma';

export const revalidate = 3600;

const BASE_URL = 'https://www.hostelconnectug.com';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/hostels`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/cookie-policy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  try {
    const hostels = await prisma.hostel.findMany({
      where: {
        approvalStatus: 'approved',
        status: { not: 'suspended' },
      },
      select: {
        id: true,
        lastAvailabilityConfirmedAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const hostelRoutes: MetadataRoute.Sitemap = hostels.map((hostel) => ({
      url: `${BASE_URL}/hostels/${hostel.id}`,
      lastModified: hostel.lastAvailabilityConfirmedAt ?? hostel.createdAt ?? now,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    return [...staticRoutes, ...hostelRoutes];
  } catch {
    return staticRoutes;
  }
}

