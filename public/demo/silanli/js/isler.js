// Galerideki işler. Görseller: img/<id>-cizim.webp ve img/<id>-foto.webp
import { ORNEKLER } from './mobilya.js';
export const ISLER = [
  { id: 'salon', ad: 'Salon için duvar kitaplığı', tur: 'Kitaplık', aciklama: 'Meşe gövde, altta kapaklı bölmeler, ortada çekmeceler. Raf aralıkları kitap boylarına göre ayarlandı.', p: { ...ORNEKLER.kitaplik, g: 2400, y: 2200, sutun: 4, hucre: { '0-0': 1, '1-0': 1, '2-0': 1, '3-0': 1, '1-1': 2, '2-1': 2 } } },
  { id: 'bank', ad: 'Dalgalı bank', tur: 'CNC özel iş', aciklama: 'CNC’de kesilen 50 kayın dilim, iki mil üzerinde birleşiyor. Her dilimin profili farklı.', p: { tip: 'bank', g: 1800, y: 430, d: 620, malzeme: 'kayin' }, ozel: true },
  { id: 'tv', ad: 'Yivli kapaklı TV ünitesi', tur: 'TV ünitesi', aciklama: 'Ceviz gövde, metal ayak. Kapaklardaki yivler CNC’de açıldı, ortadaki bölme cihazlara ayrıldı.', p: { ...ORNEKLER.tv } },
  { id: 'konsol', ad: 'Baklava desenli konsol', tur: 'Konsol', aciklama: 'Meşe gövde üzerine gece mavisi lake kapaklar. Kabartma desen tek parça levhaya işlendi.', p: { ...ORNEKLER.konsol } },
  { id: 'masa', ad: 'Altı kişilik yemek masası', tur: 'Masa', aciklama: 'Ceviz tabla, çapraz ayak. Köşeler çocuklu ev için yuvarlatıldı.', p: { ...ORNEKLER.masa, malzeme: 'ceviz', masaAyak: 'capraz', kose: 120 } },
  { id: 'dolap', ad: 'Yatak odası gardırobu', tur: 'Gardırop', aciklama: 'Çerçeveli adaçayı lake kapaklar, pirinç kulp, açık bölmede askı ve raf.', p: { ...ORNEKLER.dolap } },
  { id: 'yatak', ad: 'Çatılı çocuk yatağı', tur: 'CNC özel iş', aciklama: 'Kayın masif dikmeler, yere yakın lata taban. Bütün kenarlar yuvarlatıldı.', p: { tip: 'yatak', g: 1760, y: 1620, d: 900, malzeme: 'kayin' }, ozel: true },
  { id: 'altigen', ad: 'Altıgen duvar rafı', tur: 'Raf', aciklama: 'Altı hücre, gönyeli birleşim. Duvara gizli askıyla takılıyor.', p: { tip: 'altigen', g: 2000, y: 1900, d: 200, malzeme: 'mese' }, ozel: true },
];
