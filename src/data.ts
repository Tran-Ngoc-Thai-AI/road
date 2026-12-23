// Mọi con số cân bằng nằm ở đây. Đơn vị: mét, giây, m/s, đồng.

export const KMH = 1 / 3.6;
export const DT = 1 / 60;
export const START_S = 60;
export const SIDEWALK = 3.5;

export type Zone = 'houses' | 'market' | 'park' | 'tower' | 'bridge';
export type Segment = { len: number; curve: number; grade?: number; zone: Zone };

export type BikeDef = {
  id: string; name: string; desc: string; price: number;
  vmax: number; accel: number; grip: number; durability: number; color: number;
};

export const BIKES: BikeDef[] = [
  { id: 'cub', name: 'Cúp Cà Tàng', desc: 'Xe của ngoại để lại. Kêu to hơn chạy.', price: 0, vmax: 112 * KMH, accel: 8, grip: 1, durability: 100, color: 0x3f9c8f },
  { id: 'so', name: 'Sóng Gió 125', desc: 'Xe số quốc dân, bền và lanh.', price: 6_000_000, vmax: 128 * KMH, accel: 10, grip: 1.12, durability: 130, color: 0xc8342b },
  { id: 'con', name: 'Cọp Côn Tay 150', desc: 'Lên ga là cả xóm biết.', price: 16_000_000, vmax: 148 * KMH, accel: 12.5, grip: 1.25, durability: 150, color: 0x2450c8 },
];

export type RaceDef = {
  id: string; name: string; time: 'morning' | 'rain' | 'night';
  halfWidth: number; grip: number; segments: Segment[];
};

/** R mét thành độ cong; dương là cua phải. */
const R = (r: number) => 1 / r;

export const RACES: RaceDef[] = [
  {
    id: 'cholon', name: 'Sáng Chợ Lớn', time: 'morning', halfWidth: 7, grip: 1,
    segments: [
      { len: 400, curve: 0, zone: 'houses' }, { len: 250, curve: R(420), zone: 'houses' },
      { len: 350, curve: 0, zone: 'market' }, { len: 300, curve: -R(320), zone: 'houses' },
      { len: 300, curve: 0, zone: 'park' }, { len: 250, curve: -R(400), zone: 'houses' },
      { len: 350, curve: 0, zone: 'houses' }, { len: 300, curve: R(280), zone: 'market' },
      { len: 500, curve: 0, zone: 'tower' },
    ],
  },
  {
    id: 'binhthanh', name: 'Chiều mưa Bình Thạnh', time: 'rain', halfWidth: 6.5, grip: 0.78,
    segments: [
      { len: 350, curve: 0, zone: 'houses' }, { len: 260, curve: -R(260), zone: 'houses' },
      { len: 240, curve: R(240), zone: 'market' }, { len: 250, curve: 0, zone: 'park' },
      { len: 160, curve: 0, grade: 0.055, zone: 'bridge' }, { len: 200, curve: 0, zone: 'bridge' },
      { len: 160, curve: 0, grade: -0.055, zone: 'bridge' }, { len: 280, curve: R(220), zone: 'houses' },
      { len: 300, curve: 0, zone: 'houses' }, { len: 300, curve: -R(230), zone: 'tower' },
      { len: 400, curve: 0, zone: 'tower' }, { len: 220, curve: -R(200), zone: 'houses' },
      { len: 220, curve: R(200), zone: 'houses' }, { len: 660, curve: 0, zone: 'market' },
    ],
  },
  {
    id: 'dem', name: 'Đêm Sài Gòn', time: 'night', halfWidth: 7, grip: 1,
    segments: [
      { len: 350, curve: 0, zone: 'tower' }, { len: 220, curve: R(170), zone: 'tower' },
      { len: 260, curve: 0, zone: 'houses' }, { len: 220, curve: -R(150), zone: 'houses' },
      { len: 200, curve: 0, zone: 'market' }, { len: 240, curve: -R(180), zone: 'houses' },
      { len: 300, curve: 0, zone: 'park' }, { len: 140, curve: 0, grade: 0.06, zone: 'bridge' },
      { len: 160, curve: 0, zone: 'bridge' }, { len: 140, curve: 0, grade: -0.06, zone: 'bridge' },
      { len: 240, curve: R(150), zone: 'tower' }, { len: 300, curve: 0, zone: 'tower' },
      { len: 200, curve: R(200), zone: 'houses' }, { len: 220, curve: -R(140), zone: 'market' },
      { len: 350, curve: 0, zone: 'houses' }, { len: 260, curve: -R(190), zone: 'houses' },
      { len: 300, curve: 0, zone: 'park' }, { len: 220, curve: R(150), zone: 'houses' },
      { len: 680, curve: 0, zone: 'tower' },
    ],
  },
];
