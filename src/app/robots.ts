import { MetadataRoute } from 'next'
 
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/payment/'],
    },
    sitemap: 'https://skyprimehospitality.com/sitemap.xml',
  }
}
