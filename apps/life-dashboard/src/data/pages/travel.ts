/** Made-up trips: places visited, the wishlist and what is coming up. Dates are counted from today. */
import { addDays, TODAY } from '../../lib/date'

const tripRows: [name: string, status: string, region: string, type: string, cities: string][] = [
  ['Norway', 'Done', 'Europe', 'Nature', 'Bergen, Oslo'],
  ['Ireland', 'Done', 'Europe', 'City', 'Dublin, Galway'],
  ['Croatia', 'Done', 'Europe', 'Beach', 'Split'],
  ['Belgium', 'Done', 'Europe', 'City', 'Ghent, Bruges (twice)'],
  ['Estonia', 'Done', 'Europe', 'City', 'Tallinn'],
  ['Morocco', 'Done', 'Africa', 'City', 'Fes'],
  ['Kenya', 'Done', 'Africa', 'Nature', ''],
  ['Malaysia', 'Done', 'Asia', 'Beach', 'Penang'],
  ['South Korea', 'Done', 'Asia', 'City', 'Seoul, Busan'],
  ['Canada', 'Done', 'North America', 'Nature', 'Banff'],
  ['Mexico', 'Done', 'North America', 'Beach', 'Oaxaca'],
  ['Uruguay', 'Done', 'South America', 'Beach', 'Montevideo'],
  ['New Zealand', 'Dream', 'Oceania', 'Nature', ''],
  ['Mongolia', 'Dream', 'Asia', 'Nature', ''],
  ['Scottish Highlands', 'Dream', 'Europe', 'Nature', ''],
  ['Madeira', 'Dream', 'Europe', 'Nature', ''],
  ['Botswana', 'Dream', 'Africa', 'Nature', ''],
  ['Ecuador', 'Dream', 'South America', 'Nature', ''],
  ['Nepal', 'Dream', 'Asia', 'Nature', ''],
  ['Costa Rica', 'Planning', 'Central America', 'Beach', ''],
]

/** Trip styles of the wishlist (the page groups the wishlist by them) */
const STYLES: Record<string, string[]> = {
  'New Zealand': ['Road Trip', 'Hiking'],
  Mongolia: ['Adventure', 'Road Trip'],
  'Scottish Highlands': ['Hiking', 'Mountains'],
  Madeira: ['Hiking', 'Nature'],
  Botswana: ['Safari', 'Wildlife'],
  Ecuador: ['Wildlife', 'Nature'],
  Nepal: ['Hiking', 'Mountains'],
  'Costa Rica': ['Wildlife', 'Food'],
}

export const travelData = {
  asOf: TODAY,
  fetchedAt: TODAY,
  /** Places that are not a country, and the country to color on the map */
  dreamMap: { 'Scottish Highlands': ['United Kingdom'], Madeira: ['Portugal'] } as Record<string, string[]>,
  trips: tripRows.map(([name, status, region, type, notes], i) => ({
    id: `trip-${i + 1}`,
    name,
    status,
    region,
    types: [type],
    style: STYLES[name] || [],
    duration: status === 'Dream' ? '10 days' : '',
    notes,
  })),
  upcoming: [
    {
      id: 'calendar-1',
      source: 'calendar',
      title: 'Lake cabin week',
      country: 'Slovenia',
      region: 'Europe',
      start: addDays(TODAY, 19),
      end: addDays(TODAY, 26),
      note: 'Train booked',
    },
    {
      id: 'calendar-2',
      source: 'calendar',
      title: 'City weekend',
      country: 'Denmark',
      region: 'Europe',
      start: addDays(TODAY, 64),
      end: addDays(TODAY, 67),
      note: '',
    },
  ],
}
