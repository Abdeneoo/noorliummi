import Tv from '@/components/Tv';
import { CITIES } from '@/lib/cities';
export const dynamic = 'force-static';
/** The TV screen. Stations and reciters are fetched in the browser from the same public API the extension uses. */
export default function Page() { return <Tv cities={CITIES.map((c) => ({ id: c.id, ar: c.ar, lat: c.lat, lng: c.lng, tz: c.tz, method: c.method }))} />; }
