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
  halfWidth: number; grip: number;
  /** số xe cộ quanh người chơi */
  traffic: number;
  segments: Segment[];
};

/** R mét thành độ cong; dương là cua phải. */
const R = (r: number) => 1 / r;

export const RACES: RaceDef[] = [
  {
    id: 'cholon', name: 'Sáng Chợ Lớn', time: 'morning', halfWidth: 7, grip: 1, traffic: 22,
    segments: [
      { len: 400, curve: 0, zone: 'houses' }, { len: 250, curve: R(420), zone: 'houses' },
      { len: 350, curve: 0, zone: 'market' }, { len: 300, curve: -R(320), zone: 'houses' },
      { len: 300, curve: 0, zone: 'park' }, { len: 250, curve: -R(400), zone: 'houses' },
      { len: 350, curve: 0, zone: 'houses' }, { len: 300, curve: R(280), zone: 'market' },
      { len: 500, curve: 0, zone: 'tower' },
    ],
  },
  {
    id: 'binhthanh', name: 'Chiều mưa Bình Thạnh', time: 'rain', halfWidth: 6.5, grip: 0.78, traffic: 24,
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
    id: 'dem', name: 'Đêm Sài Gòn', time: 'night', halfWidth: 7, grip: 1, traffic: 32,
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

export type VehicleType = 'moto' | 'load' | 'bagac' | 'car' | 'bus';
/** dài, rộng (m), khoảng tốc độ (m/s), tỉ lệ xuất hiện */
export const VEHICLES: Record<VehicleType, { len: number; wid: number; v: [number, number]; share: number }> = {
  moto: { len: 2, wid: 0.7, v: [8, 14], share: 0.45 },
  load: { len: 2.2, wid: 1.3, v: [6, 10], share: 0.17 },
  bagac: { len: 3.2, wid: 1.4, v: [5, 8], share: 0.1 },
  car: { len: 4.4, wid: 1.9, v: [9, 15], share: 0.2 },
  bus: { len: 9.5, wid: 2.5, v: [8, 12], share: 0.08 },
};

export type HazardType = 'pothole' | 'barrier' | 'banhmi' | 'cafe' | 'stall';
export const HAZARDS: Record<HazardType, { len: number; wid: number }> = {
  pothole: { len: 1.4, wid: 1.4 },
  barrier: { len: 3, wid: 2.4 },
  banhmi: { len: 2, wid: 1.2 },
  cafe: { len: 2.6, wid: 1.8 },
  stall: { len: 2.6, wid: 1.8 },
};

export const FALL_TIME = 3;
